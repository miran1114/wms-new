import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, Layout, theme as antTheme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import Header from './components/Layout/Header';
import Home from './pages/Home';
import ProductDetail from './pages/ProductDetail';
import AIAnalysis from './pages/AIAnalysis';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Profile from './pages/Profile';
import ForecastDashboard from './pages/ForecastDashboard';
import CustomerAnalysis from './pages/CustomerAnalysis';
import DemandPrediction from './pages/DemandPrediction';
import DataUpload from './pages/DataUpload';
import UserManagement from './pages/UserManagement';
import ProtectedRoute from './components/ProtectedRoute';
import ChatWidget from './components/ChatWidget';
import { useInventoryStore } from './stores/inventoryStore';
import { useThemeStore } from './stores/themeStore';
import { websocketService } from './services/websocket';
import './App.css';

const { Content } = Layout;

// Check auth directly from localStorage
const checkAuth = () => {
  return !!(localStorage.getItem('access_token') && localStorage.getItem('user'));
};

function App() {
  const initializeWebSocket = useInventoryStore(state => state.initializeWebSocket);
  const [isAuthenticated, setIsAuthenticated] = useState(checkAuth);
  const theme = useThemeStore(state => state.theme);
  const isDark = theme === 'dark';

  useEffect(() => {
    // Re-check auth state on mount
    setIsAuthenticated(checkAuth());
  }, []);

  useEffect(() => {
    // Initialize WebSocket only when authenticated
    // Note: WebSocket is optional, errors are silently ignored
    if (isAuthenticated) {
      initializeWebSocket();

      // Listen to connection status (only log, don't show messages)
      websocketService.on('connection-status', (data) => {
        if (data.connected) {
          console.log('WebSocket: 实时数据连接已建立');
        } else {
          console.log('WebSocket: 实时数据连接已断开');
        }
      });

      websocketService.on('connection-error', (data) => {
        // Silently log WebSocket errors - this is optional functionality
        console.log('WebSocket connection not available:', data.error?.message || 'unknown error');
      });
    }

    return () => {
      if (isAuthenticated) {
        websocketService.disconnect();
      }
    };
  }, [initializeWebSocket, isAuthenticated]);

  // Theme configuration with blue-purple gradient colors
  const themeConfig = {
    algorithm: isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
    token: {
      // Primary colors - Blue-Purple gradient
      colorPrimary: isDark ? '#818cf8' : '#667eea',
      colorLink: isDark ? '#a5b4fc' : '#667eea',
      colorLinkHover: isDark ? '#c7d2fe' : '#764ba2',
      
      // Semantic colors
      colorSuccess: '#52c41a',
      colorWarning: '#faad14',
      colorError: '#ff4d4f',
      colorInfo: isDark ? '#818cf8' : '#667eea',
      
      // Border radius
      borderRadius: 10,
      borderRadiusLG: 16,
      borderRadiusSM: 6,
      
      // Background colors
      colorBgContainer: isDark ? '#1e293b' : '#ffffff',
      colorBgElevated: isDark ? '#293548' : '#ffffff',
      colorBgLayout: isDark ? '#0f172a' : '#f8fafc',
      colorBgSpotlight: isDark ? '#334155' : '#f1f5f9',
      
      // Text colors
      colorText: isDark ? '#f1f5f9' : '#1e293b',
      colorTextSecondary: isDark ? '#94a3b8' : '#64748b',
      colorTextTertiary: isDark ? '#64748b' : '#94a3b8',
      
      // Border colors
      colorBorder: isDark ? '#334155' : '#e2e8f0',
      colorBorderSecondary: isDark ? '#1e293b' : '#f1f5f9',
      
      // Shadows
      boxShadow: isDark 
        ? '0 4px 20px rgba(0, 0, 0, 0.3)' 
        : '0 4px 20px rgba(0, 0, 0, 0.08)',
      boxShadowSecondary: isDark 
        ? '0 2px 8px rgba(0, 0, 0, 0.4)' 
        : '0 2px 8px rgba(0, 0, 0, 0.06)',
      
      // Font
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    },
    components: {
      Button: {
        primaryShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
        defaultBorderColor: isDark ? '#334155' : '#e2e8f0',
      },
      Card: {
        headerBg: isDark ? '#334155' : '#f8fafc',
        colorBorderSecondary: isDark ? '#334155' : '#e2e8f0',
      },
      Table: {
        headerBg: isDark ? '#334155' : '#f8fafc',
        headerColor: isDark ? '#f1f5f9' : '#1e293b',
        rowHoverBg: isDark ? '#334155' : '#f1f5f9',
        borderColor: isDark ? '#334155' : '#e2e8f0',
      },
      Menu: {
        itemHoverBg: isDark ? '#334155' : '#f1f5f9',
        itemSelectedBg: isDark ? '#334155' : '#eff6ff',
        itemSelectedColor: isDark ? '#a5b4fc' : '#667eea',
      },
      Input: {
        activeBorderColor: isDark ? '#818cf8' : '#667eea',
        hoverBorderColor: isDark ? '#818cf8' : '#667eea',
      },
      Select: {
        optionSelectedBg: isDark ? '#334155' : '#eff6ff',
      },
    },
  };

  return (
    <ConfigProvider
      locale={zhCN}
      theme={themeConfig}
    >
      <div style={{position:'fixed',left:-9999,top:-9999}}>App Loaded</div>
      <Router>
        <Layout className="app-container" style={{ minHeight: '100vh' }}>
          {isAuthenticated && <Header />}
          <Content style={{ 
            margin: isAuthenticated ? '24px 16px' : 0, 
            padding: isAuthenticated ? 24 : 0, 
            background: 'transparent',
            minHeight: isAuthenticated ? 'calc(100vh - 112px)' : '100vh',
          }} className="app-content fade-in">
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              
              {/* Protected routes */}
              <Route path="/" element={
                <ProtectedRoute>
                  <Home />
                </ProtectedRoute>
              } />
              <Route path="/product/:id" element={
                <ProtectedRoute>
                  <ProductDetail />
                </ProtectedRoute>
              } />
              <Route path="/ai-analysis" element={
                <ProtectedRoute requiredPermission="view_analytics">
                  <AIAnalysis />
                </ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute requiredPermission="manage_users">
                  <Settings />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } />
              
              {/* Forecasting routes */}
              <Route path="/forecast" element={
                <ProtectedRoute requiredPermission="view_analytics">
                  <ForecastDashboard />
                </ProtectedRoute>
              } />
              <Route path="/forecast/customers" element={
                <ProtectedRoute requiredPermission="view_analytics">
                  <CustomerAnalysis />
                </ProtectedRoute>
              } />
              <Route path="/forecast/demand" element={
                <ProtectedRoute requiredPermission="view_analytics">
                  <DemandPrediction />
                </ProtectedRoute>
              } />
              
              {/* Data management */}
              <Route path="/data-upload" element={
                <ProtectedRoute>
                  <DataUpload />
                </ProtectedRoute>
              } />
              
              {/* User management - superadmin only */}
              <Route path="/user-management" element={
                <ProtectedRoute requiredPermission="manage_users">
                  <UserManagement />
                </ProtectedRoute>
              } />
              
              {/* Fallback */}
              <Route path="*" element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />} />
            </Routes>
            {/* Floating ChatWidget - only show when authenticated */}
            {isAuthenticated && <ChatWidget />}
          </Content>
        </Layout>
      </Router>
    </ConfigProvider>
  );
}

export default App;
