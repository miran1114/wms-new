from __future__ import annotations

import csv
import io
import json
from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, List, Tuple

from django.db import transaction
from rest_framework import permissions, status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.models import OperationLog
from inventory.models import Product, Inventory, Transaction
from forecasting.models import Customer, DemandHistory
from market.models import MarketData
from pricing.models import PricingLog


class DatasetUploadView(APIView):
    """通用数据集上传接口，支持CSV和Excel格式"""
    
    parser_classes = [MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated]
    
    # 支持的数据类型及其必需字段
    DATA_TYPES = {
        'products': {
            'model': Product,
            'required_fields': ['sku', 'name', 'category', 'cost_price', 'current_selling_price'],
            'field_mapping': {
                'sku': 'sku',
                'SKU': 'sku',
                '产品编码': 'sku',
                '商品编码': 'sku',
                'name': 'name',
                '名称': 'name',
                '产品名称': 'name',
                '商品名称': 'name',
                'category': 'category',
                '分类': 'category',
                '类别': 'category',
                'cost_price': 'cost_price',
                '成本价': 'cost_price',
                '成本': 'cost_price',
                'current_selling_price': 'current_selling_price',
                'selling_price': 'current_selling_price',
                '售价': 'current_selling_price',
                '销售价': 'current_selling_price',
            }
        },
        'inventory': {
            'model': Inventory,
            'required_fields': ['product_sku', 'quantity', 'location'],
            'field_mapping': {
                'product_sku': 'product_sku',
                'sku': 'product_sku',
                'SKU': 'product_sku',
                '产品编码': 'product_sku',
                'quantity': 'quantity',
                '数量': 'quantity',
                '库存数量': 'quantity',
                'location': 'location',
                '位置': 'location',
                '库位': 'location',
                'min_safety_stock': 'min_safety_stock',
                '安全库存': 'min_safety_stock',
                'max_capacity': 'max_capacity',
                '最大容量': 'max_capacity',
            }
        },
        'customers': {
            'model': Customer,
            'required_fields': ['customer_code', 'name'],
            'field_mapping': {
                'customer_code': 'customer_code',
                'code': 'customer_code',
                '客户编码': 'customer_code',
                'name': 'name',
                '名称': 'name',
                '客户名称': 'name',
                'customer_type': 'customer_type',
                'type': 'customer_type',
                '类型': 'customer_type',
                '客户类型': 'customer_type',
                'contact_person': 'contact_person',
                '联系人': 'contact_person',
                'contact_phone': 'contact_phone',
                'phone': 'contact_phone',
                '电话': 'contact_phone',
                '联系电话': 'contact_phone',
                'contact_email': 'contact_email',
                'email': 'contact_email',
                '邮箱': 'contact_email',
                'address': 'address',
                '地址': 'address',
                'region': 'region',
                '区域': 'region',
                'credit_level': 'credit_level',
                '信用等级': 'credit_level',
                'payment_terms': 'payment_terms',
                '账期': 'payment_terms',
            }
        },
        'demand_history': {
            'model': DemandHistory,
            'required_fields': ['product_sku', 'date', 'actual_qty'],
            'field_mapping': {
                'product_sku': 'product_sku',
                'sku': 'product_sku',
                'SKU': 'product_sku',
                '产品编码': 'product_sku',
                'customer_code': 'customer_code',
                '客户编码': 'customer_code',
                'date': 'date',
                '日期': 'date',
                'actual_qty': 'actual_qty',
                'quantity': 'actual_qty',
                '实际数量': 'actual_qty',
                '数量': 'actual_qty',
                'forecast_qty': 'forecast_qty',
                '预测数量': 'forecast_qty',
                'unit_price': 'unit_price',
                '单价': 'unit_price',
            }
        },
        'transactions': {
            'model': Transaction,
            'required_fields': ['product_sku', 'quantity', 'kind'],
            'field_mapping': {
                'product_sku': 'product_sku',
                'sku': 'product_sku',
                'SKU': 'product_sku',
                '产品编码': 'product_sku',
                'quantity': 'quantity',
                '数量': 'quantity',
                'kind': 'kind',
                'type': 'kind',
                '类型': 'kind',
                '操作类型': 'kind',
                'created_at': 'created_at',
                '时间': 'created_at',
                '创建时间': 'created_at',
            }
        },
        'market_data': {
            'model': MarketData,
            'required_fields': ['product_sku', 'market_price', 'demand_index'],
            'field_mapping': {
                'product_sku': 'product_sku',
                'sku': 'product_sku',
                'SKU': 'product_sku',
                '产品编码': 'product_sku',
                'market_price': 'market_price',
                '市场价': 'market_price',
                'demand_index': 'demand_index',
                '需求指数': 'demand_index',
                'competitor_price': 'competitor_price',
                '竞争对手价格': 'competitor_price',
                'recorded_at': 'recorded_at',
                '记录时间': 'recorded_at',
            }
        }
    }
    
    def post(self, request: Request) -> Response:
        file = request.FILES.get('file')
        data_type = request.data.get('data_type', 'products')
        mode = request.data.get('mode', 'append')  # append, replace, update
        
        if not file:
            return Response({
                'code': 1,
                'message': '请上传文件'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if data_type not in self.DATA_TYPES:
            return Response({
                'code': 1,
                'message': f'不支持的数据类型: {data_type}，支持的类型: {", ".join(self.DATA_TYPES.keys())}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 检测文件类型
        filename = file.name.lower()
        if filename.endswith('.csv'):
            rows, headers = self._parse_csv(file)
        elif filename.endswith(('.xlsx', '.xls')):
            rows, headers = self._parse_excel(file)
        else:
            return Response({
                'code': 1,
                'message': '不支持的文件格式，请上传CSV或Excel文件'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        if not rows:
            return Response({
                'code': 1,
                'message': '文件为空或格式错误'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 处理数据
        result = self._process_data(data_type, rows, headers, mode, request.user)
        
        # 记录操作日志
        OperationLog.objects.create(
            user_id=str(request.user.id),
            username=request.user.username,
            operation_type='DATASET_UPLOAD',
            operation_detail=f'上传{data_type}数据集: {file.name}, 成功{result["success_count"]}条, 失败{result["error_count"]}条',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': '数据导入完成',
            'data': result
        })
    
    def _parse_csv(self, file) -> Tuple[List[Dict], List[str]]:
        """解析CSV文件"""
        try:
            # 尝试不同编码
            for encoding in ['utf-8-sig', 'utf-8', 'gbk', 'gb2312']:
                try:
                    file.seek(0)
                    decoded = file.read().decode(encoding)
                    break
                except UnicodeDecodeError:
                    continue
            else:
                return [], []
            
            reader = csv.DictReader(io.StringIO(decoded))
            headers = reader.fieldnames or []
            rows = list(reader)
            return rows, headers
        except Exception:
            return [], []
    
    def _parse_excel(self, file) -> Tuple[List[Dict], List[str]]:
        """解析Excel文件"""
        try:
            import pandas as pd
            df = pd.read_excel(file, engine='openpyxl')
            headers = list(df.columns)
            rows = df.to_dict('records')
            return rows, headers
        except ImportError:
            # pandas未安装，尝试用openpyxl直接读取
            try:
                from openpyxl import load_workbook
                file.seek(0)
                wb = load_workbook(file, read_only=True)
                ws = wb.active
                rows_iter = ws.iter_rows(values_only=True)
                headers = [str(h) if h else f'col_{i}' for i, h in enumerate(next(rows_iter, []))]
                rows = []
                for row in rows_iter:
                    if any(cell is not None for cell in row):
                        rows.append(dict(zip(headers, row)))
                return rows, headers
            except Exception:
                return [], []
        except Exception:
            return [], []
    
    def _process_data(
        self, 
        data_type: str, 
        rows: List[Dict], 
        headers: List[str],
        mode: str,
        user
    ) -> Dict[str, Any]:
        """处理并导入数据"""
        config = self.DATA_TYPES[data_type]
        field_mapping = config['field_mapping']
        required_fields = config['required_fields']
        
        # 映射字段名
        mapped_headers = {}
        for header in headers:
            if header in field_mapping:
                mapped_headers[header] = field_mapping[header]
            else:
                mapped_headers[header] = header
        
        # 检查必需字段
        mapped_values = set(mapped_headers.values())
        missing_fields = [f for f in required_fields if f not in mapped_values]
        if missing_fields:
            return {
                'success_count': 0,
                'error_count': len(rows),
                'errors': [f'缺少必需字段: {", ".join(missing_fields)}'],
                'headers_found': headers,
                'headers_mapped': list(mapped_headers.values())
            }
        
        success_count = 0
        error_count = 0
        errors = []
        
        # 如果是替换模式，先清空数据
        if mode == 'replace':
            self._clear_data(data_type)
        
        # 逐行处理
        with transaction.atomic():
            for i, row in enumerate(rows):
                try:
                    # 映射行数据
                    mapped_row = {}
                    for key, value in row.items():
                        if key in mapped_headers:
                            mapped_row[mapped_headers[key]] = value
                    
                    # 根据数据类型创建记录
                    if data_type == 'products':
                        self._import_product(mapped_row, mode)
                    elif data_type == 'inventory':
                        self._import_inventory(mapped_row, mode)
                    elif data_type == 'customers':
                        self._import_customer(mapped_row, mode)
                    elif data_type == 'demand_history':
                        self._import_demand_history(mapped_row)
                    elif data_type == 'transactions':
                        self._import_transaction(mapped_row)
                    elif data_type == 'market_data':
                        self._import_market_data(mapped_row)
                    
                    success_count += 1
                except Exception as e:
                    error_count += 1
                    if len(errors) < 10:  # 只记录前10条错误
                        errors.append(f'第{i+2}行: {str(e)}')
        
        return {
            'success_count': success_count,
            'error_count': error_count,
            'errors': errors,
            'headers_found': headers,
            'headers_mapped': list(set(mapped_headers.values()))
        }
    
    def _clear_data(self, data_type: str):
        """清空指定类型的数据"""
        if data_type == 'products':
            Product.objects.all().delete()
        elif data_type == 'inventory':
            Inventory.objects.all().delete()
        elif data_type == 'customers':
            Customer.objects.all().delete()
        elif data_type == 'demand_history':
            DemandHistory.objects.all().delete()
        elif data_type == 'transactions':
            Transaction.objects.all().delete()
        elif data_type == 'market_data':
            MarketData.objects.all().delete()
    
    def _import_product(self, row: Dict, mode: str):
        """导入产品数据"""
        sku = str(row.get('sku', '')).strip()
        if not sku:
            raise ValueError('SKU不能为空')
        
        data = {
            'name': str(row.get('name', '')).strip() or sku,
            'category': str(row.get('category', '未分类')).strip(),
            'cost_price': self._to_decimal(row.get('cost_price', 0)),
            'current_selling_price': self._to_decimal(row.get('current_selling_price', 0)),
        }
        
        if mode == 'update':
            Product.objects.update_or_create(sku=sku, defaults=data)
        else:
            Product.objects.get_or_create(sku=sku, defaults=data)
    
    def _import_inventory(self, row: Dict, mode: str):
        """导入库存数据"""
        product_sku = str(row.get('product_sku', '')).strip()
        if not product_sku:
            raise ValueError('产品SKU不能为空')
        
        product = Product.objects.filter(sku=product_sku).first()
        if not product:
            raise ValueError(f'产品不存在: {product_sku}')
        
        location = str(row.get('location', 'A1')).strip()
        quantity = int(row.get('quantity', 0))
        
        data = {
            'quantity': quantity,
            'min_safety_stock': int(row.get('min_safety_stock', 0)),
            'max_capacity': int(row.get('max_capacity', 1000)),
        }
        
        if mode == 'update':
            Inventory.objects.update_or_create(
                product=product, 
                location=location,
                defaults=data
            )
        else:
            Inventory.objects.create(product=product, location=location, **data)
    
    def _import_customer(self, row: Dict, mode: str):
        """导入客户数据"""
        customer_code = str(row.get('customer_code', '')).strip()
        if not customer_code:
            raise ValueError('客户编码不能为空')
        
        # 映射客户类型
        customer_type = str(row.get('customer_type', 'other')).strip().lower()
        type_mapping = {
            '零售': 'retail', '零售客户': 'retail', 'retail': 'retail',
            '批发': 'wholesale', '批发客户': 'wholesale', 'wholesale': 'wholesale',
            '经销商': 'distributor', 'distributor': 'distributor',
            '企业': 'enterprise', '企业客户': 'enterprise', 'enterprise': 'enterprise',
        }
        customer_type = type_mapping.get(customer_type, 'other')
        
        data = {
            'name': str(row.get('name', '')).strip() or customer_code,
            'customer_type': customer_type,
            'contact_person': str(row.get('contact_person', '')).strip() or None,
            'contact_phone': str(row.get('contact_phone', '')).strip() or None,
            'contact_email': str(row.get('contact_email', '')).strip() or None,
            'address': str(row.get('address', '')).strip() or None,
            'region': str(row.get('region', '')).strip() or None,
            'credit_level': int(row.get('credit_level', 3)),
            'payment_terms': int(row.get('payment_terms', 30)),
        }
        
        if mode == 'update':
            Customer.objects.update_or_create(customer_code=customer_code, defaults=data)
        else:
            Customer.objects.get_or_create(customer_code=customer_code, defaults=data)
    
    def _import_demand_history(self, row: Dict):
        """导入需求历史数据"""
        product_sku = str(row.get('product_sku', '')).strip()
        if not product_sku:
            raise ValueError('产品SKU不能为空')
        
        product = Product.objects.filter(sku=product_sku).first()
        if not product:
            raise ValueError(f'产品不存在: {product_sku}')
        
        # 处理日期
        date_str = row.get('date', '')
        if isinstance(date_str, datetime):
            date_obj = date_str.date()
        else:
            date_obj = datetime.strptime(str(date_str).strip()[:10], '%Y-%m-%d').date()
        
        # 处理客户（可选）
        customer = None
        customer_code = str(row.get('customer_code', '')).strip()
        if customer_code:
            customer = Customer.objects.filter(customer_code=customer_code).first()
        
        actual_qty = self._to_decimal(row.get('actual_qty', 0))
        forecast_qty = self._to_decimal(row.get('forecast_qty', actual_qty))
        
        DemandHistory.objects.create(
            product=product,
            customer=customer,
            date=date_obj,
            year=date_obj.year,
            month=date_obj.month,
            week=date_obj.isocalendar()[1],
            actual_qty=actual_qty,
            forecast_qty=forecast_qty,
            unit_price=self._to_decimal(row.get('unit_price', product.current_selling_price)),
            category=product.category
        )
    
    def _import_transaction(self, row: Dict):
        """导入交易记录"""
        product_sku = str(row.get('product_sku', '')).strip()
        if not product_sku:
            raise ValueError('产品SKU不能为空')
        
        product = Product.objects.filter(sku=product_sku).first()
        if not product:
            raise ValueError(f'产品不存在: {product_sku}')
        
        kind = str(row.get('kind', 'in')).strip().lower()
        kind_mapping = {'入库': 'in', 'in': 'in', '出库': 'out', 'out': 'out'}
        kind = kind_mapping.get(kind, 'in')
        
        Transaction.objects.create(
            product=product,
            quantity=int(row.get('quantity', 0)),
            kind=kind
        )
    
    def _import_market_data(self, row: Dict):
        """导入市场数据"""
        product_sku = str(row.get('product_sku', '')).strip()
        if not product_sku:
            raise ValueError('产品SKU不能为空')
        
        product = Product.objects.filter(sku=product_sku).first()
        if not product:
            raise ValueError(f'产品不存在: {product_sku}')
        
        MarketData.objects.create(
            product=product,
            market_price=self._to_decimal(row.get('market_price', product.current_selling_price)),
            demand_index=int(row.get('demand_index', 100)),
            competitor_price=self._to_decimal(row.get('competitor_price', product.current_selling_price))
        )
    
    def _to_decimal(self, value) -> Decimal:
        """转换为Decimal类型"""
        if value is None or value == '':
            return Decimal('0')
        try:
            return Decimal(str(value).strip())
        except (InvalidOperation, ValueError):
            return Decimal('0')


class DatasetTemplateView(APIView):
    """获取数据集模板"""
    
    permission_classes = [permissions.IsAuthenticated]
    
    TEMPLATES = {
        'products': {
            'headers': ['sku', 'name', 'category', 'cost_price', 'current_selling_price'],
            'headers_cn': ['产品编码', '产品名称', '分类', '成本价', '销售价'],
            'example': ['SKU00001', '智能手机', '电子产品', '1500.00', '2999.00']
        },
        'inventory': {
            'headers': ['product_sku', 'quantity', 'location', 'min_safety_stock', 'max_capacity'],
            'headers_cn': ['产品编码', '数量', '库位', '安全库存', '最大容量'],
            'example': ['SKU00001', '100', 'A1', '20', '500']
        },
        'customers': {
            'headers': ['customer_code', 'name', 'customer_type', 'contact_person', 'contact_phone', 'region'],
            'headers_cn': ['客户编码', '客户名称', '客户类型', '联系人', '联系电话', '区域'],
            'example': ['CUS00001', '示例公司', '企业', '张三', '13800138000', '华东']
        },
        'demand_history': {
            'headers': ['product_sku', 'customer_code', 'date', 'actual_qty', 'forecast_qty', 'unit_price'],
            'headers_cn': ['产品编码', '客户编码', '日期', '实际数量', '预测数量', '单价'],
            'example': ['SKU00001', 'CUS00001', '2024-01-15', '50', '45', '299.00']
        },
        'transactions': {
            'headers': ['product_sku', 'quantity', 'kind'],
            'headers_cn': ['产品编码', '数量', '类型'],
            'example': ['SKU00001', '50', 'in']
        },
        'market_data': {
            'headers': ['product_sku', 'market_price', 'demand_index', 'competitor_price'],
            'headers_cn': ['产品编码', '市场价', '需求指数', '竞争对手价格'],
            'example': ['SKU00001', '2899.00', '85', '2999.00']
        }
    }
    
    def get(self, request: Request) -> Response:
        data_type = request.query_params.get('type', 'products')
        
        if data_type not in self.TEMPLATES:
            return Response({
                'code': 1,
                'message': f'不支持的数据类型: {data_type}'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        template = self.TEMPLATES[data_type]
        
        return Response({
            'code': 0,
            'data': {
                'type': data_type,
                'headers': template['headers'],
                'headers_cn': template['headers_cn'],
                'example': template['example'],
                'supported_types': list(self.TEMPLATES.keys())
            }
        })
