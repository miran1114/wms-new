from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    CustomTokenObtainPairView,
    RegisterView,
    CurrentUserView,
    UpdateProfileView,
    ChangePasswordView,
    UserListView,
    UserDetailView,
    LoginHistoryView,
    AssignRoleView,
    RoleListView,
    AvatarUploadView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
    BatchDeleteUsersView,
    BatchAssignRoleView,
    UnlockUserView,
)

app_name = 'authentication'

urlpatterns = [
    # Auth endpoints
    path('login/', CustomTokenObtainPairView.as_view(), name='login'),
    path('register/', RegisterView.as_view(), name='register'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # Password reset
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    
    # User profile endpoints
    path('me/', CurrentUserView.as_view(), name='current_user'),
    path('me/update/', UpdateProfileView.as_view(), name='update_profile'),
    path('me/password/', ChangePasswordView.as_view(), name='change_password'),
    path('me/avatar/', AvatarUploadView.as_view(), name='upload_avatar'),
    
    # Admin user management endpoints
    path('users/', UserListView.as_view(), name='user_list'),
    path('users/<int:pk>/', UserDetailView.as_view(), name='user_detail'),
    path('users/<int:pk>/role/', AssignRoleView.as_view(), name='assign_role'),
    path('users/<int:pk>/unlock/', UnlockUserView.as_view(), name='unlock_user'),
    
    # Batch operations
    path('users/batch-delete/', BatchDeleteUsersView.as_view(), name='batch_delete_users'),
    path('users/batch-role/', BatchAssignRoleView.as_view(), name='batch_assign_role'),
    
    # Role management
    path('roles/', RoleListView.as_view(), name='role_list'),
    
    # Login history
    path('login-history/', LoginHistoryView.as_view(), name='login_history'),
]
