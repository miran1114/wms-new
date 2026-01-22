import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message, Divider, Alert, Modal } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useAuthStore } from '../stores/authStore';
import authService from '../services/auth';

const { Title, Text } = Typography;

interface LoginFormData {
  username: string;
  password: string;
}

interface RegisterFormData {
  username: string;
  password: string;
  password_confirm: string;
}

const Login: React.FC = () => {
  const { login, isLoading } = useAuthStore();
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [form] = Form.useForm();
  const [resetForm] = Form.useForm();
  const [loginError, setLoginError] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const token = localStorage.getItem('access_token');
  const userStr = localStorage.getItem('user');
  const isAuthed = !!token && !!userStr;

  if (isAuthed) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '20px',
      }}>
        <Card
          style={{
            width: '100%',
            maxWidth: 420,
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
            borderRadius: 12,
          }}
          bordered={false}
        >
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <Title level={3} style={{ marginBottom: 8, color: '#1890ff' }}>
              已检测到登录状态
            </Title>
            <Text type="secondary">请选择继续进入系统或清除会话重新登录</Text>
          </div>

          <Button
            type="primary"
            block
            style={{ height: 44, marginBottom: 12 }}
            onClick={() => window.location.href = '/'}
          >
            进入系统
          </Button>
          <Button
            danger
            block
            style={{ height: 44 }}
            onClick={() => {
              localStorage.removeItem('access_token');
              localStorage.removeItem('refresh_token');
              localStorage.removeItem('user');
              window.location.reload();
            }}
          >
            清除会话并重新登录
          </Button>
        </Card>
      </div>
    );
  }

  const handleLogin = async (values: LoginFormData) => {
    try {
      setLoginError(null);
      setRemainingAttempts(null);
      console.log('[Login] Starting login...');
      await login(values.username, values.password);
      console.log('[Login] Login completed');
      console.log('[Login] Token in localStorage:', !!localStorage.getItem('access_token'));
      message.success('Login successful!');
      
      // Small delay to ensure localStorage is written
      setTimeout(() => {
        console.log('[Login] Redirecting to /');
        window.location.href = '/';
      }, 100);
    } catch (err: any) {
      console.error('[Login] Error:', err);
      const response = err?.response?.data;
      
      if (response?.locked) {
        setLoginError(`账户已被锁定，请 ${response.remaining_minutes || 15} 分钟后重试`);
        setRemainingAttempts(0);
      } else if (response?.remaining_attempts !== undefined) {
        setRemainingAttempts(response.remaining_attempts);
        setLoginError(`密码错误，还剩 ${response.remaining_attempts} 次尝试机会`);
      } else {
        setLoginError(response?.detail || '登录失败');
      }
    }
  };

  // 密码重置请求
  const handlePasswordReset = async (values: { username: string }) => {
    setResetLoading(true);
    try {
      const result = await authService.requestPasswordReset(values.username);
      setResetToken(result.token);
      message.success('重置链接已生成！');
    } catch (error: any) {
      message.error(error.response?.data?.username?.[0] || '用户不存在');
    } finally {
      setResetLoading(false);
    }
  };

  // 确认密码重置
  const handleConfirmReset = async (values: { new_password: string; new_password_confirm: string }) => {
    if (!resetToken) return;
    
    setResetLoading(true);
    try {
      await authService.confirmPasswordReset(resetToken, values.new_password, values.new_password_confirm);
      message.success('密码重置成功！请使用新密码登录');
      setIsResetMode(false);
      setResetToken(null);
      resetForm.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.message || error.response?.data?.token?.[0] || '密码重置失败');
    } finally {
      setResetLoading(false);
    }
  };

  const handleRegister = async (values: RegisterFormData) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}/api/auth/register/`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        }
      );
      const data = await response.json();
      
      if (data.code === 0) {
        message.success('注册成功，请登录');
        setIsRegisterMode(false);
        form.resetFields();
      } else {
        message.error(data.message || '注册失败');
      }
    } catch (err) {
      message.error('注册失败，请稍后重试');
    }
  };

  const toggleMode = () => {
    setIsRegisterMode(!isRegisterMode);
    setIsResetMode(false);
    setLoginError(null);
    setRemainingAttempts(null);
    setResetToken(null);
    form.resetFields();
    resetForm.resetFields();
  };

  const toggleResetMode = () => {
    setIsResetMode(!isResetMode);
    setIsRegisterMode(false);
    setLoginError(null);
    setRemainingAttempts(null);
    setResetToken(null);
    form.resetFields();
    resetForm.resetFields();
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px',
    }}>
      <Card
        style={{
          width: '100%',
          maxWidth: 420,
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
          borderRadius: 12,
        }}
        bordered={false}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ marginBottom: 8, color: '#1890ff' }}>
            智能仓储管理系统
          </Title>
          <Text type="secondary">
            {isResetMode ? '重置密码' : isRegisterMode ? '创建新账户' : '欢迎回来，请登录您的账户'}
          </Text>
        </div>

        {isResetMode ? (
          // Password Reset Form
          !resetToken ? (
            <Form
              form={resetForm}
              name="reset_request"
              onFinish={handlePasswordReset}
              autoComplete="off"
              size="large"
            >
              <Form.Item
                name="username"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input
                  prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
                  placeholder="请输入用户名"
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={resetLoading}
                  block
                  style={{ height: 44 }}
                >
                  获取重置链接
                </Button>
              </Form.Item>
            </Form>
          ) : (
            <Form
              form={resetForm}
              name="reset_confirm"
              onFinish={handleConfirmReset}
              autoComplete="off"
              size="large"
            >
              <Alert
                message="重置链接已生成"
                description="请设置新密码"
                type="success"
                showIcon
                style={{ marginBottom: 16 }}
              />

              <Form.Item
                name="new_password"
                rules={[
                  { required: true, message: '请输入新密码' },
                  { min: 6, message: '密码至少6个字符' },
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                  placeholder="新密码"
                />
              </Form.Item>

              <Form.Item
                name="new_password_confirm"
                dependencies={['new_password']}
                rules={[
                  { required: true, message: '请确认新密码' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('new_password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('两次输入的密码不一致'));
                    },
                  }),
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                  placeholder="确认新密码"
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={resetLoading}
                  block
                  style={{ height: 44 }}
                >
                  重置密码
                </Button>
              </Form.Item>
            </Form>
          )
        ) : !isRegisterMode ? (
          // Login Form
          <Form
            form={form}
            name="login"
            onFinish={handleLogin}
            autoComplete="off"
            size="large"
          >
            {loginError && (
              <Alert
                message={loginError}
                type={remainingAttempts === 0 ? 'error' : 'warning'}
                showIcon
                icon={<ExclamationCircleOutlined />}
                style={{ marginBottom: 16 }}
              />
            )}

            <Form.Item
              name="username"
              rules={[{ required: true, message: '请输入用户名' }]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
                placeholder="用户名"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                placeholder="密码"
              />
            </Form.Item>

            <Form.Item>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                <Button type="link" size="small" onClick={toggleResetMode} style={{ padding: 0 }}>
                  忘记密码？
                </Button>
              </div>
              <Button
                type="primary"
                htmlType="submit"
                loading={isLoading}
                block
                style={{ height: 44 }}
              >
                登录
              </Button>
            </Form.Item>
          </Form>
        ) : (
          // Register Form
          <Form
            form={form}
            name="register"
            onFinish={handleRegister}
            autoComplete="off"
            size="large"
          >
            <Form.Item
              name="username"
              rules={[
                { required: true, message: '请输入用户名' },
                { min: 3, message: '用户名至少3个字符' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
                placeholder="用户名"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[
                { required: true, message: '请输入密码' },
                { min: 6, message: '密码至少6个字符' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                placeholder="密码"
              />
            </Form.Item>

            <Form.Item
              name="password_confirm"
              dependencies={['password']}
              rules={[
                { required: true, message: '请确认密码' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('两次输入的密码不一致'));
                  },
                }),
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                placeholder="确认密码"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={isLoading}
                block
                style={{ height: 44 }}
              >
                注册
              </Button>
            </Form.Item>
          </Form>
        )}

        <Divider plain>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {isResetMode ? '记起密码了？' : isRegisterMode ? '已有账户？' : '还没有账户？'}
          </Text>
        </Divider>

        <Button
          type="link"
          onClick={isResetMode ? toggleResetMode : toggleMode}
          block
          style={{ marginTop: -8 }}
        >
          {isResetMode ? '返回登录' : isRegisterMode ? '返回登录' : '注册新账户'}
        </Button>
      </Card>
    </div>
  );
};

export default Login;

