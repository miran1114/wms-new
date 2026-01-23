import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Upload,
  Button,
  Select,
  Alert,
  Space,
  Typography,
  Progress,
  Divider,
  Tag,
  Tooltip,
  message,
  Row,
  Col,
  Statistic,
} from 'antd';
import {
  UploadOutlined,
  InboxOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  InfoCircleOutlined,
  RocketOutlined,
  DatabaseOutlined,
  TeamOutlined,
  ShoppingCartOutlined,
  BarChartOutlined,
  CloudUploadOutlined,
  ThunderboltOutlined,
  SafetyCertificateOutlined,
  SyncOutlined,
  StarOutlined,
} from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import datasetService, { DatasetType, UploadMode, UploadResult, DatasetTemplate } from '../services/dataset';

const { Title, Text } = Typography;
const { Dragger } = Upload;

// CSS Keyframe Animations
const animationStyles = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  
  @keyframes fadeInLeft {
    from {
      opacity: 0;
      transform: translateX(-20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
  
  @keyframes pulseGlow {
    0%, 100% {
      box-shadow: 0 0 5px rgba(102, 126, 234, 0.4), 0 0 10px rgba(102, 126, 234, 0.2);
    }
    50% {
      box-shadow: 0 0 15px rgba(102, 126, 234, 0.6), 0 0 25px rgba(102, 126, 234, 0.4);
    }
  }
  
  @keyframes shimmer {
    0% {
      background-position: -200% 0;
    }
    100% {
      background-position: 200% 0;
    }
  }
  
  @keyframes floatingOrb {
    0%, 100% {
      transform: translateY(0px) scale(1);
      opacity: 0.6;
    }
    50% {
      transform: translateY(-15px) scale(1.1);
      opacity: 0.9;
    }
  }
  
  @keyframes borderRotate {
    0% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
    100% {
      background-position: 0% 50%;
    }
  }
  
  @keyframes iconBounce {
    0%, 100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-5px);
    }
  }
  
  @keyframes successPulse {
    0% {
      transform: scale(1);
      box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4);
    }
    50% {
      transform: scale(1.05);
      box-shadow: 0 0 0 15px rgba(34, 197, 94, 0);
    }
    100% {
      transform: scale(1);
      box-shadow: 0 0 0 0 rgba(34, 197, 94, 0);
    }
  }
  
  @keyframes confetti {
    0% {
      transform: translateY(0) rotate(0deg);
      opacity: 1;
    }
    100% {
      transform: translateY(-100px) rotate(720deg);
      opacity: 0;
    }
  }
  
  @keyframes gradientFlow {
    0% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
    100% {
      background-position: 0% 50%;
    }
  }
  
  @keyframes numberCount {
    from {
      opacity: 0;
      transform: scale(0.5);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
  
  @keyframes dragPulse {
    0%, 100% {
      border-color: rgba(102, 126, 234, 0.3);
    }
    50% {
      border-color: rgba(102, 126, 234, 0.6);
    }
  }
  
  @keyframes spinSlow {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
  
  .upload-card-hover:hover {
    transform: translateY(-4px) !important;
    box-shadow: 0 12px 40px rgba(102, 126, 234, 0.15) !important;
  }
  
  .data-type-card:hover {
    transform: translateY(-2px);
  }
  
  .data-type-card:hover .card-icon {
    animation: iconBounce 0.6s ease-in-out;
  }
  
  .upload-zone:hover {
    border-color: rgba(102, 126, 234, 0.5) !important;
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%) !important;
  }
  
  .shimmer-button {
    background-size: 200% 100%;
    animation: shimmer 2s linear infinite;
  }
  
  .glass-card {
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
`;

const DATA_TYPE_OPTIONS: { value: DatasetType; label: string; description: string; icon: React.ReactNode; color: string }[] = [
  { value: 'unified', label: '一键导入', description: '一个文件包含所有数据，自动分发到各模块', icon: <RocketOutlined />, color: '#667eea' },
  { value: 'products', label: '产品数据', description: '产品基本信息（SKU、名称、价格等）', icon: <ShoppingCartOutlined />, color: '#38bdf8' },
  { value: 'inventory', label: '库存数据', description: '库存记录（数量、库位、安全库存）', icon: <DatabaseOutlined />, color: '#22c55e' },
  { value: 'customers', label: '客户数据', description: '客户信息（编码、名称、类型等）', icon: <TeamOutlined />, color: '#f59e0b' },
  { value: 'demand_history', label: '需求历史', description: '历史需求数据（用于预测分析）', icon: <BarChartOutlined />, color: '#8b5cf6' },
  { value: 'transactions', label: '交易记录', description: '出入库交易记录', icon: <SyncOutlined />, color: '#ec4899' },
  { value: 'market_data', label: '市场数据', description: '市场价格和需求指数', icon: <ThunderboltOutlined />, color: '#14b8a6' },
];

const UPLOAD_MODE_OPTIONS: { value: UploadMode; label: string; description: string; icon: React.ReactNode }[] = [
  { value: 'append', label: '追加', description: '在现有数据基础上添加新记录', icon: <CloudUploadOutlined /> },
  { value: 'update', label: '更新', description: '根据唯一标识更新已有记录，不存在则创建', icon: <SyncOutlined /> },
  { value: 'replace', label: '替换', description: '删除现有数据后重新导入（危险操作）', icon: <SafetyCertificateOutlined /> },
];

// Floating Particles Component
const FloatingParticles: React.FC = () => {
  const particles = useMemo(() => 
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 4 + 2,
      delay: Math.random() * 5,
      duration: Math.random() * 3 + 4,
      color: ['#667eea', '#764ba2', '#38bdf8', '#22c55e', '#f59e0b'][Math.floor(Math.random() * 5)]
    })), []
  );

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {particles.map(p => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            background: p.color,
            opacity: 0.4,
            animation: `floatingOrb ${p.duration}s ease-in-out infinite`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
};

// Confetti Effect Component
const ConfettiEffect: React.FC<{ show: boolean }> = ({ show }) => {
  if (!show) return null;
  
  const confettiPieces = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    color: ['#667eea', '#764ba2', '#38bdf8', '#22c55e', '#f59e0b', '#ec4899'][Math.floor(Math.random() * 6)],
    size: Math.random() * 8 + 4
  }));

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {confettiPieces.map(c => (
        <div
          key={c.id}
          style={{
            position: 'absolute',
            left: `${c.left}%`,
            bottom: 0,
            width: c.size,
            height: c.size,
            background: c.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            animation: `confetti 1.5s ease-out forwards`,
            animationDelay: `${c.delay}s`,
          }}
        />
      ))}
    </div>
  );
};

const DataUpload: React.FC = () => {
  const [dataType, setDataType] = useState<DatasetType>('unified');
  const [uploadMode, setUploadMode] = useState<UploadMode>('update');
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [template, setTemplate] = useState<DatasetTemplate | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // Inject animation styles
  useEffect(() => {
    const styleId = 'data-upload-animations';
    if (!document.getElementById(styleId)) {
      const styleSheet = document.createElement('style');
      styleSheet.id = styleId;
      styleSheet.textContent = animationStyles;
      document.head.appendChild(styleSheet);
    }
    return () => {
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.remove();
      }
    };
  }, []);

  // 加载模板
  useEffect(() => {
    const loadTemplate = async () => {
      setLoadingTemplate(true);
      try {
        const data = await datasetService.getTemplate(dataType);
        setTemplate(data);
      } catch (error) {
        console.error('Failed to load template:', error);
      } finally {
        setLoadingTemplate(false);
      }
    };
    loadTemplate();
  }, [dataType]);

  // 下载模板
  const handleDownloadTemplate = () => {
    if (template) {
      datasetService.downloadTemplate(template);
      message.success('模板下载成功');
    }
  };

  // 上传配置
  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    accept: '.csv,.xlsx,.xls',
    fileList,
    beforeUpload: (file) => {
      const isValidType = 
        file.type === 'text/csv' || 
        file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.type === 'application/vnd.ms-excel' ||
        file.name.endsWith('.csv') ||
        file.name.endsWith('.xlsx') ||
        file.name.endsWith('.xls');
      
      if (!isValidType) {
        message.error('只支持 CSV 和 Excel 文件格式');
        return Upload.LIST_IGNORE;
      }
      
      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('文件大小不能超过 10MB');
        return Upload.LIST_IGNORE;
      }
      
      setFileList([file]);
      setUploadResult(null);
      return false;
    },
    onRemove: () => {
      setFileList([]);
      setUploadResult(null);
    },
  };

  // 执行上传
  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('请先选择要上传的文件');
      return;
    }

    if (uploadMode === 'replace') {
      const confirmed = window.confirm(
        '⚠️ 警告：替换模式将删除所有现有数据！\n\n确定要继续吗？'
      );
      if (!confirmed) return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadResult(null);

    try {
      const file = fileList[0] as unknown as File;
      let result: UploadResult;
      
      if (dataType === 'unified') {
        result = await datasetService.uploadUnifiedDataset(
          file,
          uploadMode,
          (percent) => setUploadProgress(percent)
        );
        
        const totalCreated = (result.products || 0) + (result.inventory || 0) + 
                            (result.customers || 0) + (result.transactions || 0);
        if (result.errors.length === 0) {
          message.success(`一键导入成功！产品${result.products}个，库存${result.inventory}条，客户${result.customers}个，交易${result.transactions}条`);
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 2000);
        } else {
          message.warning(`导入完成，共创建${totalCreated}条记录，有${result.errors.length}个错误`);
        }
      } else {
        result = await datasetService.uploadDataset(
          file,
          dataType,
          uploadMode,
          (percent) => setUploadProgress(percent)
        );
        
        if (result.error_count === 0) {
          message.success(`成功导入 ${result.success_count} 条数据`);
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 2000);
        } else {
          message.warning(`导入完成：成功 ${result.success_count} 条，失败 ${result.error_count} 条`);
        }
      }
      
      setUploadResult(result);
    } catch (error: any) {
      message.error(error.message || '上传失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  // 重置
  const handleReset = () => {
    setFileList([]);
    setUploadResult(null);
    setUploadProgress(0);
  };

  const selectedOption = DATA_TYPE_OPTIONS.find(opt => opt.value === dataType);

  return (
    <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
      {/* 页面标题 - Enhanced with particles and glow */}
      <div style={{ 
        marginBottom: 32,
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.1) 100%)',
        borderRadius: 20,
        padding: '36px 32px',
        border: '1px solid rgba(102, 126, 234, 0.25)',
        position: 'relative',
        overflow: 'hidden',
        animation: 'fadeInUp 0.6s ease-out',
        boxShadow: '0 8px 32px rgba(102, 126, 234, 0.12)',
      }}>
        {/* Floating particles background */}
        <FloatingParticles />
        
        {/* Ambient glow orbs */}
        <div style={{
          position: 'absolute',
          top: -50,
          right: -50,
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(102, 126, 234, 0.3) 0%, transparent 70%)',
          filter: 'blur(40px)',
          animation: 'floatingOrb 6s ease-in-out infinite',
        }} />
        <div style={{
          position: 'absolute',
          bottom: -30,
          left: '30%',
          width: 150,
          height: 150,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(118, 75, 162, 0.25) 0%, transparent 70%)',
          filter: 'blur(30px)',
          animation: 'floatingOrb 8s ease-in-out infinite',
          animationDelay: '2s',
        }} />
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, position: 'relative', zIndex: 1 }}>
          <div style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            color: 'white',
            boxShadow: '0 12px 32px rgba(102, 126, 234, 0.4)',
            animation: 'pulseGlow 3s ease-in-out infinite',
          }}>
            <CloudUploadOutlined />
          </div>
          <div>
            <Title level={2} style={{ 
              margin: 0, 
              marginBottom: 6,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #667eea 100%)',
              backgroundSize: '200% auto',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              animation: 'gradientFlow 4s linear infinite',
            }}>
              数据集上传
            </Title>
            <Text style={{ fontSize: 15, color: 'rgba(0,0,0,0.55)' }}>
              上传 CSV 或 Excel 文件，系统将自动识别字段并智能映射到相应的数据模型
            </Text>
          </div>
        </div>
      </div>

      <Row gutter={24}>
        {/* 左侧配置区 */}
        <Col xs={24} lg={14}>
          <Card 
            className="upload-card-hover glass-card"
            style={{ 
              marginBottom: 24,
              borderRadius: 20,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              background: 'rgba(255, 255, 255, 0.95)',
              animation: 'fadeInUp 0.6s ease-out',
              animationDelay: '0.1s',
              animationFillMode: 'both',
              transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
            styles={{ body: { padding: 0 } }}
          >
            {/* 步骤1: 数据类型选择 */}
            <div style={{ padding: '28px 28px 20px' }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 14, 
                marginBottom: 20 
              }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 15,
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.35)',
                  animation: 'pulseGlow 3s ease-in-out infinite',
                }}>1</div>
                <Text strong style={{ fontSize: 17 }}>选择数据类型</Text>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 14 }}>
                {DATA_TYPE_OPTIONS.map((opt, index) => (
                  <div
                    key={opt.value}
                    className="data-type-card"
                    onClick={() => {
                      setDataType(opt.value);
                      setUploadResult(null);
                    }}
                    style={{
                      padding: '18px 14px',
                      borderRadius: 14,
                      border: dataType === opt.value 
                        ? `2px solid ${opt.color}` 
                        : '2px solid rgba(0, 0, 0, 0.06)',
                      background: dataType === opt.value 
                        ? `linear-gradient(135deg, ${opt.color}18 0%, ${opt.color}08 100%)`
                        : 'linear-gradient(135deg, rgba(0, 0, 0, 0.02) 0%, rgba(0, 0, 0, 0.01) 100%)',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      textAlign: 'center',
                      animation: `fadeInUp 0.5s ease-out`,
                      animationDelay: `${0.05 * index}s`,
                      animationFillMode: 'both',
                      position: 'relative',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Shimmer effect on selected */}
                    {dataType === opt.value && (
                      <div style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: `linear-gradient(90deg, transparent, ${opt.color}15, transparent)`,
                        backgroundSize: '200% 100%',
                        animation: 'shimmer 2s linear infinite',
                        pointerEvents: 'none',
                      }} />
                    )}
                    <div 
                      className="card-icon"
                      style={{ 
                        fontSize: 26, 
                        color: opt.color,
                        marginBottom: 10,
                        filter: dataType === opt.value ? `drop-shadow(0 0 12px ${opt.color}50)` : 'none',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {opt.icon}
                    </div>
                    <div style={{ 
                      fontWeight: dataType === opt.value ? 600 : 500,
                      fontSize: 13,
                      color: dataType === opt.value ? opt.color : 'rgba(0,0,0,0.75)',
                      transition: 'all 0.3s ease',
                    }}>
                      {opt.label}
                    </div>
                    {opt.value === 'unified' && (
                      <Tag 
                        color="blue" 
                        style={{ 
                          marginTop: 6, 
                          fontSize: 10,
                          animation: 'pulseGlow 2s ease-in-out infinite',
                        }}
                      >
                        <StarOutlined /> 推荐
                      </Tag>
                    )}
                  </div>
                ))}
              </div>

              {selectedOption && (
                <div style={{ 
                  marginTop: 16, 
                  padding: '14px 18px',
                  background: `linear-gradient(135deg, ${selectedOption.color}12 0%, ${selectedOption.color}06 100%)`,
                  borderRadius: 12,
                  borderLeft: `4px solid ${selectedOption.color}`,
                  animation: 'fadeInLeft 0.4s ease-out',
                }}>
                  <Text style={{ fontSize: 13, color: 'rgba(0,0,0,0.65)' }}>
                    <span style={{ marginRight: 8, color: selectedOption.color }}>{selectedOption.icon}</span>
                    {selectedOption.description}
                  </Text>
                </div>
              )}
            </div>

            <Divider style={{ margin: 0 }} />

            {/* 步骤2: 导入模式 */}
            <div style={{ padding: '20px 28px' }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 14, 
                marginBottom: 20 
              }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 15,
                  fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.35)',
                  animation: 'pulseGlow 3s ease-in-out infinite',
                  animationDelay: '0.5s',
                }}>2</div>
                <Text strong style={{ fontSize: 17 }}>选择导入模式</Text>
              </div>
              
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                {UPLOAD_MODE_OPTIONS.map((opt, index) => (
                  <div
                    key={opt.value}
                    onClick={() => setUploadMode(opt.value)}
                    style={{
                      flex: 1,
                      minWidth: 130,
                      padding: '18px',
                      borderRadius: 14,
                      border: uploadMode === opt.value 
                        ? `2px solid ${opt.value === 'replace' ? '#ef4444' : '#667eea'}` 
                        : '2px solid rgba(0, 0, 0, 0.06)',
                      background: uploadMode === opt.value 
                        ? opt.value === 'replace'
                          ? 'linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(239, 68, 68, 0.05) 100%)'
                          : 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.05) 100%)'
                        : 'linear-gradient(135deg, rgba(0, 0, 0, 0.02) 0%, rgba(0, 0, 0, 0.01) 100%)',
                      cursor: 'pointer',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      textAlign: 'center',
                      position: 'relative',
                      animation: `fadeInUp 0.5s ease-out`,
                      animationDelay: `${0.2 + 0.05 * index}s`,
                      animationFillMode: 'both',
                    }}
                  >
                    {/* Warning pulse for replace mode */}
                    {opt.value === 'replace' && uploadMode === 'replace' && (
                      <div style={{
                        position: 'absolute',
                        inset: -2,
                        borderRadius: 16,
                        border: '2px solid #ef4444',
                        animation: 'pulseGlow 1.5s ease-in-out infinite',
                        pointerEvents: 'none',
                      }} />
                    )}
                    <div style={{ 
                      fontSize: 22, 
                      marginBottom: 10, 
                      color: opt.value === 'replace' ? '#ef4444' : '#667eea',
                      transition: 'all 0.3s ease',
                    }}>
                      {opt.icon}
                    </div>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>
                      {opt.label}
                      {opt.value === 'replace' && (
                        <Tag 
                          color="error" 
                          style={{ marginLeft: 6, fontSize: 10 }}
                        >
                          危险
                        </Tag>
                      )}
                    </div>
                    <Text style={{ fontSize: 11, color: 'rgba(0,0,0,0.5)' }}>{opt.description}</Text>
                  </div>
                ))}
              </div>
            </div>

            <Divider style={{ margin: 0 }} />

            {/* 步骤3: 文件上传 */}
            <div style={{ padding: '20px 28px 28px' }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                marginBottom: 20 
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 15,
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.35)',
                    animation: 'pulseGlow 3s ease-in-out infinite',
                    animationDelay: '1s',
                  }}>3</div>
                  <Text strong style={{ fontSize: 17 }}>上传文件</Text>
                </div>
                {template && (
                  <Button 
                    type="link" 
                    icon={<DownloadOutlined />}
                    onClick={handleDownloadTemplate}
                    loading={loadingTemplate}
                    style={{ 
                      color: '#667eea',
                      fontWeight: 500,
                    }}
                  >
                    下载模板
                  </Button>
                )}
              </div>
              
              <div 
                onDragEnter={() => setIsDragging(true)}
                onDragLeave={() => setIsDragging(false)}
                onDrop={() => setIsDragging(false)}
              >
                <Dragger 
                  {...uploadProps}
                  className="upload-zone"
                  style={{
                    borderRadius: 16,
                    border: isDragging 
                      ? '2px dashed #667eea' 
                      : '2px dashed rgba(102, 126, 234, 0.35)',
                    background: isDragging
                      ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.12) 0%, rgba(118, 75, 162, 0.12) 100%)'
                      : 'linear-gradient(135deg, rgba(102, 126, 234, 0.04) 0%, rgba(118, 75, 162, 0.04) 100%)',
                    padding: '24px 0',
                    transition: 'all 0.3s ease',
                    animation: isDragging ? 'dragPulse 1s ease-in-out infinite' : 'none',
                  }}
                >
                  <p className="ant-upload-drag-icon" style={{ marginBottom: 18 }}>
                    <div style={{
                      width: 80,
                      height: 80,
                      borderRadius: '50%',
                      background: isDragging
                        ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.25) 0%, rgba(118, 75, 162, 0.25) 100%)'
                        : 'linear-gradient(135deg, rgba(102, 126, 234, 0.15) 0%, rgba(118, 75, 162, 0.15) 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto',
                      transition: 'all 0.3s ease',
                      transform: isDragging ? 'scale(1.1)' : 'scale(1)',
                      boxShadow: isDragging ? '0 8px 24px rgba(102, 126, 234, 0.3)' : 'none',
                    }}>
                      <InboxOutlined style={{ 
                        fontSize: 36, 
                        color: '#667eea',
                        animation: isDragging ? 'iconBounce 0.6s ease-in-out infinite' : 'none',
                      }} />
                    </div>
                  </p>
                  <p className="ant-upload-text" style={{ 
                    fontSize: 17, 
                    fontWeight: 600, 
                    marginBottom: 10,
                    color: isDragging ? '#667eea' : 'rgba(0,0,0,0.85)',
                  }}>
                    {isDragging ? '松开鼠标上传文件' : '点击或拖拽文件到此区域'}
                  </p>
                  <p className="ant-upload-hint" style={{ color: 'rgba(0,0,0,0.45)', fontSize: 14 }}>
                    支持 CSV, Excel (.xlsx, .xls) 格式，最大 10MB
                  </p>
                </Dragger>
              </div>

              {/* 上传进度 - Enhanced */}
              {uploading && (
                <div style={{ marginTop: 20 }}>
                  <Progress 
                    percent={uploadProgress} 
                    status="active"
                    strokeColor={{ 
                      '0%': '#667eea', 
                      '50%': '#764ba2',
                      '100%': '#667eea' 
                    }}
                    trailColor="rgba(102, 126, 234, 0.12)"
                    strokeWidth={10}
                    style={{ 
                      filter: 'drop-shadow(0 2px 8px rgba(102, 126, 234, 0.3))',
                    }}
                  />
                  <div style={{ textAlign: 'center', marginTop: 8 }}>
                    <Text style={{ color: '#667eea', fontWeight: 500 }}>
                      <SyncOutlined spin style={{ marginRight: 8 }} />
                      正在上传并处理数据...
                    </Text>
                  </div>
                </div>
              )}

              {/* 操作按钮 - Enhanced */}
              <div style={{ marginTop: 24, display: 'flex', gap: 14 }}>
                <Button
                  type="primary"
                  icon={dataType === 'unified' ? <RocketOutlined /> : <UploadOutlined />}
                  onClick={handleUpload}
                  loading={uploading}
                  disabled={fileList.length === 0}
                  size="large"
                  className={fileList.length > 0 && !uploading ? 'shimmer-button' : ''}
                  style={{
                    flex: 1,
                    height: 52,
                    borderRadius: 12,
                    background: fileList.length === 0 
                      ? undefined 
                      : 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #667eea 100%)',
                    backgroundSize: '200% 100%',
                    border: 'none',
                    boxShadow: fileList.length === 0 
                      ? undefined 
                      : '0 8px 24px rgba(102, 126, 234, 0.45)',
                    fontWeight: 700,
                    fontSize: 16,
                    transition: 'all 0.3s ease',
                  }}
                >
                  {dataType === 'unified' ? '🚀 一键导入' : '开始导入'}
                </Button>
                <Button 
                  onClick={handleReset} 
                  disabled={uploading}
                  size="large"
                  style={{ 
                    height: 52, 
                    borderRadius: 12,
                    fontWeight: 500,
                    minWidth: 100,
                  }}
                >
                  重置
                </Button>
              </div>
            </div>
          </Card>
        </Col>

        {/* 右侧信息区 */}
        <Col xs={24} lg={10}>
          {/* 模板信息 */}
          {template && !uploadResult && (
            <Card 
              className="glass-card"
              title={
                <Space>
                  <FileExcelOutlined style={{ color: '#22c55e' }} />
                  <span>数据格式说明</span>
                </Space>
              }
              style={{ 
                marginBottom: 24,
                borderRadius: 20,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                background: 'rgba(255, 255, 255, 0.95)',
                animation: 'fadeInUp 0.6s ease-out',
                animationDelay: '0.2s',
                animationFillMode: 'both',
              }}
            >
              <Text style={{ display: 'block', marginBottom: 14, color: 'rgba(0,0,0,0.55)' }}>
                请确保您的文件包含以下字段：
              </Text>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {template.headers.map((h, i) => (
                  <Tooltip key={h} title={template.headers_cn[i]}>
                    <Tag 
                      color="blue"
                      style={{ 
                        padding: '6px 14px', 
                        borderRadius: 8,
                        fontSize: 12,
                        animation: `fadeInUp 0.4s ease-out`,
                        animationDelay: `${0.05 * i}s`,
                        animationFillMode: 'both',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {template.headers_cn[i]}
                    </Tag>
                  </Tooltip>
                ))}
              </div>
              
              <Divider style={{ margin: '18px 0' }} />
              
              <Text style={{ fontSize: 13, color: 'rgba(0,0,0,0.5)' }}>
                💡 提示：字段名支持中英文，系统会自动识别映射
              </Text>
            </Card>
          )}

          {/* 上传结果 - Enhanced with confetti */}
          {uploadResult && (
            <Card 
              className="glass-card"
              style={{ 
                borderRadius: 20,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                animation: 'fadeInUp 0.6s ease-out',
                position: 'relative',
              }}
              styles={{ body: { padding: 0 } }}
            >
              {/* Confetti effect */}
              <ConfettiEffect show={showConfetti && uploadResult.errors.length === 0} />
              
              {/* 结果头部 */}
              <div style={{
                padding: '36px 24px',
                background: uploadResult.errors.length === 0 
                  ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.15) 0%, rgba(16, 185, 129, 0.1) 100%)'
                  : 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(251, 146, 60, 0.1) 100%)',
                textAlign: 'center',
                position: 'relative',
              }}>
                <div style={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  background: uploadResult.errors.length === 0 
                    ? 'linear-gradient(135deg, #22c55e 0%, #10b981 100%)'
                    : 'linear-gradient(135deg, #f59e0b 0%, #fb923c 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px',
                  boxShadow: uploadResult.errors.length === 0 
                    ? '0 12px 32px rgba(34, 197, 94, 0.4)'
                    : '0 12px 32px rgba(245, 158, 11, 0.4)',
                  animation: uploadResult.errors.length === 0 
                    ? 'successPulse 2s ease-in-out infinite'
                    : 'none',
                }}>
                  {uploadResult.errors.length === 0 
                    ? <CheckCircleOutlined style={{ fontSize: 40, color: 'white' }} />
                    : <CloseCircleOutlined style={{ fontSize: 40, color: 'white' }} />
                  }
                </div>
                <Title level={3} style={{ margin: 0, marginBottom: 10 }}>
                  {uploadResult.errors.length === 0 ? '🎉 导入成功！' : '⚠️ 导入完成'}
                </Title>
                {dataType === 'unified' && (
                  <Text style={{ color: 'rgba(0,0,0,0.55)', fontSize: 15 }}>
                    共处理 <span style={{ fontWeight: 600, color: '#667eea' }}>{uploadResult.total_rows}</span> 行数据
                  </Text>
                )}
              </div>

              {/* 统计数据 - Enhanced with animations */}
              <div style={{ padding: '28px' }}>
                {dataType === 'unified' ? (
                  <Row gutter={[16, 16]}>
                    <Col span={12}>
                      <div style={{
                        padding: 18,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.12) 0%, rgba(56, 189, 248, 0.05) 100%)',
                        textAlign: 'center',
                        animation: 'fadeInUp 0.5s ease-out',
                        animationDelay: '0.1s',
                        animationFillMode: 'both',
                        transition: 'all 0.3s ease',
                      }}>
                        <ShoppingCartOutlined style={{ fontSize: 28, color: '#38bdf8', marginBottom: 10 }} />
                        <Statistic 
                          title="产品" 
                          value={uploadResult.products || 0} 
                          suffix="个"
                          valueStyle={{ 
                            color: '#38bdf8', 
                            fontSize: 26,
                            fontWeight: 700,
                            animation: 'numberCount 0.6s ease-out',
                          }}
                        />
                      </div>
                    </Col>
                    <Col span={12}>
                      <div style={{
                        padding: 18,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.12) 0%, rgba(34, 197, 94, 0.05) 100%)',
                        textAlign: 'center',
                        animation: 'fadeInUp 0.5s ease-out',
                        animationDelay: '0.2s',
                        animationFillMode: 'both',
                      }}>
                        <DatabaseOutlined style={{ fontSize: 28, color: '#22c55e', marginBottom: 10 }} />
                        <Statistic 
                          title="库存" 
                          value={uploadResult.inventory || 0} 
                          suffix="条"
                          valueStyle={{ 
                            color: '#22c55e', 
                            fontSize: 26,
                            fontWeight: 700,
                          }}
                        />
                      </div>
                    </Col>
                    <Col span={12}>
                      <div style={{
                        padding: 18,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(245, 158, 11, 0.05) 100%)',
                        textAlign: 'center',
                        animation: 'fadeInUp 0.5s ease-out',
                        animationDelay: '0.3s',
                        animationFillMode: 'both',
                      }}>
                        <TeamOutlined style={{ fontSize: 28, color: '#f59e0b', marginBottom: 10 }} />
                        <Statistic 
                          title="客户" 
                          value={uploadResult.customers || 0} 
                          suffix="个"
                          valueStyle={{ 
                            color: '#f59e0b', 
                            fontSize: 26,
                            fontWeight: 700,
                          }}
                        />
                      </div>
                    </Col>
                    <Col span={12}>
                      <div style={{
                        padding: 18,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.12) 0%, rgba(139, 92, 246, 0.05) 100%)',
                        textAlign: 'center',
                        animation: 'fadeInUp 0.5s ease-out',
                        animationDelay: '0.4s',
                        animationFillMode: 'both',
                      }}>
                        <BarChartOutlined style={{ fontSize: 28, color: '#8b5cf6', marginBottom: 10 }} />
                        <Statistic 
                          title="交易" 
                          value={uploadResult.transactions || 0} 
                          suffix="条"
                          valueStyle={{ 
                            color: '#8b5cf6', 
                            fontSize: 26,
                            fontWeight: 700,
                          }}
                        />
                      </div>
                    </Col>
                  </Row>
                ) : (
                  <div style={{ textAlign: 'center' }}>
                    <Statistic 
                      title="成功导入" 
                      value={uploadResult.success_count || 0} 
                      suffix="条"
                      valueStyle={{ 
                        color: '#22c55e', 
                        fontSize: 36,
                        fontWeight: 700,
                      }}
                    />
                    {uploadResult.error_count && uploadResult.error_count > 0 && (
                      <Statistic 
                        title="失败" 
                        value={uploadResult.error_count} 
                        suffix="条"
                        valueStyle={{ color: '#ef4444', fontSize: 22, marginTop: 12 }}
                      />
                    )}
                  </div>
                )}

                {/* 错误详情 */}
                {uploadResult.errors.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <Alert
                      type="error"
                      message="部分数据导入失败"
                      description={
                        <ul style={{ margin: '10px 0', paddingLeft: 20, maxHeight: 200, overflow: 'auto' }}>
                          {uploadResult.errors.map((err, i) => (
                            <li key={i} style={{ marginBottom: 6 }}>
                              <Text type="danger" style={{ fontSize: 12 }}>{err}</Text>
                            </li>
                          ))}
                        </ul>
                      }
                      style={{ borderRadius: 12 }}
                    />
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* 帮助信息 - Enhanced */}
          {!uploadResult && (
            <Card 
              className="glass-card"
              style={{ 
                borderRadius: 20,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.05) 100%)',
                border: '1px solid rgba(102, 126, 234, 0.15)',
                animation: 'fadeInUp 0.6s ease-out',
                animationDelay: '0.3s',
                animationFillMode: 'both',
              }}
            >
              <Title level={5} style={{ marginBottom: 20, display: 'flex', alignItems: 'center' }}>
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <InfoCircleOutlined style={{ color: 'white', fontSize: 16 }} />
                </div>
                使用提示
              </Title>
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                {[
                  { num: 1, text: '推荐使用「一键导入」模式，一个文件即可完成所有数据导入' },
                  { num: 2, text: '首次导入建议使用「更新模式」，可自动创建或更新记录' },
                  { num: 3, text: '下载模板可查看标准格式，确保数据正确导入' },
                ].map((item, index) => (
                  <div 
                    key={item.num}
                    style={{ 
                      display: 'flex', 
                      gap: 14, 
                      alignItems: 'flex-start',
                      animation: `fadeInLeft 0.5s ease-out`,
                      animationDelay: `${0.4 + 0.1 * index}s`,
                      animationFillMode: 'both',
                    }}
                  >
                    <div style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 13,
                      fontWeight: 600,
                      flexShrink: 0,
                      boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
                    }}>{item.num}</div>
                    <Text style={{ fontSize: 14, color: 'rgba(0,0,0,0.6)', lineHeight: 1.6 }}>
                      {item.text}
                    </Text>
                  </div>
                ))}
              </Space>
            </Card>
          )}
        </Col>
      </Row>
    </div>
  );
};

export default DataUpload;
