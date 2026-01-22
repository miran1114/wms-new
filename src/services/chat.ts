import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Create axios instance with auth
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatResponse {
  code: number;
  data: {
    message: string;
    context_included: boolean;
  };
}

export const chatService = {
  /**
   * 发送聊天消息
   */
  sendMessage: async (message: string, includeContext: boolean = true): Promise<string> => {
    const response = await api.post<ChatResponse>('/api/ai/chat/', {
      message,
      include_context: includeContext,
    });
    
    if (response.data.code !== 0) {
      throw new Error('聊天请求失败');
    }
    
    return response.data.data.message;
  },
};

export default chatService;
