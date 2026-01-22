from __future__ import annotations

from django.contrib.auth import update_session_auth_hash
from django.db import models
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from core.models import OperationLog
from .models import User, UserLoginHistory, LoginAttempt, PasswordResetToken
from .serializers import (
    UserSerializer,
    UserCreateSerializer,
    UserUpdateSerializer,
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    LoginHistorySerializer,
    AvatarUploadSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    BatchDeleteSerializer,
    BatchRoleAssignSerializer,
)
from .permissions import IsAdminUser, IsManagerOrAdmin, IsSuperAdmin

# 登录失败锁定配置
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_DURATION_MINUTES = 15


class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom login view with login history tracking and account lockout."""
    
    serializer_class = CustomTokenObtainPairSerializer
    
    def post(self, request: Request, *args, **kwargs) -> Response:
        ip_address = self.get_client_ip(request)
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        username = request.data.get('username', '')
        
        # 检查账户是否被锁定
        try:
            user = User.objects.get(username=username)
            if user.is_locked:
                from django.utils import timezone
                if user.locked_until and user.locked_until > timezone.now():
                    remaining = (user.locked_until - timezone.now()).seconds // 60 + 1
                    return Response({
                        'detail': f'账户已被锁定，请 {remaining} 分钟后重试',
                        'locked': True,
                        'remaining_minutes': remaining
                    }, status=status.HTTP_403_FORBIDDEN)
                else:
                    # 锁定已过期，解锁账户
                    user.is_locked = False
                    user.locked_until = None
                    user.save(update_fields=['is_locked', 'locked_until'])
                    LoginAttempt.clear_attempts(username)
        except User.DoesNotExist:
            pass
        
        # 检查最近失败次数
        recent_failures = LoginAttempt.get_recent_failures(username)
        if recent_failures >= MAX_LOGIN_ATTEMPTS:
            return Response({
                'detail': f'登录失败次数过多，请 {LOCKOUT_DURATION_MINUTES} 分钟后重试',
                'locked': True,
                'remaining_minutes': LOCKOUT_DURATION_MINUTES
            }, status=status.HTTP_403_FORBIDDEN)
        
        response = super().post(request, *args, **kwargs)
        
        if response.status_code == 200:
            # Successful login - clear attempts
            try:
                user = User.objects.get(username=username)
                LoginAttempt.clear_attempts(username)
                UserLoginHistory.objects.create(
                    user=user,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    success=True
                )
                user.last_login_ip = ip_address
                user.save(update_fields=['last_login_ip'])
                
                OperationLog.objects.create(
                    user_id=str(user.id),
                    username=user.username,
                    operation_type='USER_LOGIN',
                    operation_detail=f'用户 {user.username} 登录成功',
                    ip_address=ip_address
                )
            except User.DoesNotExist:
                pass
        else:
            # Failed login - record attempt
            LoginAttempt.objects.create(
                username=username,
                ip_address=ip_address
            )
            
            try:
                user = User.objects.get(username=username)
                UserLoginHistory.objects.create(
                    user=user,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    success=False,
                    failure_reason='密码错误'
                )
                
                # 检查是否需要锁定账户
                failures = LoginAttempt.get_recent_failures(username)
                if failures >= MAX_LOGIN_ATTEMPTS:
                    from django.utils import timezone
                    from datetime import timedelta
                    user.is_locked = True
                    user.locked_until = timezone.now() + timedelta(minutes=LOCKOUT_DURATION_MINUTES)
                    user.save(update_fields=['is_locked', 'locked_until'])
                    
                    return Response({
                        'detail': f'登录失败次数过多，账户已被锁定 {LOCKOUT_DURATION_MINUTES} 分钟',
                        'locked': True,
                        'remaining_minutes': LOCKOUT_DURATION_MINUTES
                    }, status=status.HTTP_403_FORBIDDEN)
                else:
                    remaining_attempts = MAX_LOGIN_ATTEMPTS - failures
                    response.data['remaining_attempts'] = remaining_attempts
                    
            except User.DoesNotExist:
                pass
        
        return response
    
    @staticmethod
    def get_client_ip(request: Request) -> str:
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR', '')
        return ip


class RegisterView(generics.CreateAPIView):
    """User registration view."""
    
    queryset = User.objects.all()
    serializer_class = UserCreateSerializer
    permission_classes = [permissions.AllowAny]
    
    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        OperationLog.objects.create(
            user_id=str(user.id),
            username=user.username,
            operation_type='USER_REGISTER',
            operation_detail=f'新用户注册: {user.username}',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': '注册成功',
            'data': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class CurrentUserView(APIView):
    """Get current user profile."""
    
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request: Request) -> Response:
        serializer = UserSerializer(request.user)
        return Response({
            'code': 0,
            'data': serializer.data
        })


class UpdateProfileView(generics.UpdateAPIView):
    """Update current user profile."""
    
    serializer_class = UserUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user
    
    def update(self, request: Request, *args, **kwargs) -> Response:
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        return Response({
            'code': 0,
            'message': '个人资料更新成功',
            'data': UserSerializer(instance).data
        })


class ChangePasswordView(APIView):
    """Change user password."""
    
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request: Request) -> Response:
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        update_session_auth_hash(request, user)
        
        OperationLog.objects.create(
            user_id=str(user.id),
            username=user.username,
            operation_type='PASSWORD_CHANGE',
            operation_detail=f'用户 {user.username} 修改了密码',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': '密码修改成功'
        })


class UserListView(generics.ListAPIView):
    """List all users (admin only)."""
    
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        # Filter by role
        role = self.request.query_params.get('role')
        if role:
            queryset = queryset.filter(role=role)
        
        # Search by username or email
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                models.Q(username__icontains=search) |
                models.Q(email__icontains=search) |
                models.Q(first_name__icontains=search) |
                models.Q(last_name__icontains=search)
            )
        
        return queryset
    
    def list(self, request: Request, *args, **kwargs) -> Response:
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'code': 0,
            'data': {
                'list': serializer.data,
                'total': queryset.count()
            }
        })


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    """User detail view (superadmin only for delete, admin for view/update)."""
    
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]
    
    def get_permissions(self):
        """删除操作需要超级管理员权限"""
        if self.request.method == 'DELETE':
            return [permissions.IsAuthenticated(), IsSuperAdmin()]
        return super().get_permissions()
    
    def retrieve(self, request: Request, *args, **kwargs) -> Response:
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return Response({
            'code': 0,
            'data': serializer.data
        })
    
    def update(self, request: Request, *args, **kwargs) -> Response:
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        OperationLog.objects.create(
            user_id=str(request.user.id),
            username=request.user.username,
            operation_type='USER_UPDATE',
            operation_detail=f'管理员 {request.user.username} 更新了用户 {instance.username} 的信息',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': '用户信息更新成功',
            'data': serializer.data
        })
    
    def destroy(self, request: Request, *args, **kwargs) -> Response:
        instance = self.get_object()
        username = instance.username
        
        # 不能删除自己
        if instance == request.user:
            return Response({
                'code': 1,
                'message': '不能删除当前登录用户'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # 不能删除其他超级管理员
        if instance.is_superadmin:
            return Response({
                'code': 1,
                'message': '不能删除超级管理员'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        self.perform_destroy(instance)
        
        OperationLog.objects.create(
            user_id=str(request.user.id),
            username=request.user.username,
            operation_type='USER_DELETE',
            operation_detail=f'超级管理员 {request.user.username} 删除了用户 {username}',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': '用户删除成功'
        })


class LoginHistoryView(generics.ListAPIView):
    """View login history."""
    
    serializer_class = LoginHistorySerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.is_admin:
            # Admin can see all login history
            return UserLoginHistory.objects.all()
        # Regular users can only see their own history
        return UserLoginHistory.objects.filter(user=user)
    
    def list(self, request: Request, *args, **kwargs) -> Response:
        queryset = self.filter_queryset(self.get_queryset())[:100]  # Limit to 100 records
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'code': 0,
            'data': {
                'list': serializer.data,
                'total': queryset.count()
            }
        })


class AssignRoleView(APIView):
    """Assign or revoke admin role (super admin only)."""
    
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    
    def post(self, request: Request, pk: int) -> Response:
        """Assign admin role to a user."""
        try:
            target_user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({
                'code': 1,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Cannot change superadmin's own role
        if target_user == request.user:
            return Response({
                'code': 1,
                'message': '不能修改自己的角色'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Cannot change another superadmin's role
        if target_user.is_superadmin:
            return Response({
                'code': 1,
                'message': '不能修改其他超级管理员的角色'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        new_role = request.data.get('role')
        if new_role not in [User.ROLE_ADMIN, User.ROLE_USER]:
            return Response({
                'code': 1,
                'message': '无效的角色类型，只能设置为管理员或普通用户'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        old_role = target_user.get_role_display()
        target_user.role = new_role
        target_user.save(update_fields=['role'])
        
        OperationLog.objects.create(
            user_id=str(request.user.id),
            username=request.user.username,
            operation_type='ROLE_CHANGE',
            operation_detail=f'超级管理员 {request.user.username} 将用户 {target_user.username} 的角色从 {old_role} 修改为 {target_user.get_role_display()}',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': f'用户 {target_user.username} 的角色已更新为 {target_user.get_role_display()}',
            'data': UserSerializer(target_user).data
        })


class RoleListView(APIView):
    """Get available roles list."""
    
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request: Request) -> Response:
        # Only superadmin and admin can see all roles
        if request.user.is_admin:
            roles = [
                {'value': User.ROLE_SUPERADMIN, 'label': '超级管理员', 'description': '拥有所有权限，可以分配管理员'},
                {'value': User.ROLE_ADMIN, 'label': '管理员', 'description': '拥有增删改查权限，但不能分配管理员'},
                {'value': User.ROLE_USER, 'label': '普通用户', 'description': '只有查看权限，不能进行增删改操作'},
            ]
        else:
            roles = [
                {'value': User.ROLE_USER, 'label': '普通用户', 'description': '只有查看权限'},
            ]
        
        return Response({
            'code': 0,
            'data': roles
        })


class AvatarUploadView(APIView):
    """Upload user avatar."""
    
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request: Request) -> Response:
        serializer = AvatarUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user = request.user
        
        # 删除旧头像
        if user.avatar:
            user.avatar.delete(save=False)
        
        user.avatar = serializer.validated_data['avatar']
        user.save(update_fields=['avatar'])
        
        avatar_url = request.build_absolute_uri(user.avatar.url) if user.avatar else None
        
        return Response({
            'code': 0,
            'message': '头像上传成功',
            'data': {
                'avatar_url': avatar_url
            }
        })


class PasswordResetRequestView(APIView):
    """Request password reset."""
    
    permission_classes = [permissions.AllowAny]
    
    def post(self, request: Request) -> Response:
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        username = serializer.validated_data['username']
        user = User.objects.get(username=username)
        
        # 创建重置令牌
        reset_token = PasswordResetToken.create_token(user)
        
        # 在实际应用中，这里应该发送邮件
        # 这里我们直接返回令牌（仅用于演示）
        return Response({
            'code': 0,
            'message': '密码重置链接已生成',
            'data': {
                'token': reset_token.token,
                'expires_in': '1小时',
                'note': '实际应用中应通过邮件发送此链接'
            }
        })


class PasswordResetConfirmView(APIView):
    """Confirm password reset with token."""
    
    permission_classes = [permissions.AllowAny]
    
    def post(self, request: Request) -> Response:
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        reset_token = serializer.validated_data['reset_token']
        user = reset_token.user
        
        # 重置密码
        user.set_password(serializer.validated_data['new_password'])
        user.is_locked = False
        user.locked_until = None
        user.save(update_fields=['password', 'is_locked', 'locked_until'])
        
        # 标记令牌为已使用
        reset_token.used = True
        reset_token.save(update_fields=['used'])
        
        # 清除登录尝试记录
        LoginAttempt.clear_attempts(user.username)
        
        OperationLog.objects.create(
            user_id=str(user.id),
            username=user.username,
            operation_type='PASSWORD_RESET',
            operation_detail=f'用户 {user.username} 通过重置链接修改了密码',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': '密码重置成功，请使用新密码登录'
        })


class BatchDeleteUsersView(APIView):
    """Batch delete users (superadmin only)."""
    
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    
    def post(self, request: Request) -> Response:
        serializer = BatchDeleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user_ids = serializer.validated_data['user_ids']
        current_user_id = request.user.id
        
        # 过滤掉当前用户和超级管理员
        users_to_delete = User.objects.filter(id__in=user_ids).exclude(
            id=current_user_id
        ).exclude(
            role=User.ROLE_SUPERADMIN
        )
        
        deleted_count = 0
        deleted_usernames = []
        skipped_users = []
        
        for user in users_to_delete:
            deleted_usernames.append(user.username)
            deleted_count += 1
        
        # 检查被跳过的用户
        for uid in user_ids:
            if uid == current_user_id:
                skipped_users.append(f'ID {uid} (当前用户)')
            else:
                user = User.objects.filter(id=uid, role=User.ROLE_SUPERADMIN).first()
                if user:
                    skipped_users.append(f'{user.username} (超级管理员)')
        
        # 执行删除
        users_to_delete.delete()
        
        if deleted_count > 0:
            OperationLog.objects.create(
                user_id=str(request.user.id),
                username=request.user.username,
                operation_type='BATCH_USER_DELETE',
                operation_detail=f'超级管理员 {request.user.username} 批量删除了 {deleted_count} 个用户: {", ".join(deleted_usernames)}',
                ip_address=request.META.get('REMOTE_ADDR', '')
            )
        
        return Response({
            'code': 0,
            'message': f'成功删除 {deleted_count} 个用户',
            'data': {
                'deleted_count': deleted_count,
                'deleted_users': deleted_usernames,
                'skipped_users': skipped_users
            }
        })


class BatchAssignRoleView(APIView):
    """Batch assign role to users (superadmin only)."""
    
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    
    def post(self, request: Request) -> Response:
        serializer = BatchRoleAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        user_ids = serializer.validated_data['user_ids']
        new_role = serializer.validated_data['role']
        current_user_id = request.user.id
        
        # 过滤掉当前用户和超级管理员
        users_to_update = User.objects.filter(id__in=user_ids).exclude(
            id=current_user_id
        ).exclude(
            role=User.ROLE_SUPERADMIN
        )
        
        updated_count = 0
        updated_usernames = []
        skipped_users = []
        
        for user in users_to_update:
            if user.role != new_role:
                old_role = user.get_role_display()
                user.role = new_role
                user.save(update_fields=['role'])
                updated_usernames.append(user.username)
                updated_count += 1
        
        # 检查被跳过的用户
        for uid in user_ids:
            if uid == current_user_id:
                skipped_users.append(f'ID {uid} (当前用户)')
            else:
                user = User.objects.filter(id=uid, role=User.ROLE_SUPERADMIN).first()
                if user:
                    skipped_users.append(f'{user.username} (超级管理员)')
        
        if updated_count > 0:
            role_display = dict(User.ROLE_CHOICES).get(new_role, new_role)
            OperationLog.objects.create(
                user_id=str(request.user.id),
                username=request.user.username,
                operation_type='BATCH_ROLE_CHANGE',
                operation_detail=f'超级管理员 {request.user.username} 批量将 {updated_count} 个用户的角色修改为{role_display}: {", ".join(updated_usernames)}',
                ip_address=request.META.get('REMOTE_ADDR', '')
            )
        
        return Response({
            'code': 0,
            'message': f'成功更新 {updated_count} 个用户的角色',
            'data': {
                'updated_count': updated_count,
                'updated_users': updated_usernames,
                'skipped_users': skipped_users
            }
        })


class UnlockUserView(APIView):
    """Unlock a locked user account (admin only)."""
    
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    
    def post(self, request: Request, pk: int) -> Response:
        try:
            target_user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({
                'code': 1,
                'message': '用户不存在'
            }, status=status.HTTP_404_NOT_FOUND)
        
        if not target_user.is_locked:
            return Response({
                'code': 1,
                'message': '用户未被锁定'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        target_user.is_locked = False
        target_user.locked_until = None
        target_user.save(update_fields=['is_locked', 'locked_until'])
        LoginAttempt.clear_attempts(target_user.username)
        
        OperationLog.objects.create(
            user_id=str(request.user.id),
            username=request.user.username,
            operation_type='USER_UNLOCK',
            operation_detail=f'管理员 {request.user.username} 解锁了用户 {target_user.username}',
            ip_address=request.META.get('REMOTE_ADDR', '')
        )
        
        return Response({
            'code': 0,
            'message': f'用户 {target_user.username} 已解锁',
            'data': UserSerializer(target_user).data
        })
