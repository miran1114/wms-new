"""
Django Signals - 数据变更时自动更新RAG索引
"""
from __future__ import annotations

import logging
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from inventory.models import Product, Inventory, Transaction
from forecasting.models import Customer

logger = logging.getLogger(__name__)

# 使用延迟更新，避免频繁索引操作
_pending_updates = {
    'products': False,
    'inventory': False,
    'customers': False,
    'transactions': False
}


def _schedule_index_update(collection_name: str):
    """标记集合需要更新索引"""
    global _pending_updates
    _pending_updates[collection_name] = True


def flush_pending_indexes():
    """执行所有待处理的索引更新"""
    global _pending_updates
    
    try:
        from ai_agent.rag_service import get_rag_service
        rag = get_rag_service()
        
        if _pending_updates['products']:
            rag.index_products()
            _pending_updates['products'] = False
            logger.info("产品索引已更新")
        
        if _pending_updates['inventory']:
            rag.index_inventory()
            _pending_updates['inventory'] = False
            logger.info("库存索引已更新")
        
        if _pending_updates['customers']:
            rag.index_customers()
            _pending_updates['customers'] = False
            logger.info("客户索引已更新")
        
        if _pending_updates['transactions']:
            rag.index_recent_transactions()
            _pending_updates['transactions'] = False
            logger.info("交易索引已更新")
            
    except Exception as e:
        logger.error(f"更新RAG索引时出错: {e}")


# Product signals
@receiver(post_save, sender=Product)
def product_saved(sender, instance, **kwargs):
    """产品保存后更新索引"""
    _schedule_index_update('products')


@receiver(post_delete, sender=Product)
def product_deleted(sender, instance, **kwargs):
    """产品删除后更新索引"""
    _schedule_index_update('products')


# Inventory signals
@receiver(post_save, sender=Inventory)
def inventory_saved(sender, instance, **kwargs):
    """库存保存后更新索引"""
    _schedule_index_update('inventory')


@receiver(post_delete, sender=Inventory)
def inventory_deleted(sender, instance, **kwargs):
    """库存删除后更新索引"""
    _schedule_index_update('inventory')


# Transaction signals
@receiver(post_save, sender=Transaction)
def transaction_saved(sender, instance, **kwargs):
    """交易记录保存后更新索引"""
    _schedule_index_update('transactions')


# Customer signals
@receiver(post_save, sender=Customer)
def customer_saved(sender, instance, **kwargs):
    """客户保存后更新索引"""
    _schedule_index_update('customers')


@receiver(post_delete, sender=Customer)
def customer_deleted(sender, instance, **kwargs):
    """客户删除后更新索引"""
    _schedule_index_update('customers')
