from __future__ import annotations

import json
from typing import Any, Dict

from django.db.models import Avg, Count, Sum
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from inventory.models import Product, Inventory
from forecasting.models import Customer, DemandHistory, DemandForecast
from .engine import DecisionEngine


class ChatView(APIView):
    """AI聊天接口 - 支持RAG检索"""
    
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request: Request) -> Response:
        message = request.data.get('message', '')
        include_context = request.data.get('include_context', True)
        use_rag = request.data.get('use_rag', True)  # 默认启用RAG
        
        if not message:
            return Response({
                'code': 1,
                'message': '消息不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 构建上下文
        context = None
        if include_context:
            context = self._build_context()
        
        # 调用AI引擎（启用RAG）
        engine = DecisionEngine()
        response_text = engine.chat(message, context, use_rag=use_rag)
        
        return Response({
            'code': 0,
            'data': {
                'message': response_text,
                'context_included': include_context,
                'rag_enabled': use_rag
            }
        })
    
    def _build_context(self) -> Dict[str, Any]:
        """构建系统上下文信息"""
        # 产品统计
        product_count = Product.objects.count()
        
        # 库存统计
        inventory_stats = Inventory.objects.aggregate(
            total_items=Count('id'),
            total_quantity=Sum('quantity'),
            avg_quantity=Avg('quantity')
        )
        
        # 低库存预警数量
        low_stock_count = Inventory.objects.filter(
            quantity__lt=50  # 简单阈值
        ).count()
        
        # 客户统计
        customer_count = Customer.objects.filter(is_active=True).count()
        
        # 近期需求统计
        recent_demand = DemandHistory.objects.aggregate(
            total_demand=Sum('actual_qty'),
            avg_demand=Avg('actual_qty')
        )
        
        # 预测统计
        forecast_count = DemandForecast.objects.count()
        
        return {
            "system_summary": {
                "total_products": product_count,
                "total_inventory_records": inventory_stats.get('total_items', 0),
                "total_stock_quantity": float(inventory_stats.get('total_quantity') or 0),
                "avg_stock_per_location": float(inventory_stats.get('avg_quantity') or 0),
                "low_stock_alerts": low_stock_count,
                "active_customers": customer_count,
                "total_demand_records": DemandHistory.objects.count(),
                "total_forecasts": forecast_count,
            },
            "recent_activity": {
                "total_recent_demand": float(recent_demand.get('total_demand') or 0),
                "avg_recent_demand": float(recent_demand.get('avg_demand') or 0),
            }
        }


class RAGIndexView(APIView):
    """RAG索引管理接口"""
    
    permission_classes = [permissions.IsAdminUser]
    
    def post(self, request: Request) -> Response:
        """重建RAG索引"""
        from .rag_service import get_rag_service
        
        try:
            rag = get_rag_service()
            results = rag.index_all()
            
            return Response({
                'code': 0,
                'message': 'RAG索引重建成功',
                'data': results
            })
        except Exception as e:
            return Response({
                'code': 1,
                'message': f'RAG索引重建失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def get(self, request: Request) -> Response:
        """获取RAG索引状态"""
        from .rag_service import get_rag_service
        
        try:
            rag = get_rag_service()
            
            stats = {
                "products": rag.products_collection.count(),
                "inventory": rag.inventory_collection.count(),
                "customers": rag.customers_collection.count(),
                "transactions": rag.transactions_collection.count()
            }
            
            return Response({
                'code': 0,
                'data': {
                    'indexed_counts': stats,
                    'total_documents': sum(stats.values())
                }
            })
        except Exception as e:
            return Response({
                'code': 1,
                'message': f'获取RAG状态失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class RAGSearchView(APIView):
    """RAG搜索测试接口"""
    
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request: Request) -> Response:
        """搜索相关数据"""
        from .rag_service import get_rag_service
        
        query = request.data.get('query', '')
        n_results = request.data.get('n_results', 5)
        collections = request.data.get('collections')  # 可选，指定搜索的集合
        
        if not query:
            return Response({
                'code': 1,
                'message': '查询内容不能为空'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            rag = get_rag_service()
            results = rag.search(query, n_results=n_results, collections=collections)
            
            return Response({
                'code': 0,
                'data': results
            })
        except Exception as e:
            return Response({
                'code': 1,
                'message': f'搜索失败: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
