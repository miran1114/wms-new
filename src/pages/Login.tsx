import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, Typography, message, Divider, Alert } from 'antd';
import { 
  UserOutlined, 
  LockOutlined, 
  ExclamationCircleOutlined,
  SafetyCertificateOutlined,
  RocketOutlined,
  DatabaseOutlined,
  LineChartOutlined
} from '@ant-design/icons';
import { useAuthStore } from '../stores/authStore';
import authService from '../services/auth';
import mountainBg from '../assets/mountain.jpg.jpg';
import mylodyLogo from '../assets/mylody-logo.png';

const { Title, Text, Paragraph } = Typography;

interface LoginFormData {
  username: string;
  password: string;
}

interface RegisterFormData {
  username: string;
  password: string;
  password_confirm: string;
}

// 动态粒子背景组件
const ParticleBackground: React.FC = () => {
  useEffect(() => {
    const canvas = document.getElementById('particle-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 普通粒子
    const particles: Array<{
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      opacity: number;
    }> = [];

    // 浮动光球
    const orbs: Array<{
      x: number;
      y: number;
      size: number;
      speedX: number;
      speedY: number;
      opacity: number;
      hue: number;
      pulseSpeed: number;
      pulsePhase: number;
    }> = [];

    for (let i = 0; i < 100; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2 + 0.5,
        speedX: (Math.random() - 0.5) * 0.4,
        speedY: (Math.random() - 0.5) * 0.4,
        opacity: Math.random() * 0.5 + 0.1
      });
    }

    // 添加浮动光球
    for (let i = 0; i < 6; i++) {
      orbs.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 100 + 50,
        speedX: (Math.random() - 0.5) * 0.25,
        speedY: (Math.random() - 0.5) * 0.25,
        opacity: Math.random() * 0.06 + 0.02,
        hue: Math.random() * 30 + 185,
        pulseSpeed: Math.random() * 0.015 + 0.008,
        pulsePhase: Math.random() * Math.PI * 2
      });
    }

    let time = 0;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.016;

      // 绘制浮动光球
      orbs.forEach(orb => {
        orb.x += orb.speedX;
        orb.y += orb.speedY;
        orb.pulsePhase += orb.pulseSpeed;

        if (orb.x < -orb.size) orb.x = canvas.width + orb.size;
        if (orb.x > canvas.width + orb.size) orb.x = -orb.size;
        if (orb.y < -orb.size) orb.y = canvas.height + orb.size;
        if (orb.y > canvas.height + orb.size) orb.y = -orb.size;

        const pulseOpacity = orb.opacity * (0.6 + 0.4 * Math.sin(orb.pulsePhase));
        const gradient = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.size);
        gradient.addColorStop(0, `hsla(${orb.hue}, 80%, 65%, ${pulseOpacity})`);
        gradient.addColorStop(0.4, `hsla(${orb.hue}, 70%, 55%, ${pulseOpacity * 0.4})`);
        gradient.addColorStop(1, 'transparent');
        
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.size, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      });
      
      // 绘制粒子
      particles.forEach((particle, index) => {
        particle.x += particle.speedX;
        particle.y += particle.speedY;

        if (particle.x < 0 || particle.x > canvas.width) particle.speedX *= -1;
        if (particle.y < 0 || particle.y > canvas.height) particle.speedY *= -1;

        // 粒子闪烁效果
        const flicker = 0.7 + 0.3 * Math.sin(time * 2.5 + index * 0.5);

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        const gradient = ctx.createRadialGradient(particle.x, particle.y, 0, particle.x, particle.y, particle.size * 2);
        gradient.addColorStop(0, `rgba(125, 211, 252, ${particle.opacity * flicker})`);
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fill();

        // 连接相近的粒子
        particles.slice(index + 1).forEach(otherParticle => {
          const dx = particle.x - otherParticle.x;
          const dy = particle.y - otherParticle.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 100) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(125, 211, 252, ${0.025 * (1 - distance / 100)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particle.x, particle.y);
            ctx.lineTo(otherParticle.x, otherParticle.y);
            ctx.stroke();
          }
        });
      });

      requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <canvas
      id="particle-canvas"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none'
      }}
    />
  );
};

