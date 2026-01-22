"""
Django管理命令 - 初始化RAG索引

用法:
    python manage.py init_rag_index
    python manage.py init_rag_index --collection products
    python manage.py init_rag_index --collection inventory
    python manage.py init_rag_index --collection customers
    python manage.py init_rag_index --collection transactions
"""
from django.core.management.base import BaseCommand, CommandError

from ai_agent.rag_service import get_rag_service


class Command(BaseCommand):
    help = '初始化或重建RAG向量索引'
    
    def add_arguments(self, parser):
        parser.add_argument(
            '--collection',
            type=str,
            choices=['products', 'inventory', 'customers', 'transactions', 'all'],
            default='all',
            help='指定要索引的集合 (默认: all)'
        )
        parser.add_argument(
            '--days',
            type=int,
            default=30,
            help='交易记录索引的天数范围 (默认: 30)'
        )
    
    def handle(self, *args, **options):
        collection = options['collection']
        days = options['days']
        
        self.stdout.write(self.style.NOTICE('正在初始化RAG服务...'))
        
        try:
            rag = get_rag_service()
        except Exception as e:
            raise CommandError(f'RAG服务初始化失败: {e}')
        
        self.stdout.write(self.style.SUCCESS('RAG服务初始化成功'))
        
        results = {}
        
        if collection in ['all', 'products']:
            self.stdout.write('正在索引产品数据...')
            count = rag.index_products()
            results['products'] = count
            self.stdout.write(self.style.SUCCESS(f'  ✓ 产品: {count} 条记录'))
        
        if collection in ['all', 'inventory']:
            self.stdout.write('正在索引库存数据...')
            count = rag.index_inventory()
            results['inventory'] = count
            self.stdout.write(self.style.SUCCESS(f'  ✓ 库存: {count} 条记录'))
        
        if collection in ['all', 'customers']:
            self.stdout.write('正在索引客户数据...')
            count = rag.index_customers()
            results['customers'] = count
            self.stdout.write(self.style.SUCCESS(f'  ✓ 客户: {count} 条记录'))
        
        if collection in ['all', 'transactions']:
            self.stdout.write(f'正在索引最近 {days} 天的交易记录...')
            count = rag.index_recent_transactions(days=days)
            results['transactions'] = count
            self.stdout.write(self.style.SUCCESS(f'  ✓ 交易: {count} 条记录'))
        
        total = sum(results.values())
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS(f'RAG索引完成! 共索引 {total} 条记录'))
        self.stdout.write(self.style.NOTICE('提示: 现在可以在聊天中询问关于本地数据的问题了'))
