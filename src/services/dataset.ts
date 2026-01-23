import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Create axios instance with auth
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000, // 文件上传可能需要更长时间
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type DatasetType = 
  | 'products' 
  | 'inventory' 
  | 'customers' 
  | 'demand_history' 
  | 'transactions' 
  | 'market_data'
  | 'unified';

export type UploadMode = 'append' | 'replace' | 'update';

export interface UploadResult {
  success_count?: number;
  error_count?: number;
  errors: string[];
  headers_found?: string[];
  headers_mapped?: string[];
  // 统一数据集返回的字段
  products?: number;
  inventory?: number;
  customers?: number;
  transactions?: number;
  demand_history?: number;
  total_rows?: number;
}

export interface DatasetTemplate {
  type: string;
  headers: string[];
  headers_cn: string[];
  example: string[];
  supported_types: string[];
}

export interface UploadResponse {
  code: number;
  message: string;
  data: UploadResult;
}

export interface TemplateResponse {
  code: number;
  data: DatasetTemplate;
}

export const datasetService = {
  /**
   * 上传数据集
   */
  uploadDataset: async (
    file: File,
    dataType: DatasetType,
    mode: UploadMode = 'append',
    onProgress?: (percent: number) => void
  ): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('data_type', dataType);
    formData.append('mode', mode);

    const response = await api.post<UploadResponse>('/api/dataset/upload/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });

    if (response.data.code !== 0) {
      throw new Error(response.data.message || '上传失败');
    }

    return response.data.data;
  },

  /**
   * 获取数据集模板
   */
  getTemplate: async (dataType: DatasetType): Promise<DatasetTemplate> => {
    const response = await api.get<TemplateResponse>('/api/dataset/template/', {
      params: { type: dataType },
    });

    if (response.data.code !== 0) {
      throw new Error('获取模板失败');
    }

    return response.data.data;
  },

  /**
   * 下载模板CSV
   */
  downloadTemplate: (template: DatasetTemplate): void => {
    const csvContent = [
      template.headers.join(','),
      template.example.join(','),
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${template.type}_template.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  /**
   * 上传统一数据集 - 一个文件包含所有数据
   */
  uploadUnifiedDataset: async (
    file: File,
    mode: UploadMode = 'update',
    onProgress?: (percent: number) => void
  ): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mode', mode);

    const response = await api.post<UploadResponse>('/api/dataset/upload-unified/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });

    if (response.data.code !== 0) {
      throw new Error(response.data.message || '上传失败');
    }

    return response.data.data;
  },
};

export default datasetService;
