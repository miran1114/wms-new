import React, { useState, useRef, useEffect } from 'react';
import { 
  FloatButton, 
  Drawer, 
  Input, 
  Button, 
  Space, 
  Typography, 
  Switch, 
  Tooltip,
  Spin,
  Empty
} from 'antd';
import { 
  MessageOutlined, 
  SendOutlined, 
  DeleteOutlined, 
  SettingOutlined,
  RobotOutlined,
  UserOutlined,
  CloseOutlined
} from '@ant-design/icons';
import { useChatStore } from '../../stores/chatStore';
import './ChatWidget.css';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

const ChatWidget: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const {
    messages,
    isOpen,
    isLoading,
    includeContext,
    toggleChat,
    closeChat,
    setIncludeContext,
    sendMessage,
    clearMessages,
  } = useChatStore();

  // 自动滚动到底部
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async () => {
    const content = inputValue.trim();
    if (!content || isLoading) return;
    
    setInputValue('');
    await sendMessage(content);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  };

  const quickQuestions = [
    '当前库存概况如何？',
    '有哪些商品库存不足？',
    '最近的销售趋势是什么？',
    '如何优化库存管理？',
  ];

  return (
    <>
      {/* 浮动按钮 */}
      <FloatButton
        icon={<MessageOutlined />}
        type="primary"
        style={{ right: 24, bottom: 24, width: 56, height: 56 }}
        onClick={toggleChat}
        badge={{ count: messages.length > 0 && !isOpen ? messages.length : 0, overflowCount: 99 }}
        tooltip="AI助手"
      />

      {/* 聊天抽屉 */}
      <Drawer
        title={
          <Space>
            <RobotOutlined style={{ color: '#1890ff' }} />
            <span>WMS智能助手</span>
          </Space>
        }
        placement="right"
        width={400}
        onClose={closeChat}
        open={isOpen}
        extra={
          <Space>
            <Tooltip title="设置">
              <Button 
                type="text" 
                icon={<SettingOutlined />} 
                onClick={() => setShowSettings(!showSettings)}
              />
            </Tooltip>
            <Tooltip title="清空聊天">
              <Button 
                type="text" 
                icon={<DeleteOutlined />} 
                onClick={clearMessages}
                danger
              />
            </Tooltip>
          </Space>
        }
        className="chat-drawer"
      >
        <div className="chat-container">
          {/* 设置面板 */}
          {showSettings && (
            <div className="chat-settings">
              <Space>
                <Text>包含系统上下文:</Text>
                <Switch 
                  checked={includeContext} 
                  onChange={setIncludeContext}
                  checkedChildren="开"
                  unCheckedChildren="关"
                />
                <Tooltip title="开启后，AI将了解当前库存、客户等数据">
                  <Text type="secondary" style={{ fontSize: 12 }}>(?)</Text>
                </Tooltip>
              </Space>
            </div>
          )}

          {/* 消息列表 */}
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div className="chat-welcome">
                <RobotOutlined style={{ fontSize: 48, color: '#1890ff', marginBottom: 16 }} />
                <Paragraph>
                  您好！我是WMS智能助手，可以帮您：
                </Paragraph>
                <ul style={{ textAlign: 'left', paddingLeft: 20 }}>
                  <li>分析库存状况</li>
                  <li>解答仓储管理问题</li>
                  <li>提供数据洞察</li>
                  <li>优化建议</li>
                </ul>
                <Paragraph type="secondary" style={{ marginTop: 16 }}>
                  试试问我：
                </Paragraph>
                <div className="quick-questions">
                  {quickQuestions.map((q, i) => (
                    <Button 
                      key={i}
                      size="small"
                      onClick={() => {
                        setInputValue(q);
                      }}
                      style={{ margin: 4 }}
                    >
                      {q}
                    </Button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg, index) => (
                  <div 
                    key={index} 
                    className={`chat-message ${msg.role === 'user' ? 'user' : 'assistant'}`}
                  >
                    <div className="message-avatar">
                      {msg.role === 'user' ? (
                        <UserOutlined />
                      ) : (
                        <RobotOutlined />
                      )}
                    </div>
                    <div className="message-content">
                      <div className="message-bubble">
                        <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                          {msg.content}
                        </Paragraph>
                      </div>
                      <Text type="secondary" className="message-time">
                        {formatTime(msg.timestamp)}
                      </Text>
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="chat-message assistant">
                    <div className="message-avatar">
                      <RobotOutlined />
                    </div>
                    <div className="message-content">
                      <div className="message-bubble loading">
                        <Spin size="small" />
                        <Text type="secondary" style={{ marginLeft: 8 }}>正在思考...</Text>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* 输入区域 */}
          <div className="chat-input-area">
            <TextArea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="输入消息... (Enter发送, Shift+Enter换行)"
              autoSize={{ minRows: 1, maxRows: 4 }}
              disabled={isLoading}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={handleSend}
              disabled={!inputValue.trim() || isLoading}
              loading={isLoading}
            >
              发送
            </Button>
          </div>
        </div>
      </Drawer>
    </>
  );
};

export default ChatWidget;
