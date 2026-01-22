import React, { useState, useEffect } from 'react';
import {
  Card,
  Upload,
  Button,
  Select,
  Radio,
  Table,
  Alert,
  Space,
  Typography,
  Progress,
  Result,
  Divider,
  Tag,
  Tooltip,
  message,
} from 'antd';
import {
  UploadOutlined,
  InboxOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import datasetService, { DatasetType, UploadMode, UploadResult, DatasetTemplate } from '../services/dataset';

const { Title, Text, Paragraph } = Typography;
const { Dragger } = Upload;
const { Option } = Select;

const DATA_TYPE_OPTIONS: { value: DatasetType; label: string; description: string }[] = [
  { value: 'products', label: '产品数据', description: '产品基本信息（SKU、名称、价格等）' },
  { value: 'inventory', label: '库存数据', description: '库存记录（数量、库位、安全库存）' },
  { value: 'customers', label: '客户数据', description: '客户信息（编码、名称、类型等）' },
  { value: 'demand_history', label: '需求历史', description: '历史需求数据（用于预测分析）' },
  { value: 'transactions', label: '交易记录', description: '出入库交易记录' },
  { value: 'market_data', label: '市场数据', description: '市场价格和需求指数' },
];

const UPLOAD_MODE_OPTIONS: { value: UploadMode; label: string; description: string }[] = [
  { value: 'append', label: '追加模式', description: '在现有数据基础上添加新记录' },
  { value: 'update', label: '更新模式', description: '根据唯一标识更新已有记录，不存在则创建' },
  { value: 'replace', label: '替换模式', description: '删除现有数据后重新导入（危险操作）' },
];

const DataUpload: React.FC = () => {
  const [dataType, setDataType] = useState<DatasetType>('products');
  const [uploadMode, setUploadMode] = useState<UploadMode>('append');
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [template, setTemplate] = useState<DatasetTemplate | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);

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
      const result = await datasetService.uploadDataset(
        file,
        dataType,
        uploadMode,
        (percent) => setUploadProgress(percent)
      );
      
      setUploadResult(result);
      
      if (result.error_count === 0) {
        message.success(`成功导入 ${result.success_count} 条数据`);
      } else {
        message.warning(`导入完成：成功 ${result.success_count} 条，失败 ${result.error_count} 条`);
      }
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

  return (
    <div style={{ padding: '24px', maxWidth: 1000, margin: '0 auto' }}>
      <Title level={2}>
        <UploadOutlined /> 数据集上传
      </Title>
      <Paragraph type="secondary">
        上传 CSV 或 Excel 文件来导入数据。系统会自动识别字段并映射到相应的数据模型。
      </Paragraph>

      <Card style={{ marginBottom: 24 }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          {/* 数据类型选择 */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              1. 选择数据类型
            </Text>
            <Select
              value={dataType}
              onChange={(value) => {
                setDataType(value);
                setUploadResult(null);
              }}
              style={{ width: '100%' }}
              size="large"
            >
              {DATA_TYPE_OPTIONS.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  <Space>
                    <span>{opt.label}</span>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      - {opt.description}
                    </Text>
                  </Space>
                </Option>
              ))}
            </Select>
          </div>

          {/* 模板下载 */}
          {template && (
            <Alert
              type="info"
              showIcon
              icon={<InfoCircleOutlined />}
              message={
                <Space>
                  <span>需要数据模板？</span>
                  <Button 
                    type="link" 
                    icon={<DownloadOutlined />}
                    onClick={handleDownloadTemplate}
                    loading={loadingTemplate}
                    style={{ padding: 0 }}
                  >
                    下载 {template.type} 模板
                  </Button>
                </Space>
              }
              description={
                <div style={{ marginTop: 8 }}>
                  <Text type="secondary">必需字段：</Text>
                  <div style={{ marginTop: 4 }}>
                    {template.headers.map((h, i) => (
                      <Tag key={h} style={{ marginBottom: 4 }}>
                        {h} ({template.headers_cn[i]})
                      </Tag>
                    ))}
                  </div>
                </div>
              }
            />
          )}

          {/* 上传模式 */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              2. 选择导入模式
            </Text>
            <Radio.Group
              value={uploadMode}
              onChange={(e) => setUploadMode(e.target.value)}
            >
              {UPLOAD_MODE_OPTIONS.map((opt) => (
                <Radio key={opt.value} value={opt.value}>
                  <Tooltip title={opt.description}>
                    <span>
                      {opt.label}
                      {opt.value === 'replace' && (
                        <Text type="danger" style={{ marginLeft: 4 }}>(危险)</Text>
                      )}
                    </span>
                  </Tooltip>
                </Radio>
              ))}
            </Radio.Group>
          </div>

          <Divider />

          {/* 文件上传 */}
          <div>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              3. 上传文件
            </Text>
            <Dragger {...uploadProps}>
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">点击或拖拽文件到此区域</p>
              <p className="ant-upload-hint">
                支持 .csv, .xlsx, .xls 格式，文件大小不超过 10MB
              </p>
            </Dragger>
          </div>

          {/* 上传进度 */}
          {uploading && (
            <Progress 
              percent={uploadProgress} 
              status="active"
              strokeColor={{ '0%': '#108ee9', '100%': '#87d068' }}
            />
          )}

          {/* 操作按钮 */}
          <Space>
            <Button
              type="primary"
              icon={<UploadOutlined />}
              onClick={handleUpload}
              loading={uploading}
              disabled={fileList.length === 0}
              size="large"
            >
              开始导入
            </Button>
            <Button onClick={handleReset} disabled={uploading}>
              重置
            </Button>
          </Space>
        </Space>
      </Card>

      {/* 上传结果 */}
      {uploadResult && (
        <Card title="导入结果">
          <Result
            status={uploadResult.error_count === 0 ? 'success' : 'warning'}
            icon={uploadResult.error_count === 0 ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
            title={
              uploadResult.error_count === 0
                ? `成功导入 ${uploadResult.success_count} 条数据`
                : `导入完成，成功 ${uploadResult.success_count} 条，失败 ${uploadResult.error_count} 条`
            }
            subTitle={
              <Space direction="vertical">
                <Text>
                  识别到的字段：{uploadResult.headers_found.join(', ')}
                </Text>
                <Text>
                  映射后的字段：{uploadResult.headers_mapped.join(', ')}
                </Text>
              </Space>
            }
          />

          {uploadResult.errors.length > 0 && (
            <>
              <Divider>错误详情</Divider>
              <Alert
                type="error"
                message="以下行导入失败"
                description={
                  <ul style={{ margin: '8px 0', paddingLeft: 20 }}>
                    {uploadResult.errors.map((err, i) => (
                      <li key={i}>
                        <Text type="danger">{err}</Text>
                      </li>
                    ))}
                  </ul>
                }
              />
            </>
          )}
        </Card>
      )}
    </div>
  );
};

export default DataUpload;
