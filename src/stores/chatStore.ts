import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import chatService, { ChatMessage } from '../services/chat';

interface ChatState {
  messages: ChatMessage[];
  isOpen: boolean;
  isLoading: boolean;
  includeContext: boolean;
  
  // Actions
  toggleChat: () => void;
  openChat: () => void;
  closeChat: () => void;
  setIncludeContext: (value: boolean) => void;
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      messages: [],
      isOpen: false,
      isLoading: false,
      includeContext: true,
      
      toggleChat: () => set((state) => ({ isOpen: !state.isOpen })),
      
      openChat: () => set({ isOpen: true }),
      
      closeChat: () => set({ isOpen: false }),
      
      setIncludeContext: (value: boolean) => set({ includeContext: value }),
      
      sendMessage: async (content: string) => {
        const userMessage: ChatMessage = {
          role: 'user',
          content,
          timestamp: new Date(),
        };
        
        set((state) => ({
          messages: [...state.messages, userMessage],
          isLoading: true,
        }));
        
        try {
          const { includeContext } = get();
          const response = await chatService.sendMessage(content, includeContext);
          
          const assistantMessage: ChatMessage = {
            role: 'assistant',
            content: response,
            timestamp: new Date(),
          };
          
          set((state) => ({
            messages: [...state.messages, assistantMessage],
            isLoading: false,
          }));
        } catch (error) {
          const errorMessage: ChatMessage = {
            role: 'assistant',
            content: '抱歉，处理您的请求时出现错误。请稍后重试。',
            timestamp: new Date(),
          };
          
          set((state) => ({
            messages: [...state.messages, errorMessage],
            isLoading: false,
          }));
        }
      },
      
      clearMessages: () => set({ messages: [] }),
    }),
    {
      name: 'wms-chat-storage',
      partialize: (state) => ({
        messages: state.messages.slice(-50), // 只保存最近50条消息
        includeContext: state.includeContext,
      }),
    }
  )
);

export default useChatStore;
