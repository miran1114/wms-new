from __future__ import annotations

from rest_framework import permissions
from rest_framework.request import Request
from rest_framework.views import APIView


class IsSuperAdmin(permissions.BasePermission):
    """Permission class for super admin users only - can manage admin roles."""
    
    message = '只有超级管理员才能执行此操作'
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_superadmin
        )


class IsAdminUser(permissions.BasePermission):
    """Permission class for admin users (including super admin)."""
    
    message = '只有管理员才能执行此操作'
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_admin
        )


class IsManagerOrAdmin(permissions.BasePermission):
    """Permission class for managers and admins (backward compatibility)."""
    
    message = '只有管理员才能执行此操作'
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.is_admin
        )


class CanEditInventory(permissions.BasePermission):
    """Permission class for users who can edit inventory - admin and superadmin only."""
    
    message = '您没有权限编辑库存，只有管理员才能执行增删改操作'
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        # 所有认证用户都可以查看（GET, HEAD, OPTIONS）
        if request.method in permissions.SAFE_METHODS:
            return bool(request.user and request.user.is_authenticated)
        # 只有管理员才能进行增删改操作
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.can_edit_inventory
        )


class CanViewAnalytics(permissions.BasePermission):
    """Permission class for users who can view analytics - all authenticated users."""
    
    message = '您没有权限查看分析数据'
    
    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.can_view_analytics
        )


class IsOwnerOrAdmin(permissions.BasePermission):
    """Permission class for object owners or admins."""
    
    message = '您只能操作自己的资源'
    
    def has_object_permission(self, request: Request, view: APIView, obj) -> bool:
        if request.user.is_admin:
            return True
        return obj.user == request.user if hasattr(obj, 'user') else False