// 特性卡片
const FeatureItem: React.FC<{ icon: React.ReactNode; title: string; desc: string }> = ({ icon, title, desc }) => (
  <div style={{
    display: 'flex',
    alignItems: 'flex-start',
    marginBottom: 24,
    color: 'white'
  }}>
    <div style={{
      width: 48,
      height: 48,
      borderRadius: 14,
      background: 'linear-gradient(145deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.6) 100%)',
      backdropFilter: 'blur(16px)',
      border: '1px solid rgba(125, 211, 252, 0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 16,
      fontSize: 22,
      flexShrink: 0,
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.2)',
      color: '#7dd3fc'
    }}>
      {icon}
    </div>
    <div>
      <div style={{ fontWeight: 500, fontSize: 15, marginBottom: 4, color: 'rgba(241, 245, 249, 0.95)', letterSpacing: '0.01em' }}>{title}</div>
      <div style={{ fontSize: 13, color: 'rgba(148, 163, 184, 0.8)', lineHeight: 1.5 }}>{desc}</div>
    </div>
  </div>
);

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

  // 如果已登录，直接跳转到首页
  if (isAuthed) {
    window.location.href = '/';
    return null;
  }

  const handleLogin = async (values: LoginFormData) => {
    try {
      setLoginError(null);
      setRemainingAttempts(null);
      await login(values.username, values.password);
      message.success('登录成功！');
      
      setTimeout(() => {
        window.location.href = '/';
      }, 100);
    } catch (err: any) {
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
      backgroundImage: `
        linear-gradient(160deg,
          rgba(2, 6, 23, 0.70) 0%,
          rgba(10, 22, 40, 0.70) 35%,
          rgba(12, 25, 41, 0.70) 50%,
          rgba(10, 22, 40, 0.70) 65%,
          rgba(2, 6, 23, 0.70) 100%
        ),
        url(${mountainBg})
      `,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Vignette overlay - softer */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% 50%, transparent 0%, rgba(2, 6, 23, 0.5) 100%)',
        pointerEvents: 'none'
      }} />
      {/* Subtle fog layer */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.1) 0%, transparent 30%, transparent 70%, rgba(2, 6, 23, 0.2) 100%)',
        pointerEvents: 'none'
      }} />
      {/* Ambient glow effects - very soft */}
      <div style={{
        position: 'absolute',
        top: '-5%',
        right: '20%',
        width: 600,
        height: 600,
        background: 'radial-gradient(circle, rgba(56, 189, 248, 0.06) 0%, transparent 50%)',
        filter: 'blur(100px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '5%',
        left: '10%',
        width: 500,
        height: 500,
        background: 'radial-gradient(circle, rgba(34, 211, 238, 0.04) 0%, transparent 50%)',
        filter: 'blur(80px)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        top: '30%',
        left: '50%',
        width: 400,
        height: 400,
        background: 'radial-gradient(circle, rgba(125, 211, 252, 0.03) 0%, transparent 40%)',
        filter: 'blur(60px)',
        pointerEvents: 'none'
      }} />
      <ParticleBackground />

      {/* CSS Keyframe Animations */}
      <style>{`
        @keyframes beamPulse {
          0%, 100% { opacity: 1; transform: rotate(-35deg) scaleY(1); }
          50% { opacity: 0.6; transform: rotate(-35deg) scaleY(0.95); }
        }
        @keyframes beamPulse2 {
          0%, 100% { opacity: 1; transform: rotate(-25deg) scaleY(1); }
          50% { opacity: 0.5; transform: rotate(-25deg) scaleY(0.92); }
        }
        @keyframes beamPulse3 {
          0%, 100% { opacity: 1; transform: rotate(-45deg) scaleY(1); }
          50% { opacity: 0.4; transform: rotate(-45deg) scaleY(0.9); }
        }
        @keyframes glowPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.1); }
        }
        @keyframes cardGlow {
          0%, 100% { opacity: 1; transform: translate(0, 0); }
          50% { opacity: 0.5; transform: translate(-5%, 5%); }
        }
        @keyframes borderFlow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes shimmer {
          0% { left: -50%; }
          100% { left: 100%; }
        }
        @keyframes floatingGlow {
          0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.5; }
          25% { transform: translate(15%, 20%) scale(1.15); opacity: 0.8; }
          50% { transform: translate(-10%, 15%) scale(0.9); opacity: 0.4; }
          75% { transform: translate(-15%, -10%) scale(1.1); opacity: 0.7; }
        }
        @keyframes innerGlow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.2); }
        }
        @keyframes orbitalGlow {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulseRing {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.05); opacity: 1; }
        }
        @keyframes cornerGlow {
          0%, 100% { opacity: 0.4; filter: blur(15px); }
          50% { opacity: 0.8; filter: blur(20px); }
        }
      `}</style>

      {/* 动态光束 - 右上角照射下来 */}
      <div style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '65%',
        height: '100%',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 1
      }}>
        {/* 主光束 */}
        <div style={{
          position: 'absolute',
          top: '-20%',
          right: '-5%',
          width: '350px',
          height: '150%',
          background: 'linear-gradient(180deg, rgba(56, 189, 248, 0.18) 0%, rgba(56, 189, 248, 0.06) 25%, transparent 55%)',
          transform: 'rotate(-35deg)',
          transformOrigin: 'top right',
          filter: 'blur(25px)',
          animation: 'beamPulse 4s ease-in-out infinite'
        }} />
        {/* 副光束 1 */}
        <div style={{
          position: 'absolute',
          top: '-15%',
          right: '12%',
          width: '180px',
          height: '140%',
          background: 'linear-gradient(180deg, rgba(34, 211, 238, 0.14) 0%, rgba(34, 211, 238, 0.04) 35%, transparent 65%)',
          transform: 'rotate(-25deg)',
          transformOrigin: 'top right',
          filter: 'blur(35px)',
          animation: 'beamPulse2 5s ease-in-out infinite 0.8s'
        }} />
        {/* 副光束 2 */}
        <div style={{
          position: 'absolute',
          top: '-25%',
          right: '3%',
          width: '120px',
          height: '160%',
          background: 'linear-gradient(180deg, rgba(125, 211, 252, 0.12) 0%, rgba(125, 211, 252, 0.03) 30%, transparent 60%)',
          transform: 'rotate(-45deg)',
          transformOrigin: 'top right',
          filter: 'blur(20px)',
          animation: 'beamPulse3 6s ease-in-out infinite 1.5s'
        }} />
        {/* 光源点 */}
        <div style={{
          position: 'absolute',
          top: '-8%',
          right: '-8%',
          width: '350px',
          height: '350px',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(56, 189, 248, 0.08) 35%, transparent 65%)',
          filter: 'blur(50px)',
          animation: 'glowPulse 3s ease-in-out infinite'
        }} />
      </div>
      
      {/* 左侧品牌区域 */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '60px 80px',
        position: 'relative',
        zIndex: 1,
        maxWidth: 600
      }}
        className="login-left-panel"
      >
        <div style={{ marginBottom: 48 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: 24
          }}>
            <img src={mylodyLogo} alt="logo" style={{ 
              width: 96, 
              height: 96, 
              objectFit: 'contain',
              marginRight: 16,
              filter: 'drop-shadow(0 0 20px rgba(56, 189, 248, 0.15))'
            }} />
            <Title level={2} style={{ margin: 0, color: 'rgba(241, 245, 249, 0.95)', fontWeight: 500, letterSpacing: '0.01em' }}>
              WMS Pro
            </Title>
          </div>
          
          <Title level={1} style={{ 
            color: 'rgba(241, 245, 249, 0.95)', 
            fontSize: 40, 
            fontWeight: 500,
            marginBottom: 16,
            lineHeight: 1.25,
            letterSpacing: '-0.02em',
            textShadow: '0 0 50px rgba(56, 189, 248, 0.15)'
          }}>
            智能仓储
            <br />
            管理系统
          </Title>
          
          <Paragraph style={{ 
            color: 'rgba(148, 163, 184, 0.85)', 
            fontSize: 15,
            marginBottom: 48,
            maxWidth: 400,
            lineHeight: 1.75,
            letterSpacing: '0.01em'
          }}>
            基于 AI 驱动的新一代仓储管理解决方案，
            让库存管理更智能、更高效。
          </Paragraph>
        </div>

        <div>
          <FeatureItem 
            icon={<RocketOutlined />}
            title="智能预测"
            desc="AI 驱动的需求预测，提前规划库存策略"
          />
          <FeatureItem 
            icon={<LineChartOutlined />}
            title="实时分析"
            desc="全方位数据看板，业务状况一目了然"
          />
          <FeatureItem 
            icon={<SafetyCertificateOutlined />}
            title="安全可靠"
            desc="企业级安全防护，数据加密存储"
          />
        </div>
      </div>

      {/* 右侧登录区域 */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 40,
        position: 'relative',
        zIndex: 1
      }}>
        <Card
          style={{
            width: '100%',
            maxWidth: 440,
            boxShadow: `
              0 0 0 1px rgba(56, 189, 248, 0.15),
              0 25px 60px -15px rgba(0, 0, 0, 0.6),
              0 10px 30px -10px rgba(0, 0, 0, 0.5),
              0 0 80px rgba(56, 189, 248, 0.15),
              inset 0 1px 0 rgba(125, 211, 252, 0.2),
              inset 0 -1px 0 rgba(0, 0, 0, 0.3)
            `,
            borderRadius: 28,
            border: '1px solid rgba(56, 189, 248, 0.25)',
            background: 'linear-gradient(165deg, rgba(15, 23, 42, 0.92) 0%, rgba(30, 41, 59, 0.88) 50%, rgba(15, 23, 42, 0.95) 100%)',
            backdropFilter: 'blur(24px) saturate(180%)',
            position: 'relative',
            overflow: 'visible'
          }}
          bordered={false}
          styles={{ body: { padding: '48px 40px', position: 'relative', zIndex: 2 } }}
        >
          {/* 四周流动光圈 - 外层轨道 */}
          <div style={{
            position: 'absolute',
            inset: -8,
            borderRadius: 36,
            animation: 'orbitalGlow 8s linear infinite',
            pointerEvents: 'none',
            zIndex: -1
          }}>
            {/* 流动光点1 */}
            <div style={{
              position: 'absolute',
              top: '50%',
              left: -6,
              width: 12,
              height: 12,
              background: 'radial-gradient(circle, rgba(56, 189, 248, 1) 0%, rgba(56, 189, 248, 0.4) 50%, transparent 70%)',
              borderRadius: '50%',
              filter: 'blur(2px)',
              boxShadow: '0 0 20px rgba(56, 189, 248, 0.8), 0 0 40px rgba(56, 189, 248, 0.4)'
            }} />
            {/* 流动光点2 - 对角 */}
            <div style={{
              position: 'absolute',
              bottom: '50%',
              right: -6,
              width: 10,
              height: 10,
              background: 'radial-gradient(circle, rgba(34, 211, 238, 1) 0%, rgba(34, 211, 238, 0.4) 50%, transparent 70%)',
              borderRadius: '50%',
              filter: 'blur(2px)',
              boxShadow: '0 0 18px rgba(34, 211, 238, 0.8), 0 0 35px rgba(34, 211, 238, 0.4)'
            }} />
          </div>
          {/* 四周流动光圈 - 内层轨道 (反向) */}
          <div style={{
            position: 'absolute',
            inset: -4,
            borderRadius: 32,
            animation: 'orbitalGlow 6s linear infinite reverse',
            pointerEvents: 'none',
            zIndex: -1
          }}>
            {/* 流动光点3 */}
            <div style={{
              position: 'absolute',
              top: -5,
              left: '50%',
              width: 8,
              height: 8,
              background: 'radial-gradient(circle, rgba(125, 211, 252, 1) 0%, rgba(125, 211, 252, 0.3) 60%, transparent 80%)',
              borderRadius: '50%',
              filter: 'blur(1px)',
              boxShadow: '0 0 15px rgba(125, 211, 252, 0.9), 0 0 30px rgba(125, 211, 252, 0.5)'
            }} />
            {/* 流动光点4 - 对角 */}
            <div style={{
              position: 'absolute',
              bottom: -5,
              left: '50%',
              width: 8,
              height: 8,
              background: 'radial-gradient(circle, rgba(56, 189, 248, 1) 0%, rgba(56, 189, 248, 0.3) 60%, transparent 80%)',
              borderRadius: '50%',
              filter: 'blur(1px)',
              boxShadow: '0 0 15px rgba(56, 189, 248, 0.9), 0 0 30px rgba(56, 189, 248, 0.5)'
            }} />
          </div>
          {/* 四角光晕效果 */}
          <div style={{
            position: 'absolute',
            top: -20,
            left: -20,
            width: 80,
            height: 80,
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.4) 0%, transparent 70%)',
            animation: 'cornerGlow 3s ease-in-out infinite',
            pointerEvents: 'none',
            zIndex: -1
          }} />
          <div style={{
            position: 'absolute',
            top: -20,
            right: -20,
            width: 80,
            height: 80,
            background: 'radial-gradient(circle, rgba(34, 211, 238, 0.35) 0%, transparent 70%)',
            animation: 'cornerGlow 3s ease-in-out infinite 0.75s',
            pointerEvents: 'none',
            zIndex: -1
          }} />
          <div style={{
            position: 'absolute',
            bottom: -20,
            right: -20,
            width: 80,
            height: 80,
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, transparent 70%)',
            animation: 'cornerGlow 3s ease-in-out infinite 1.5s',
            pointerEvents: 'none',
            zIndex: -1
          }} />
          <div style={{
            position: 'absolute',
            bottom: -20,
            left: -20,
            width: 80,
            height: 80,
            background: 'radial-gradient(circle, rgba(125, 211, 252, 0.3) 0%, transparent 70%)',
            animation: 'cornerGlow 3s ease-in-out infinite 2.25s',
            pointerEvents: 'none',
            zIndex: -1
          }} />
          {/* 脉冲光环 */}
          <div style={{
            position: 'absolute',
            inset: -2,
            borderRadius: 30,
            border: '1px solid rgba(56, 189, 248, 0.3)',
            animation: 'pulseRing 2s ease-in-out infinite',
            pointerEvents: 'none',
            zIndex: -1
          }} />
          {/* 动态流动边框 */}
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            padding: 1.5,
            background: 'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.6) 15%, rgba(125, 211, 252, 0.9) 50%, rgba(56, 189, 248, 0.6) 85%, transparent 100%)',
            backgroundSize: '200% 100%',
            animation: 'borderFlow 3s linear infinite',
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            pointerEvents: 'none',
            zIndex: 3
          }} />
          {/* Top edge highlight */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: '10%',
            right: '10%',
            height: 1,
            background: 'linear-gradient(90deg, transparent 0%, rgba(125, 211, 252, 0.6) 20%, rgba(186, 230, 253, 0.9) 50%, rgba(125, 211, 252, 0.6) 80%, transparent 100%)',
            zIndex: 4
          }} />
          {/* 动态扫光效果 - 限制在卡片内 */}
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            overflow: 'hidden',
            pointerEvents: 'none',
            zIndex: 1
          }}>
            <div style={{
              position: 'absolute',
              top: 0,
              left: '-50%',
              width: '50%',
              height: '100%',
              background: 'linear-gradient(90deg, transparent 0%, rgba(125, 211, 252, 0.15) 50%, transparent 100%)',
              transform: 'skewX(-20deg)',
              animation: 'shimmer 6s ease-in-out infinite',
            }} />
          </div>
          {/* 右上角光晕 */}
          <div style={{
            position: 'absolute',
            top: '-20%',
            right: '-20%',
            width: '200px',
            height: '200px',
            background: 'radial-gradient(circle, rgba(186, 230, 253, 0.4) 0%, transparent 60%)',
            filter: 'blur(30px)',
            pointerEvents: 'none',
            zIndex: 1,
            animation: 'floatingGlow 8s ease-in-out infinite'
          }} />
          {/* 左下角光晕 */}
          <div style={{
            position: 'absolute',
            bottom: '-15%',
            left: '-15%',
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(165, 243, 252, 0.3) 0%, transparent 60%)',
            filter: 'blur(25px)',
            pointerEvents: 'none',
            zIndex: 1,
            animation: 'floatingGlow 10s ease-in-out infinite 2s'
          }} />
          {/* Fine grain noise texture */}
          <div style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.02,
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            pointerEvents: 'none',
            borderRadius: 28,
            mixBlendMode: 'multiply'
          }} />
          {/* Inner border highlight */}
          <div style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 28,
            boxShadow: 'inset 0 1px 1px rgba(125, 211, 252, 0.15), inset 0 -1px 1px rgba(0, 0, 0, 0.2)',
            pointerEvents: 'none',
            zIndex: 0
          }} />
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <Title level={3} style={{ 
              marginBottom: 8, 
              color: 'rgba(226, 232, 240, 0.95)',
              fontWeight: 600,
              letterSpacing: '-0.01em',
              textShadow: '0 0 30px rgba(56, 189, 248, 0.3)'
            }}>
              {isResetMode ? '重置密码' : isRegisterMode ? '创建账户' : '欢迎回来'}
            </Title>
            <Text style={{ fontSize: 14, color: 'rgba(148, 163, 184, 0.9)' }}>
              {isResetMode 
                ? '输入用户名以重置密码' 
                : isRegisterMode 
                  ? '创建您的账户开始使用' 
                  : '登录您的账户继续使用'}
            </Text>
          </div>

          {isResetMode ? (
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
                    prefix={<UserOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                    placeholder="请输入用户名"
                    style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
                  />
                </Form.Item>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={resetLoading}
                    block
                    style={{ 
                      height: 52, 
                      borderRadius: 14,
                      background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.88) 0%, rgba(34, 211, 238, 0.82) 50%, rgba(56, 189, 248, 0.88) 100%)',
                      border: '1px solid rgba(165, 243, 252, 0.35)',
                      fontWeight: 500,
                      fontSize: 15,
                      letterSpacing: '0.02em',
                      boxShadow: '0 4px 16px rgba(56, 189, 248, 0.3), 0 1px 3px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 2px rgba(0,0,0,0.1)',
                      color: '#0c1929'
                    }}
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
                  style={{ marginBottom: 24, borderRadius: 12, background: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.2)' }}
                />

                <Form.Item
                  name="new_password"
                  rules={[
                    { required: true, message: '请输入新密码' },
                    { min: 6, message: '密码至少6个字符' },
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                    placeholder="新密码"
                    style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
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
                    prefix={<LockOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                    placeholder="确认新密码"
                    style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
                  />
                </Form.Item>

                <Form.Item>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={resetLoading}
                    block
                    style={{ 
                      height: 52, 
                      borderRadius: 14,
                      background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.88) 0%, rgba(34, 211, 238, 0.82) 50%, rgba(56, 189, 248, 0.88) 100%)',
                      border: '1px solid rgba(165, 243, 252, 0.35)',
                      fontWeight: 500,
                      fontSize: 15,
                      letterSpacing: '0.02em',
                      boxShadow: '0 4px 16px rgba(56, 189, 248, 0.3), 0 1px 3px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 2px rgba(0,0,0,0.1)',
                      color: '#0c1929'
                    }}
                  >
                    重置密码
                  </Button>
                </Form.Item>
              </Form>
            )
          ) : !isRegisterMode ? (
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
                  style={{ marginBottom: 24, borderRadius: 12, background: remainingAttempts === 0 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(245, 158, 11, 0.08)', border: remainingAttempts === 0 ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(245, 158, 11, 0.2)' }}
                />
              )}

              <Form.Item
                name="username"
                rules={[{ required: true, message: '请输入用户名' }]}
              >
                <Input
                  prefix={<UserOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                  placeholder="用户名"
                  style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[{ required: true, message: '请输入密码' }]}
              >
                <Input.Password
                  prefix={<LockOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                  placeholder="密码"
                  style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
                />
              </Form.Item>

              <Form.Item>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
                  <Button 
                    type="link" 
                    size="small" 
                    onClick={toggleResetMode} 
                    style={{ padding: 0, color: 'rgba(125, 211, 252, 0.9)', fontWeight: 500, fontSize: 13 }}
                  >
                    忘记密码？
                  </Button>
                </div>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={isLoading}
                  block
                  style={{ 
                    height: 52, 
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.88) 0%, rgba(34, 211, 238, 0.82) 50%, rgba(56, 189, 248, 0.88) 100%)',
                    border: '1px solid rgba(165, 243, 252, 0.35)',
                    fontWeight: 500,
                    fontSize: 15,
                    letterSpacing: '0.02em',
                    boxShadow: '0 4px 16px rgba(56, 189, 248, 0.3), 0 1px 3px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 2px rgba(0,0,0,0.1)',
                    color: '#0c1929'
                  }}
                >
                  登录
                </Button>
              </Form.Item>

              {/* Demo 账号提示 */}
              <div style={{ 
                marginTop: 24, 
                padding: 14, 
                background: 'rgba(56, 189, 248, 0.1)', 
                borderRadius: 14,
                textAlign: 'center',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                backdropFilter: 'blur(8px)'
              }}>
                <Text style={{ fontSize: 12, color: 'rgba(148, 163, 184, 0.9)' }}>
                  演示账号: <Text style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '3px 10px', borderRadius: 8, color: 'rgba(186, 230, 253, 0.95)', border: '1px solid rgba(56, 189, 248, 0.3)', fontSize: 12, fontWeight: 500 }}>admin</Text> / <Text style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '3px 10px', borderRadius: 8, color: 'rgba(186, 230, 253, 0.95)', border: '1px solid rgba(56, 189, 248, 0.3)', fontSize: 12, fontWeight: 500 }}>admin123</Text>
                </Text>
              </div>
            </Form>
          ) : (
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
                  prefix={<UserOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                  placeholder="用户名"
                  style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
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
                  prefix={<LockOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                  placeholder="密码"
                  style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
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
                  prefix={<LockOutlined style={{ color: 'rgba(125, 211, 252, 0.7)' }} />}
                  placeholder="确认密码"
                  style={{ height: 52, borderRadius: 14, background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(56, 189, 248, 0.25)', color: 'rgba(226, 232, 240, 0.95)' }}
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={isLoading}
                  block
                  style={{ 
                    height: 52, 
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.88) 0%, rgba(34, 211, 238, 0.82) 50%, rgba(56, 189, 248, 0.88) 100%)',
                    border: '1px solid rgba(165, 243, 252, 0.35)',
                    fontWeight: 500,
                    fontSize: 15,
                    letterSpacing: '0.02em',
                    boxShadow: '0 4px 16px rgba(56, 189, 248, 0.3), 0 1px 3px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.3), inset 0 -1px 2px rgba(0,0,0,0.1)',
                    color: '#0c1929'
                  }}
                >
                  注册
                </Button>
              </Form.Item>
            </Form>
          )}

          <Divider plain style={{ margin: '24px 0 16px', borderColor: 'rgba(56, 189, 248, 0.2)' }}>
            <Text style={{ fontSize: 13, color: 'rgba(148, 163, 184, 0.8)' }}>
              {isResetMode ? '记起密码了？' : isRegisterMode ? '已有账户？' : '还没有账户？'}
            </Text>
          </Divider>

          <Button
            type="text"
            onClick={isResetMode ? toggleResetMode : toggleMode}
            block
            style={{ 
              color: 'rgba(125, 211, 252, 0.9)',
              fontWeight: 500,
              fontSize: 14,
              letterSpacing: '0.01em'
            }}
          >
            {isResetMode ? '返回登录' : isRegisterMode ? '返回登录' : '注册新账户'}
          </Button>
        </Card>
      </div>

      {/* 响应式样式和全局输入框样式 */}
      <style>{`
        @media (max-width: 900px) {
          .login-left-panel {
            display: none !important;
          }
        }
        
        /* 深色玻璃拟态输入框 */
        .ant-input,
        .ant-input-password {
          background: rgba(15, 23, 42, 0.6) !important;
          border: 1px solid rgba(56, 189, 248, 0.25) !important;
          backdrop-filter: blur(8px);
          color: rgba(226, 232, 240, 0.95) !important;
        }
        
        .ant-input::placeholder,
        .ant-input-password input::placeholder {
          color: rgba(148, 163, 184, 0.6) !important;
        }
        
        .ant-input:focus,
        .ant-input-focused,
        .ant-input-password:focus-within {
          background: rgba(15, 23, 42, 0.8) !important;
          border-color: rgba(56, 189, 248, 0.6) !important;
          box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.15), 0 0 20px rgba(56, 189, 248, 0.15) !important;
        }
        
        .ant-input:hover,
        .ant-input-password:hover {
          background: rgba(15, 23, 42, 0.7) !important;
          border-color: rgba(56, 189, 248, 0.4) !important;
        }
        
        .ant-input-password .ant-input {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        
        .ant-input-password .ant-input-suffix {
          color: rgba(148, 163, 184, 0.7);
        }
        
        .ant-input-password .ant-input-suffix:hover {
          color: rgba(56, 189, 248, 0.9);
        }
        
        /* 统一图标颜色 - 青色 */
        .ant-input-prefix {
          color: rgba(125, 211, 252, 0.7) !important;
        }
        
        .ant-divider-inner-text {
          background: transparent !important;
        }
        
        /* 分隔线 */
        .ant-divider {
          border-color: rgba(56, 189, 248, 0.2) !important;
        }
        
        .ant-btn-text {
          color: rgba(125, 211, 252, 0.9) !important;
        }
        
        .ant-btn-text:hover {
          background: rgba(56, 189, 248, 0.15) !important;
          color: rgba(186, 230, 253, 1) !important;
        }
        
        .ant-btn-primary {
          background: linear-gradient(135deg, rgba(56, 189, 248, 0.9) 0%, rgba(34, 211, 238, 0.85) 100%) !important;
          border: 1px solid rgba(125, 211, 252, 0.3) !important;
          color: #0c1929 !important;
          font-weight: 500;
        }
        
        .ant-btn-primary:hover {
          background: linear-gradient(135deg, rgba(56, 189, 248, 1) 0%, rgba(34, 211, 238, 0.95) 100%) !important;
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(14, 165, 233, 0.35), 0 4px 8px rgba(0,0,0,0.1) !important;
          transition: all 0.2s ease;
        }
        
        .ant-btn-primary:active {
          transform: translateY(0);
        }
        
        .ant-form-item-explain-error {
          color: #dc2626 !important;
          font-size: 12px;
        }
        
        .ant-card {
          color: #1e293b;
        }
        
        /* Alert 浅色玻璃风格 */
        .ant-alert {
          background: rgba(255, 255, 255, 0.5) !important;
          border: 1px solid rgba(148, 163, 184, 0.25) !important;
          backdrop-filter: blur(8px);
        }
        
        .ant-alert-success {
          background: rgba(220, 252, 231, 0.6) !important;
          border-color: rgba(34, 197, 94, 0.3) !important;
        }
        
        .ant-alert-warning {
          background: rgba(254, 249, 195, 0.6) !important;
          border-color: rgba(245, 158, 11, 0.3) !important;
        }
        
        .ant-alert-error {
          background: rgba(254, 226, 226, 0.6) !important;
          border-color: rgba(239, 68, 68, 0.3) !important;
        }
        
        .ant-alert-message {
          color: #1e293b !important;
        }
        
        .ant-alert-description {
          color: #475569 !important;
        }
        
        /* Link 按钮样式 */
        .ant-btn-link {
          color: #0284c7 !important;
        }
        
        .ant-btn-link:hover {
          color: #0369a1 !important;
        }
      `}</style>
    </div>
  );
};

export default Login;

