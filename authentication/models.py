from __future__ import annotations

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    """Custom user manager supporting email as username."""
    
    def create_user(self, username, email=None, password=None, **extra_fields):
        if not username:
            raise ValueError('用户名不能为空')
        
        # 邮箱可选，如果没有则生成默认值
        if not email:
            email = f"{username}@placeholder.local"
        
        email = self.normalize_email(email)
        extra_fields.setdefault('role', User.ROLE_USER)  # 默认为普通用户
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('role', User.ROLE_SUPERADMIN)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')
        
        return self.create_user(username, email, password, **extra_fields)


class User(AbstractUser):
    """Extended User model with roles and profile information."""
    
    # Role choices - 三级权限：超级管理员、管理员、普通用户
    ROLE_SUPERADMIN = 'superadmin'
    ROLE_ADMIN = 'admin'
    ROLE_USER = 'user'
    
    ROLE_CHOICES = [
        (ROLE_SUPERADMIN, '超级管理员'),
        (ROLE_ADMIN, '管理员'),
        (ROLE_USER, '普通用户'),
    ]
    
    # Extended fields
    email = models.EmailField('邮箱', unique=True)
    role = models.CharField('角色', max_length=20, choices=ROLE_CHOICES, default=ROLE_USER)
    phone = models.CharField('手机号', max_length=20, blank=True, null=True)
    department = models.CharField('部门', max_length=100, blank=True, null=True)
    avatar = models.ImageField('头像', upload_to='avatars/', blank=True, null=True)
    avatar_url = models.URLField('头像URL', blank=True, null=True)
    
    # Account status
    is_locked = models.BooleanField('是否锁定', default=False)
    locked_until = models.DateTimeField('锁定截止时间', blank=True, null=True)
    
    # Timestamps
    created_at = models.DateTimeField('创建时间', auto_now_add=True)
    updated_at = models.DateTimeField('更新时间', auto_now=True)
    last_login_ip = models.GenericIPAddressField('最后登录IP', blank=True, null=True)
    
    objects = UserManager()
    
    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = ['email']
    
    class Meta:
        verbose_name = '用户'
        verbose_name_plural = '用户'
        ordering = ['-created_at']
    
    def __str__(self) -> str:
        return f"{self.username} ({self.get_role_display()})"
    
    @property
    def is_superadmin(self) -> bool:
        """超级管理员：拥有所有权限，可以分配管理员"""
        return self.role == self.ROLE_SUPERADMIN or self.is_superuser
    
    @property
    def is_admin(self) -> bool:
        """管理员：拥有增删改查权限，但不能分配管理员"""
        return self.role in [self.ROLE_SUPERADMIN, self.ROLE_ADMIN] or self.is_superuser
    
    @property
    def is_normal_user(self) -> bool:
        """普通用户：只有查看权限"""
        return self.role == self.ROLE_USER
    
    @property
    def can_manage_users(self) -> bool:
        """是否可以管理用户（分配管理员权限）- 仅超管"""
        return self.is_superadmin
    
    @property
    def can_edit_inventory(self) -> bool:
        """是否可以编辑库存数据 - 管理员及以上"""
        return self.is_admin
    
    @property
    def can_view_analytics(self) -> bool:
        """是否可以查看分析数据 - 所有用户都可以查看"""
        return True
    
    @property
    def is_manager(self) -> bool:
        """兼容旧代码"""
        return self.is_admin


class UserLoginHistory(models.Model):
    """Track user login history for audit purposes."""
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='login_history')
    login_at = models.DateTimeField('登录时间', auto_now_add=True)
    ip_address = models.GenericIPAddressField('IP地址', blank=True, null=True)
    user_agent = models.TextField('浏览器信息', blank=True, null=True)
    success = models.BooleanField('是否成功', default=True)
    failure_reason = models.CharField('失败原因', max_length=200, blank=True, null=True)
    
    class Meta:
        verbose_name = '登录历史'
        verbose_name_plural = '登录历史'
        ordering = ['-login_at']
    
    def __str__(self) -> str:
        status = '成功' if self.success else '失败'
        return f"{self.user.username} - {self.login_at} - {status}"


class LoginAttempt(models.Model):
    """Track failed login attempts for account lockout."""
    
    username = models.CharField('用户名', max_length=150)
    ip_address = models.GenericIPAddressField('IP地址', blank=True, null=True)
    attempted_at = models.DateTimeField('尝试时间', auto_now_add=True)
    
    class Meta:
        verbose_name = '登录尝试'
        verbose_name_plural = '登录尝试'
        ordering = ['-attempted_at']
    
    @classmethod
    def get_recent_failures(cls, username: str, minutes: int = 15) -> int:
        """获取指定时间内的失败次数"""
        from django.utils import timezone
        from datetime import timedelta
        
        cutoff = timezone.now() - timedelta(minutes=minutes)
        return cls.objects.filter(
            username=username,
            attempted_at__gte=cutoff
        ).count()
    
    @classmethod
    def clear_attempts(cls, username: str) -> None:
        """清除指定用户的登录尝试记录"""
        cls.objects.filter(username=username).delete()


class PasswordResetToken(models.Model):
    """Password reset token model."""
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reset_tokens')
    token = models.CharField('重置令牌', max_length=64, unique=True)
    created_at = models.DateTimeField('创建时间', auto_now_add=True)
    used = models.BooleanField('是否已使用', default=False)
    expires_at = models.DateTimeField('过期时间')
    
    class Meta:
        verbose_name = '密码重置令牌'
        verbose_name_plural = '密码重置令牌'
    
    def is_valid(self) -> bool:
        """检查令牌是否有效"""
        from django.utils import timezone
        return not self.used and self.expires_at > timezone.now()
    
    @classmethod
    def create_token(cls, user: User) -> 'PasswordResetToken':
        """创建新的重置令牌"""
        import secrets
        from django.utils import timezone
        from datetime import timedelta
        
        # 使旧令牌失效
        cls.objects.filter(user=user, used=False).update(used=True)
        
        token = secrets.token_urlsafe(48)
        expires_at = timezone.now() + timedelta(hours=1)
        
        return cls.objects.create(
            user=user,
            token=token,
            expires_at=expires_at
        )
