import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Table,
  Tag,
  Space,
  Button,
  Modal,
  Select,
  message,
  Input,
  Avatar,
  Typography,
  Tooltip,
  Popconfirm,
  Badge,
  Row,
  Col,
  Statistic,
  Dropdown,
  Alert,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  UserOutlined,
  SearchOutlined,
  CrownOutlined,
  SafetyOutlined,
  TeamOutlined,
  ReloadOutlined,
  UserSwitchOutlined,
  DeleteOutlined,
  DownOutlined,
  LockOutlined,
  UnlockOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../stores/authStore';
import authService, { User } from '../services/auth';
import * as XLSX from 'xlsx';

const { Title, Text } = Typography;
const { Option } = Select;

interface Role {
  value: string;
  label: string;
  description: string;
}

const UserManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser, isAuthenticated } = useAuthStore();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [newRole, setNewRole] = useState('');
  const [roleChanging, setRoleChanging] = useState(false);
  // 批量操作状态
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchRoleModalVisible, setBatchRoleModalVisible] = useState(false);
  const [batchNewRole, setBatchNewRole] = useState('');

  // 权限检查
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!currentUser?.can_manage_users) {
      message.error('您没有权限访问用户管理页面');
      navigate('/');
    }
  }, [isAuthenticated, currentUser, navigate]);

  // 加载用户列表
  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await authService.getUsers({ role: roleFilter, search: searchText });
      setUsers(response.list || []);
    } catch (error: any) {
      message.error('加载用户列表失败');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, searchText]);

  // 加载角色列表
  const loadRoles = useCallback(async () => {
    try {
      const response = await authService.getRoles();
      setRoles(response || []);
    } catch (error: any) {
      console.error('加载角色列表失败:', error);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.can_manage_users) {
      loadUsers();
      loadRoles();
    }
  }, [currentUser, loadUsers, loadRoles]);

  // 打开角色修改弹窗
  const handleEditRole = (user: User) => {
    setSelectedUser(user);
    setNewRole(user.role);
    setRoleModalVisible(true);
  };

  // 修改用户角色
  const handleRoleChange = async () => {
    if (!selectedUser || !newRole) return;
    
    setRoleChanging(true);
    try {
      await authService.assignRole(selectedUser.id, newRole);
      message.success(`用户 ${selectedUser.username} 的角色已更新`);
      setRoleModalVisible(false);
      loadUsers(); // 刷新列表
    } catch (error: any) {
      message.error(error.response?.data?.message || '角色修改失败');
    } finally {
      setRoleChanging(false);
    }
  };

  // 删除用户
  const handleDeleteUser = async (user: User) => {
    try {
      await authService.deleteUser(user.id);
      message.success(`用户 ${user.username} 已删除`);
      loadUsers(); // 刷新列表
    } catch (error: any) {
      message.error(error.response?.data?.message || '删除用户失败');
    }
  };

  // 解锁用户
  const handleUnlockUser = async (user: User) => {
    try {
      await authService.unlockUser(user.id);
      message.success(`用户 ${user.username} 已解锁`);
      loadUsers();
    } catch (error: any) {
      message.error(error.response?.data?.message || '解锁用户失败');
    }
  };

  // 批量删除
  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要删除的用户');
      return;
    }

    Modal.confirm({
      title: '批量删除用户',
      content: `确定要删除选中的 ${selectedRowKeys.length} 个用户吗？此操作不可撤销。`,
      okText: '确认删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        setBatchLoading(true);
        try {
          const result = await authService.batchDeleteUsers(selectedRowKeys as number[]);
          message.success(`成功删除 ${result.deleted_count} 个用户`);
          if (result.skipped_users && result.skipped_users.length > 0) {
            message.warning(`以下用户被跳过: ${result.skipped_users.join(', ')}`);
          }
          setSelectedRowKeys([]);
          loadUsers();
        } catch (error: any) {
          message.error(error.response?.data?.message || '批量删除失败');
        } finally {
          setBatchLoading(false);
        }
      },
    });
  };

  // 批量修改角色
  const handleBatchRoleChange = async () => {
    if (!batchNewRole) {
      message.warning('请选择新角色');
      return;
    }

    setBatchLoading(true);
    try {
      const result = await authService.batchAssignRole(selectedRowKeys as number[], batchNewRole);
      message.success(`成功更新 ${result.updated_count} 个用户的角色`);
      if (result.skipped_users && result.skipped_users.length > 0) {
        message.warning(`以下用户被跳过: ${result.skipped_users.join(', ')}`);
      }
      setSelectedRowKeys([]);
      setBatchRoleModalVisible(false);
      loadUsers();
    } catch (error: any) {
      message.error(error.response?.data?.message || '批量修改角色失败');
    } finally {
      setBatchLoading(false);
    }
  };

  // 导出用户数据到 Excel
  const handleExportUsers = () => {
    const exportData = users.map(user => ({
      '用户名': user.username,
      '邮箱': user.email,
      '角色': user.role_display || user.role,
      '部门': user.department || '-',
      '状态': user.is_active ? '正常' : '禁用',
      '账户锁定': user.is_locked ? '是' : '否',
      '注册时间': user.created_at ? new Date(user.created_at).toLocaleDateString('zh-CN') : '-',
      '最后登录': user.last_login ? new Date(user.last_login).toLocaleString('zh-CN') : '-',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '用户列表');
    
    // 设置列宽
    ws['!cols'] = [
      { wch: 15 }, { wch: 25 }, { wch: 12 }, { wch: 15 },
      { wch: 8 }, { wch: 10 }, { wch: 15 }, { wch: 20 },
    ];

    XLSX.writeFile(wb, `用户列表_${new Date().toLocaleDateString('zh-CN')}.xlsx`);
    message.success('导出成功！');
  };

  // 批量操作下拉菜单
  const batchMenuItems: MenuProps['items'] = [
    {
      key: 'batchRole',
      icon: <UserSwitchOutlined />,
      label: '批量修改角色',
      onClick: () => {
        if (selectedRowKeys.length === 0) {
          message.warning('请先选择用户');
          return;
        }
        setBatchRoleModalVisible(true);
      },
    },
    {
      key: 'batchDelete',
      icon: <DeleteOutlined />,
      label: '批量删除',
      danger: true,
      onClick: handleBatchDelete,
    },
  ];

  // 获取角色标签配置
  const getRoleTag = (role: string) => {
    switch (role) {
      case 'superadmin':
        return <Tag icon={<CrownOutlined />} color="gold">超级管理员</Tag>;
      case 'admin':
        return <Tag icon={<SafetyOutlined />} color="blue">管理员</Tag>;
      case 'user':
      default:
        return <Tag icon={<TeamOutlined />} color="default">普通用户</Tag>;
    }
  };

  // 统计数据
  const userStats = {
    total: users.length,
    superadmin: users.filter(u => u.role === 'superadmin').length,
    admin: users.filter(u => u.role === 'admin').length,
    user: users.filter(u => u.role === 'user').length,
  };

  // 表格列
  const columns = [
    {
      title: '用户',
      dataIndex: 'username',
      key: 'username',
      render: (_: any, record: User) => (
        <Space>
          <Avatar 
            size="small" 
            icon={<UserOutlined />}
            src={record.avatar}
            style={{ 
              backgroundColor: record.role === 'superadmin' ? '#faad14' : 
                              record.role === 'admin' ? '#1890ff' : '#d9d9d9'
            }}
          />
          <div>
            <div style={{ fontWeight: 500 }}>{record.username}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>{record.email}</Text>
          </div>
        </Space>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => getRoleTag(role),
      filters: [
        { text: '超级管理员', value: 'superadmin' },
        { text: '管理员', value: 'admin' },
        { text: '普通用户', value: 'user' },
      ],
      onFilter: (value: any, record: User) => record.role === value,
    },
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      render: (dept: string) => dept || <Text type="secondary">-</Text>,
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (active: boolean, record: User) => (
        <Space direction="vertical" size={0}>
          <Badge status={active ? 'success' : 'error'} text={active ? '正常' : '禁用'} />
          {record.is_locked && (
            <Tag color="red" icon={<LockOutlined />} style={{ marginTop: 4 }}>已锁定</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => date ? new Date(date).toLocaleDateString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: User) => {
        const isSelf = record.id === currentUser?.id;
        const isSuperadmin = record.role === 'superadmin';
        const canChange = !isSelf && !isSuperadmin;
        const canDelete = !isSelf && !isSuperadmin;
        const canUnlock = !isSelf && record.is_locked;
        
        return (
          <Space>
            <Tooltip title={
              isSelf ? '不能修改自己的角色' : 
              isSuperadmin ? '不能修改超级管理员的角色' : 
              '修改角色'
            }>
              <Button
                type="link"
                icon={<UserSwitchOutlined />}
                disabled={!canChange}
                onClick={() => handleEditRole(record)}
              >
                修改角色
              </Button>
            </Tooltip>
            {canUnlock && (
              <Tooltip title="解锁用户">
                <Button
                  type="link"
                  icon={<UnlockOutlined />}
                  onClick={() => handleUnlockUser(record)}
                  style={{ color: '#52c41a' }}
                >
                  解锁
                </Button>
              </Tooltip>
            )}
            <Popconfirm
              title="删除用户"
              description={`确定要删除用户 ${record.username} 吗？此操作不可撤销。`}
              onConfirm={() => handleDeleteUser(record)}
              okText="确认删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
              disabled={!canDelete}
            >
              <Tooltip title={
                isSelf ? '不能删除自己' : 
                isSuperadmin ? '不能删除超级管理员' : 
                '删除用户'
              }>
                <Button
                  type="link"
                  danger
                  icon={<DeleteOutlined />}
                  disabled={!canDelete}
                >
                  删除
                </Button>
              </Tooltip>
            </Popconfirm>
          </Space>
        );
      },
    },
  ];

  // 表格行选择配置
  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
    getCheckboxProps: (record: User) => ({
      disabled: record.id === currentUser?.id || record.role === 'superadmin',
      name: record.username,
    }),
  };

  if (!currentUser?.can_manage_users) {
    return null;
  }

  return (
    <div className="page-container" style={{ padding: 24 }}>
      <Title level={2}>
        <TeamOutlined style={{ marginRight: 8 }} />
        用户管理
      </Title>
      <Text type="secondary" style={{ marginBottom: 24, display: 'block' }}>
        管理系统用户和权限分配
      </Text>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card className="glass-card">
            <Statistic
              title="总用户数"
              value={userStats.total}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="glass-card">
            <Statistic
              title="超级管理员"
              value={userStats.superadmin}
              prefix={<CrownOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="glass-card">
            <Statistic
              title="管理员"
              value={userStats.admin}
              prefix={<SafetyOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card className="glass-card">
            <Statistic
              title="普通用户"
              value={userStats.user}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* 用户列表 */}
      <Card 
        className="glass-card"
        title={
          <Space>
            <TeamOutlined />
            <span>用户列表</span>
            {selectedRowKeys.length > 0 && (
              <Tag color="blue">已选择 {selectedRowKeys.length} 项</Tag>
            )}
          </Space>
        }
        extra={
          <Space>
            <Input
              placeholder="搜索用户..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              onPressEnter={loadUsers}
              style={{ width: 200 }}
              allowClear
            />
            <Select
              placeholder="筛选角色"
              value={roleFilter || undefined}
              onChange={setRoleFilter}
              style={{ width: 120 }}
              allowClear
            >
              <Option value="superadmin">超级管理员</Option>
              <Option value="admin">管理员</Option>
              <Option value="user">普通用户</Option>
            </Select>
            <Dropdown menu={{ items: batchMenuItems }} disabled={selectedRowKeys.length === 0}>
              <Button>
                批量操作 <DownOutlined />
              </Button>
            </Dropdown>
            <Button icon={<ExportOutlined />} onClick={handleExportUsers}>
              导出
            </Button>
            <Button icon={<ReloadOutlined />} onClick={loadUsers}>
              刷新
            </Button>
          </Space>
        }
      >
        {selectedRowKeys.length > 0 && (
          <Alert
            message={`已选择 ${selectedRowKeys.length} 个用户`}
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            action={
              <Button size="small" type="link" onClick={() => setSelectedRowKeys([])}>
                取消选择
              </Button>
            }
          />
        )}
        <Table
          rowSelection={rowSelection}
          dataSource={users}
          columns={columns}
          rowKey="id"
          loading={loading || batchLoading}
          pagination={{
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: total => `共 ${total} 条记录`,
          }}
        />
      </Card>

      {/* 角色修改弹窗 */}
      <Modal
        title={
          <Space>
            <UserSwitchOutlined />
            <span>修改用户角色</span>
          </Space>
        }
        open={roleModalVisible}
        onOk={handleRoleChange}
        onCancel={() => setRoleModalVisible(false)}
        confirmLoading={roleChanging}
        okText="确认修改"
        cancelText="取消"
      >
        {selectedUser && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Text>用户：</Text>
              <Text strong>{selectedUser.username}</Text>
              <span style={{ marginLeft: 8 }}>{getRoleTag(selectedUser.role)}</span>
            </div>
            <div>
              <Text>新角色：</Text>
              <Select
                value={newRole}
                onChange={setNewRole}
                style={{ width: '100%', marginTop: 8 }}
              >
                {roles
                  .filter(r => r.value !== 'superadmin') // 超管角色不能被分配
                  .map(role => (
                    <Option key={role.value} value={role.value}>
                      <div>
                        <div>{role.label}</div>
                        <Text type="secondary" style={{ fontSize: 12 }}>{role.description}</Text>
                      </div>
                    </Option>
                  ))}
              </Select>
            </div>
            <div style={{ marginTop: 16, padding: '12px', background: 'rgba(0,0,0,0.04)', borderRadius: 8 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                <strong>权限说明：</strong><br />
                • <strong>管理员</strong>：拥有增删改查权限，但不能管理用户角色<br />
                • <strong>普通用户</strong>：只有查看权限，不能进行增删改操作
              </Text>
            </div>
          </div>
        )}
      </Modal>

      {/* 批量修改角色弹窗 */}
      <Modal
        title={
          <Space>
            <UserSwitchOutlined />
            <span>批量修改角色</span>
          </Space>
        }
        open={batchRoleModalVisible}
        onOk={handleBatchRoleChange}
        onCancel={() => setBatchRoleModalVisible(false)}
        confirmLoading={batchLoading}
        okText="确认修改"
        cancelText="取消"
      >
        <div>
          <div style={{ marginBottom: 16 }}>
            <Text>已选择 <Text strong>{selectedRowKeys.length}</Text> 个用户</Text>
          </div>
          <div>
            <Text>新角色：</Text>
            <Select
              value={batchNewRole || undefined}
              onChange={setBatchNewRole}
              placeholder="请选择角色"
              style={{ width: '100%', marginTop: 8 }}
            >
              {roles
                .filter(r => r.value !== 'superadmin')
                .map(role => (
                  <Option key={role.value} value={role.value}>
                    <div>
                      <div>{role.label}</div>
                      <Text type="secondary" style={{ fontSize: 12 }}>{role.description}</Text>
                    </div>
                  </Option>
                ))}
            </Select>
          </div>
          <div style={{ marginTop: 16, padding: '12px', background: 'rgba(0,0,0,0.04)', borderRadius: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              <strong>注意：</strong><br />
              • 当前用户和超级管理员将被自动跳过<br />
              • 此操作不可撤销
            </Text>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default UserManagement;
