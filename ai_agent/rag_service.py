"""
RAG (Retrieval-Augmented Generation) 服务
用于索引和检索仓库管理系统的本地数据
"""
from __future__ import annotations

import logging
import os
from typing import Any, Optional, List, Dict
from datetime import datetime, timedelta

import chromadb
from chromadb.config import Settings
from django.conf import settings
from django.db.models import Sum, Avg, Count, F, Q

logger = logging.getLogger(__name__)


class RAGService:
    """RAG 服务 - 管理向量数据库和数据检索"""
    
    _instance: Optional[RAGService] = None
    _initialized: bool = False
    
    def __new__(cls) -> RAGService:
        """单例模式"""
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        """初始化 RAG 服务"""
        if self._initialized:
            return
            
        # 配置 ChromaDB
        persist_dir = os.path.join(settings.BASE_DIR, 'chroma_db')
        os.makedirs(persist_dir, exist_ok=True)
        
        self.client = chromadb.PersistentClient(
            path=persist_dir,
            settings=Settings(
                anonymized_telemetry=False,
                allow_reset=True
            )
        )
        
        # 创建/获取集合
        self.products_collection = self.client.get_or_create_collection(
            name="products",
            metadata={"description": "产品信息索引"}
        )
        
        self.inventory_collection = self.client.get_or_create_collection(
            name="inventory",
            metadata={"description": "库存信息索引"}
        )
        
        self.customers_collection = self.client.get_or_create_collection(
            name="customers",
            metadata={"description": "客户信息索引"}
        )
        
        self.transactions_collection = self.client.get_or_create_collection(
            name="transactions",
            metadata={"description": "交易记录索引"}
        )
        
        self._initialized = True
        logger.info("RAG服务初始化完成")
    
    def index_products(self) -> int:
        """索引所有产品数据"""
        from inventory.models import Product
        
        products = Product.objects.all()
        if not products.exists():
            return 0
        
        # 清空现有索引
        try:
            existing = self.products_collection.get()
            if existing['ids']:
                self.products_collection.delete(ids=existing['ids'])
        except Exception:
            pass
        
        documents = []
        metadatas = []
        ids = []
        
        for product in products:
            # 获取库存总量
            total_qty = product.inventories.aggregate(total=Sum('quantity'))['total'] or 0
            
            # 创建文档文本
            doc = f"""
            产品SKU: {product.sku}
            产品名称: {product.name}
            产品类别: {product.category}
            成本价: {product.cost_price}元
            销售价: {product.current_selling_price}元
            当前库存总量: {total_qty}
            利润率: {((product.current_selling_price - product.cost_price) / product.cost_price * 100):.1f}%
            """
            
            documents.append(doc.strip())
            metadatas.append({
                "id": product.id,
                "sku": product.sku,
                "name": product.name,
                "category": product.category,
                "cost_price": float(product.cost_price),
                "selling_price": float(product.current_selling_price),
                "total_quantity": total_qty
            })
            ids.append(f"product_{product.id}")
        
        self.products_collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )
        
        logger.info(f"已索引 {len(products)} 个产品")
        return len(products)
    
    def index_inventory(self) -> int:
        """索引所有库存数据"""
        from inventory.models import Inventory
        
        inventories = Inventory.objects.select_related('product').all()
        if not inventories.exists():
            return 0
        
        # 清空现有索引
        try:
            existing = self.inventory_collection.get()
            if existing['ids']:
                self.inventory_collection.delete(ids=existing['ids'])
        except Exception:
            pass
        
        documents = []
        metadatas = []
        ids = []
        
        for inv in inventories:
            # 判断库存状态
            if inv.quantity <= inv.min_safety_stock:
                status = "库存不足，需要补货"
            elif inv.max_capacity > 0 and inv.quantity >= inv.max_capacity * 0.9:
                status = "库存充足，接近饱和"
            else:
                status = "库存正常"
            
            doc = f"""
            产品: {inv.product.name} (SKU: {inv.product.sku})
            存放位置: {inv.location}
            当前库存数量: {inv.quantity}
            最小安全库存: {inv.min_safety_stock}
            最大容量: {inv.max_capacity}
            库存状态: {status}
            """
            
            documents.append(doc.strip())
            metadatas.append({
                "id": inv.id,
                "product_id": inv.product.id,
                "product_sku": inv.product.sku,
                "product_name": inv.product.name,
                "location": inv.location,
                "quantity": inv.quantity,
                "min_safety_stock": inv.min_safety_stock,
                "max_capacity": inv.max_capacity,
                "status": status
            })
            ids.append(f"inventory_{inv.id}")
        
        self.inventory_collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )
        
        logger.info(f"已索引 {len(inventories)} 条库存记录")
        return len(inventories)
    
    def index_customers(self) -> int:
        """索引所有客户数据"""
        from forecasting.models import Customer, DemandHistory
        from django.db.models import Sum
        
        customers = Customer.objects.filter(is_active=True)
        if not customers.exists():
            return 0
        
        # 清空现有索引
        try:
            existing = self.customers_collection.get()
            if existing['ids']:
                self.customers_collection.delete(ids=existing['ids'])
        except Exception:
            pass
        
        documents = []
        metadatas = []
        ids = []
        
        type_display = {
            'retail': '零售客户',
            'wholesale': '批发客户',
            'distributor': '经销商',
            'enterprise': '企业客户',
            'other': '其他'
        }
        
        for customer in customers:
            # 获取客户的历史需求统计
            demand_stats = DemandHistory.objects.filter(customer=customer).aggregate(
                total_qty=Sum('actual_qty')
            )
            
            total_qty = demand_stats['total_qty'] or 0
            
            # 计算总金额 (数量 * 单价)
            total_value = 0
            customer_demands = DemandHistory.objects.filter(customer=customer)
            for demand in customer_demands:
                total_value += float(demand.actual_qty * demand.unit_price)
            
            doc = f"""
            客户编码: {customer.customer_code}
            客户名称: {customer.name}
            客户类型: {type_display.get(customer.customer_type, customer.customer_type)}
            联系人: {customer.contact_person or '未填写'}
            联系电话: {customer.contact_phone or '未填写'}
            区域: {customer.region or '未填写'}
            信用等级: {customer.credit_level}/5
            账期: {customer.payment_terms}天
            历史采购总量: {total_qty}
            历史采购总额: {total_value}元
            """
            
            documents.append(doc.strip())
            metadatas.append({
                "id": customer.id,
                "customer_code": customer.customer_code,
                "name": customer.name,
                "customer_type": customer.customer_type,
                "region": customer.region or "",
                "credit_level": customer.credit_level,
                "total_qty": float(total_qty),
                "total_value": float(total_value)
            })
            ids.append(f"customer_{customer.id}")
        
        self.customers_collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )
        
        logger.info(f"已索引 {len(customers)} 个客户")
        return len(customers)
    
    def index_recent_transactions(self, days: int = 30) -> int:
        """索引最近的交易记录"""
        from inventory.models import Transaction
        from datetime import timedelta
        from django.utils import timezone
        
        cutoff_date = timezone.now() - timedelta(days=days)
        transactions = Transaction.objects.select_related('product').filter(
            created_at__gte=cutoff_date
        ).order_by('-created_at')
        
        if not transactions.exists():
            return 0
        
        # 清空现有索引
        try:
            existing = self.transactions_collection.get()
            if existing['ids']:
                self.transactions_collection.delete(ids=existing['ids'])
        except Exception:
            pass
        
        documents = []
        metadatas = []
        ids = []
        
        kind_display = {'in': '入库', 'out': '出库'}
        
        for trans in transactions:
            doc = f"""
            交易类型: {kind_display.get(trans.kind, trans.kind)}
            产品: {trans.product.name} (SKU: {trans.product.sku})
            数量: {trans.quantity}
            交易时间: {trans.created_at.strftime('%Y-%m-%d %H:%M')}
            """
            
            documents.append(doc.strip())
            metadatas.append({
                "id": trans.id,
                "kind": trans.kind,
                "product_id": trans.product.id,
                "product_sku": trans.product.sku,
                "product_name": trans.product.name,
                "quantity": trans.quantity,
                "created_at": trans.created_at.isoformat()
            })
            ids.append(f"transaction_{trans.id}")
        
        self.transactions_collection.add(
            documents=documents,
            metadatas=metadatas,
            ids=ids
        )
        
        logger.info(f"已索引 {len(transactions)} 条交易记录")
        return len(transactions)
    
    def index_all(self) -> Dict[str, int]:
        """索引所有数据"""
        results = {
            "products": self.index_products(),
            "inventory": self.index_inventory(),
            "customers": self.index_customers(),
            "transactions": self.index_recent_transactions()
        }
        logger.info(f"全量索引完成: {results}")
        return results
    
    def search(self, query: str, n_results: int = 5, collections: List[str] = None) -> Dict[str, Any]:
        """
        在所有集合中搜索相关内容
        
        Args:
            query: 搜索查询
            n_results: 每个集合返回的结果数量
            collections: 要搜索的集合列表，None 表示搜索所有
        
        Returns:
            包含所有相关文档的字典
        """
        results = {
            "query": query,
            "results": [],
            "context": ""
        }
        
        all_collections = {
            "products": (self.products_collection, "产品信息"),
            "inventory": (self.inventory_collection, "库存信息"),
            "customers": (self.customers_collection, "客户信息"),
            "transactions": (self.transactions_collection, "交易记录")
        }
        
        if collections is None:
            collections = list(all_collections.keys())
        
        context_parts = []
        
        for coll_name in collections:
            if coll_name not in all_collections:
                continue
            
            collection, display_name = all_collections[coll_name]
            
            try:
                # 检查集合是否为空
                count = collection.count()
                if count == 0:
                    continue
                
                # 执行搜索
                search_results = collection.query(
                    query_texts=[query],
                    n_results=min(n_results, count)
                )
                
                if search_results['documents'] and search_results['documents'][0]:
                    docs = search_results['documents'][0]
                    metadatas = search_results['metadatas'][0] if search_results['metadatas'] else []
                    distances = search_results['distances'][0] if search_results['distances'] else []
                    
                    for i, doc in enumerate(docs):
                        result_item = {
                            "collection": coll_name,
                            "document": doc,
                            "metadata": metadatas[i] if i < len(metadatas) else {},
                            "distance": distances[i] if i < len(distances) else None
                        }
                        results["results"].append(result_item)
                    
                    # 构建上下文
                    context_parts.append(f"\n### {display_name}:\n" + "\n---\n".join(docs))
                    
            except Exception as e:
                logger.error(f"搜索集合 {coll_name} 时出错: {e}")
                continue
        
        # 合并上下文
        results["context"] = "\n".join(context_parts) if context_parts else "未找到相关数据"
        
        return results
    
    def get_real_time_stats(self) -> str:
        """获取实时统计数据"""
        from inventory.models import Product, Inventory, Transaction
        from forecasting.models import Customer, DemandHistory
        from django.utils import timezone
        from django.db.models import Sum, Avg, Count, Q
        
        stats = []
        
        # 产品统计
        product_count = Product.objects.count()
        stats.append(f"- 产品总数: {product_count}")
        
        # 库存统计
        inventory_stats = Inventory.objects.aggregate(
            total_qty=Sum('quantity'),
            avg_qty=Avg('quantity'),
            location_count=Count('location', distinct=True)
        )
        stats.append(f"- 库存总量: {inventory_stats['total_qty'] or 0}")
        stats.append(f"- 库位数量: {inventory_stats['location_count'] or 0}")
        
        # 低库存预警
        low_stock = Inventory.objects.filter(
            quantity__lte=F('min_safety_stock')
        ).count()
        stats.append(f"- 低库存预警: {low_stock}条")
        
        # 客户统计
        customer_count = Customer.objects.filter(is_active=True).count()
        stats.append(f"- 活跃客户: {customer_count}")
        
        # 最近7天交易
        seven_days_ago = timezone.now() - timedelta(days=7)
        recent_in = Transaction.objects.filter(
            kind='in', created_at__gte=seven_days_ago
        ).aggregate(total=Sum('quantity'))['total'] or 0
        recent_out = Transaction.objects.filter(
            kind='out', created_at__gte=seven_days_ago
        ).aggregate(total=Sum('quantity'))['total'] or 0
        stats.append(f"- 近7天入库: {recent_in}")
        stats.append(f"- 近7天出库: {recent_out}")
        
        return "### 实时统计数据:\n" + "\n".join(stats)
    
    def smart_search(self, query: str) -> str:
        """
        智能搜索 - 根据查询内容自动选择搜索策略
        
        Args:
            query: 用户查询
        
        Returns:
            格式化的上下文字符串
        """
        # 关键词匹配确定搜索范围
        query_lower = query.lower()
        
        collections_to_search = []
        
        # 产品相关
        if any(kw in query_lower for kw in ['产品', '商品', 'sku', '类别', '价格', '成本', '利润']):
            collections_to_search.append('products')
        
        # 库存相关
        if any(kw in query_lower for kw in ['库存', '数量', '缺货', '补货', '安全库存', '库位', '位置']):
            collections_to_search.append('inventory')
        
        # 客户相关
        if any(kw in query_lower for kw in ['客户', '顾客', '买家', '订单', '采购', '信用', '账期']):
            collections_to_search.append('customers')
        
        # 交易相关
        if any(kw in query_lower for kw in ['交易', '入库', '出库', '最近', '记录', '流水']):
            collections_to_search.append('transactions')
        
        # 如果没有匹配到特定关键词，搜索所有集合
        if not collections_to_search:
            collections_to_search = None
        
        # 执行搜索
        search_results = self.search(query, n_results=3, collections=collections_to_search)
        
        # 添加实时统计
        context = search_results['context']
        
        # 如果查询涉及统计或概览
        if any(kw in query_lower for kw in ['统计', '总数', '多少', '有几', '概览', '总览', '情况']):
            context = self.get_real_time_stats() + "\n\n" + context
        
        return context


# 全局实例
rag_service: Optional[RAGService] = None


def get_rag_service() -> RAGService:
    """获取 RAG 服务实例"""
    global rag_service
    if rag_service is None:
        rag_service = RAGService()
    return rag_service
