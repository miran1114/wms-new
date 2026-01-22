import axios, { AxiosInstance } from 'axios';

export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
  role_display: string;
  first_name: string;
  last_name: string;
  phone?: string;
  department?: string;
  avatar?: string;
  avatar_url?: string;
  avatar_full_url?: string;
  is_active: boolean;
  is_staff: boolean;
  is_locked?: boolean;
  date_joined: string;
  last_login?: string;
  created_at: string;
  updated_at: string;
  is_superadmin?: boolean;
  is_admin?: boolean;
  can_manage_users?: boolean;
  can_edit_inventory?: boolean;
  can_view_analytics?: boolean;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  remaining_attempts?: number;
  locked?: boolean;
  remaining_minutes?: number;
  user: {
    id: number;
    username: string;
    email: string;
    role: string;
    role_display: string;
    first_name: string;
    last_name: string;
    avatar?: string;
    is_superadmin: boolean;
    is_admin: boolean;
    can_manage_users: boolean;
    can_edit_inventory: boolean;
    can_view_analytics: boolean;
  };
}

export interface Role {
  value: string;
  label: string;
  description: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  phone?: string;
  department?: string;
}

export interface ChangePasswordData {
  old_password: string;
  new_password: string;
  new_password_confirm: string;
}

export interface LoginHistory {
  id: number;
  username: string;
  login_at: string;
  ip_address: string;
  success: boolean;
  failure_reason?: string;
}

export interface BatchOperationResult {
  deleted_count?: number;
  updated_count?: number;
  deleted_users?: string[];
  updated_users?: string[];
  skipped_users?: string[];
}

class AuthService {
  private client: AxiosInstance;

  constructor() {
    const baseURL = import.meta.env.VITE_API_BASE_URL;
    this.client = axios.create({
      baseURL: baseURL === '' ? '' : (baseURL || 'http://localhost:8000'),
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  private getAuthHeader() {
    const token = localStorage.getItem('access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    console.log('[AuthService] Attempting login for:', username);
    const response = await this.client.post<LoginResponse>('/api/auth/login/', {
      username,
      password,
    });
    
    console.log('[AuthService] Login response received');
    console.log('[AuthService] Access token:', response.data.access ? 'present' : 'missing');
    console.log('[AuthService] User:', response.data.user?.username);
    
    // Store tokens
    localStorage.setItem('access_token', response.data.access);
    localStorage.setItem('refresh_token', response.data.refresh);
    localStorage.setItem('user', JSON.stringify(response.data.user));
    
    // Verify storage
    console.log('[AuthService] Token stored:', !!localStorage.getItem('access_token'));
    console.log('[AuthService] User stored:', !!localStorage.getItem('user'));
    
    return response.data;
  }

  async register(data: RegisterData): Promise<{ code: number; message: string; data: User }> {
    const response = await this.client.post('/api/auth/register/', data);
    return response.data;
  }

  async refreshToken(): Promise<{ access: string }> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    
    const response = await this.client.post<{ access: string }>('/api/auth/refresh/', {
      refresh: refreshToken,
    });
    
    localStorage.setItem('access_token', response.data.access);
    return response.data;
  }

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<{ code: number; data: User }>('/api/auth/me/', {
      headers: this.getAuthHeader(),
    });
    return response.data.data;
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    const response = await this.client.put<{ code: number; data: User }>('/api/auth/me/update/', data, {
      headers: this.getAuthHeader(),
    });
    return response.data.data;
  }

  async changePassword(data: ChangePasswordData): Promise<void> {
    await this.client.post('/api/auth/me/password/', data, {
      headers: this.getAuthHeader(),
    });
  }

  async getUsers(params?: { role?: string; search?: string }): Promise<{ list: User[]; total: number }> {
    const response = await this.client.get<{ code: number; data: { list: User[]; total: number } }>('/api/auth/users/', {
      headers: this.getAuthHeader(),
      params,
    });
    return response.data.data;
  }

  async getUserById(id: number): Promise<User> {
    const response = await this.client.get<{ code: number; data: User }>(`/api/auth/users/${id}/`, {
      headers: this.getAuthHeader(),
    });
    return response.data.data;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const response = await this.client.patch<{ code: number; data: User }>(`/api/auth/users/${id}/`, data, {
      headers: this.getAuthHeader(),
    });
    return response.data.data;
  }

  async deleteUser(id: number): Promise<void> {
    await this.client.delete(`/api/auth/users/${id}/`, {
      headers: this.getAuthHeader(),
    });
  }

  async getLoginHistory(): Promise<{ list: LoginHistory[]; total: number }> {
    const response = await this.client.get<{ code: number; data: { list: LoginHistory[]; total: number } }>('/api/auth/login-history/', {
      headers: this.getAuthHeader(),
    });
    return response.data.data;
  }

  // 角色管理 API
  async getRoles(): Promise<Role[]> {
    const response = await this.client.get<{ code: number; data: Role[] }>('/api/auth/roles/', {
      headers: this.getAuthHeader(),
    });
    return response.data.data;
  }

  async assignRole(userId: number, role: string): Promise<User> {
    const response = await this.client.post<{ code: number; message: string; data: User }>(
      `/api/auth/users/${userId}/role/`,
      { role },
      { headers: this.getAuthHeader() }
    );
    return response.data.data;
  }

  // 头像上传
  async uploadAvatar(file: File): Promise<{ avatar_url: string }> {
    const formData = new FormData();
    formData.append('avatar', file);
    
    const response = await this.client.post<{ code: number; message: string; data: { avatar_url: string } }>(
      '/api/auth/me/avatar/',
      formData,
      {
        headers: {
          ...this.getAuthHeader(),
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data.data;
  }

  // 密码重置请求
  async requestPasswordReset(username: string): Promise<{ token: string; expires_in: string }> {
    const response = await this.client.post<{ code: number; message: string; data: { token: string; expires_in: string } }>(
      '/api/auth/password-reset/',
      { username }
    );
    return response.data.data;
  }

  // 确认密码重置
  async confirmPasswordReset(token: string, new_password: string, new_password_confirm: string): Promise<void> {
    await this.client.post('/api/auth/password-reset/confirm/', {
      token,
      new_password,
      new_password_confirm,
    });
  }

  // 批量删除用户
  async batchDeleteUsers(userIds: number[]): Promise<BatchOperationResult> {
    const response = await this.client.post<{ code: number; message: string; data: BatchOperationResult }>(
      '/api/auth/users/batch-delete/',
      { user_ids: userIds },
      { headers: this.getAuthHeader() }
    );
    return response.data.data;
  }

  // 批量修改角色
  async batchAssignRole(userIds: number[], role: string): Promise<BatchOperationResult> {
    const response = await this.client.post<{ code: number; message: string; data: BatchOperationResult }>(
      '/api/auth/users/batch-role/',
      { user_ids: userIds, role },
      { headers: this.getAuthHeader() }
    );
    return response.data.data;
  }

  // 解锁用户
  async unlockUser(userId: number): Promise<User> {
    const response = await this.client.post<{ code: number; message: string; data: User }>(
      `/api/auth/users/${userId}/unlock/`,
      {},
      { headers: this.getAuthHeader() }
    );
    return response.data.data;
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('access_token');
  }

  getStoredUser(): LoginResponse['user'] | null {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
    return null;
  }

  getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }
}

export const authService = new AuthService();
export default authService;
