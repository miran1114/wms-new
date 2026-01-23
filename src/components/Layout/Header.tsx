import React from 'react';
import { Layout, Menu, Badge, Avatar, Dropdown, Button, Space, Tooltip, Tag } from 'antd';
import { 
  BellOutlined, 
  UserOutlined, 
  LogoutOutlined,
  SettingOutlined,
  DashboardOutlined,
  BarChartOutlined,
  RobotOutlined,
  LineChartOutlined,
  TeamOutlined,
  UploadOutlined,
  SunOutlined,
  MoonOutlined,
  CrownOutlined,
  SafetyOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { APP_CONFIG } from '../../utils/constants';
import { useAuthStore } from '../../stores/authStore';
import { useThemeStore } from '../../stores/themeStore';
import mylodyLogo from '../../assets/mylody-logo.png';
import './Header.css';

const { Header: AntHeader } = Layout;

const Header: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';
  
  // Helper function for permission check
  const hasPermission = (permission: string) => {
    if (!user) return false;
    if (permission === 'manage_users') return user.can_manage_users || user.is_superadmin;
    if (user.is_admin) return true;
    if (permission === 'view_analytics') return user.can_view_analytics;
    if (permission === 'edit_inventory') return user.can_edit_inventory;
    return false;
  };

  // Build menu items based on permissions
  const baseMenuItems = [
    {
      key: '/data-upload',
      icon: <UploadOutlined />,
      label: '数据上传',
    },
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: '库存总览',
    },
    {
      key: '/ai-analysis',
      icon: <RobotOutlined />,
      label: 'AI分析',
    },
    {
      key: '/forecast',
      icon: <BarChartOutlined />,
      label: '预测仪表板',
    },
    {
      key: '/forecast/customers',
      icon: <TeamOutlined />,
      label: '客户分析',
    },
    {
      key: '/forecast/demand',
      icon: <LineChartOutlined />,
      label: '需求预测',
    },
  ];

  // Add user management for superadmin
  const menuItems = hasPermission('manage_users')
    ? [...baseMenuItems, {
        key: '/user-management',
        icon: <UserSwitchOutlined />,
        label: '用户管理',
      }]
    : baseMenuItems;

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '系统设置',
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
    },
  ];

  const handleMenuClick = (key: string) => {
    navigate(key);
  };

  const handleUserMenuClick = ({ key }: { key: string }) => {
    if (key === 'logout') {
      logout();
      navigate('/login');
    } else if (key === 'profile') {
      navigate('/profile');
    } else if (key === 'settings') {
      navigate('/settings');
    }
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      superadmin: 'gold',
      admin: 'blue',
      user: 'default',
      manager: 'orange',
      analyst: 'cyan',
      operator: 'green',
      viewer: 'default',
    };
    return colors[role] || 'default';
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      superadmin: '超级管理员',
      admin: '管理员',
      user: '普通用户',
      manager: '经理',
      analyst: '分析师',
      operator: '操作员',
      viewer: '查看者',
    };
    return labels[role] || role;
  };

  const getRoleIcon = (role: string) => {
    if (role === 'superadmin') return <CrownOutlined />;
    if (role === 'admin') return <SafetyOutlined />;
    return <UserOutlined />;
  };

  return (
    <AntHeader className="app-header responsive-header modern-header">
      <div className="header-left">
        <div className="logo-container" onClick={() => navigate('/')}>
          <img 
            src={mylodyLogo} 
            alt="Mylody Logo" 
            style={{ 
              width: 36, 
              height: 36, 
              borderRadius: 8,
              objectFit: 'contain'
            }} 
          />
          <span className="logo-text gradient-text">
            {APP_CONFIG.NAME}
          </span>
        </div>
        
        <Menu
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => handleMenuClick(key)}
          className="nav-menu responsive-menu"
        />
      </div>

      <div className="header-right responsive-header-actions">
        {/* Theme Toggle */}
        <Tooltip title={isDark ? '切换到浅色模式' : '切换到深色模式'}>
          <Button 
            type="text" 
            icon={isDark ? <SunOutlined /> : <MoonOutlined />}
            onClick={toggleTheme}
            className="theme-toggle-btn"
          />
        </Tooltip>

        {/* Notifications */}
        <Tooltip title="通知">
          <Badge count={3} size="small">
            <Button 
              type="text" 
              icon={<BellOutlined />} 
              size="middle"
              className="notification-btn responsive-button"
            />
          </Badge>
        </Tooltip>

        {/* User Menu */}
        <Dropdown
          menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
          placement="bottomRight"
          arrow
        >
          <div className="user-menu-trigger responsive-user-menu">
            <Avatar 
              size="small" 
              icon={<UserOutlined />} 
              src={user?.avatar}
              className="user-avatar"
            />
            <Space size={4} className="user-info">
              <span className="username">{user?.username || '用户'}</span>
              {user?.role && (
                <Tag 
                  icon={getRoleIcon(user.role)}
                  color={getRoleColor(user.role)} 
                  className="role-tag"
                >
                  {getRoleLabel(user.role)}
                </Tag>
              )}
            </Space>
          </div>
        </Dropdown>
      </div>
    </AntHeader>
  );
};

export default Header;