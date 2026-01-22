from __future__ import annotations

from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User, UserLoginHistory, PasswordResetToken


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model."""
    
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    is_superadmin = serializers.BooleanField(read_only=True)
    is_admin = serializers.BooleanField(read_only=True)
    can_manage_users = serializers.BooleanField(read_only=True)
    can_edit_inventory = serializers.BooleanField(read_only=True)
    can_view_analytics = serializers.BooleanField(read_only=True)
    avatar_full_url = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'role', 'role_display', 'phone', 'department', 'avatar', 'avatar_url', 'avatar_full_url',
            'is_active', 'is_staff', 'date_joined', 'last_login',
            'created_at', 'updated_at', 'is_locked',
            'is_superadmin', 'is_admin', 'can_manage_users', 
            'can_edit_inventory', 'can_view_analytics'
        ]
        read_only_fields = ['id', 'date_joined', 'last_login', 'created_at', 'updated_at']
    
    def get_avatar_full_url(self, obj):
        """获取头像完整URL"""
        request = self.context.get('request')
        if obj.avatar and hasattr(obj.avatar, 'url'):
            if request:
                return request.build_absolute_uri(obj.avatar.url)
            return obj.avatar.url
        return obj.avatar_url


class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new users."""
    
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True, required=True)
    email = serializers.EmailField(required=False, allow_blank=True)  # 邮箱可选
    
    class Meta:
        model = User
        fields = [
            'username', 'email', 'password', 'password_confirm',
            'first_name', 'last_name', 'phone', 'department'
        ]  # 移除 role 字段，不允许用户自己选择角色
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': '两次输入的密码不一致'})
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password_confirm')
        validated_data.pop('role', None)  # 确保不能自己设置角色
        user = User.objects.create_user(**validated_data)
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating user profile."""
    
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'phone', 'department', 'avatar', 'avatar_url']


class AvatarUploadSerializer(serializers.Serializer):
    """Serializer for avatar upload."""
    
    avatar = serializers.ImageField(required=True)
    
    def validate_avatar(self, value):
        # 限制文件大小为 5MB
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('图片大小不能超过 5MB')
        
        # 验证文件类型
        allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
        if value.content_type not in allowed_types:
            raise serializers.ValidationError('只支持 JPEG、PNG、GIF、WebP 格式的图片')
        
        return value


class PasswordResetRequestSerializer(serializers.Serializer):
    """Serializer for requesting password reset."""
    
    username = serializers.CharField(required=True)
    
    def validate_username(self, value):
        try:
            User.objects.get(username=value)
        except User.DoesNotExist:
            raise serializers.ValidationError('用户不存在')
        return value


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Serializer for confirming password reset."""
    
    token = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(required=True)
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': '两次输入的密码不一致'})
        
        try:
            reset_token = PasswordResetToken.objects.get(token=attrs['token'])
            if not reset_token.is_valid():
                raise serializers.ValidationError({'token': '重置链接已过期或已使用'})
            attrs['reset_token'] = reset_token
        except PasswordResetToken.DoesNotExist:
            raise serializers.ValidationError({'token': '无效的重置链接'})
        
        return attrs


class BatchDeleteSerializer(serializers.Serializer):
    """Serializer for batch delete operations."""
    
    user_ids = serializers.ListField(
        child=serializers.IntegerField(),
        min_length=1,
        max_length=100
    )
    
    def validate_user_ids(self, value):
        # 检查用户是否存在
        existing_ids = set(User.objects.filter(id__in=value).values_list('id', flat=True))
        invalid_ids = set(value) - existing_ids
        if invalid_ids:
            raise serializers.ValidationError(f'以下用户ID不存在: {list(invalid_ids)}')
        return value


class BatchRoleAssignSerializer(serializers.Serializer):
    """Serializer for batch role assignment."""
    
    user_ids = serializers.ListField(
        child=serializers.IntegerField(),
        min_length=1,
        max_length=100
    )
    role = serializers.ChoiceField(choices=[User.ROLE_ADMIN, User.ROLE_USER])


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for password change."""
    
    old_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(required=True, write_only=True)
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({'new_password_confirm': '两次输入的密码不一致'})
        return attrs
    
    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('原密码不正确')
        return value


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom JWT token serializer with additional user data."""
    
    def validate(self, attrs):
        data = super().validate(attrs)
        
        # 获取头像URL
        avatar_url = None
        if self.user.avatar and hasattr(self.user.avatar, 'url'):
            avatar_url = self.user.avatar.url
        elif self.user.avatar_url:
            avatar_url = self.user.avatar_url
        
        # Add custom claims
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'role': self.user.role,
            'role_display': self.user.get_role_display(),
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
            'avatar': avatar_url,
            'is_superadmin': self.user.is_superadmin,
            'is_admin': self.user.is_admin,
            'can_manage_users': self.user.can_manage_users,
            'can_edit_inventory': self.user.can_edit_inventory,
            'can_view_analytics': self.user.can_view_analytics,
        }
        
        return data
    
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        # Add custom claims to token
        token['username'] = user.username
        token['email'] = user.email
        token['role'] = user.role
        
        return token


class LoginHistorySerializer(serializers.ModelSerializer):
    """Serializer for login history."""
    
    username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = UserLoginHistory
        fields = ['id', 'username', 'login_at', 'ip_address', 'success', 'failure_reason']
