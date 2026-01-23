# 智能仓库管理系统（WMS）

一个集成 **仓库管理 + AI 分析 + 需求预测** 的全栈系统。前端采用 React + Ant Design，后端采用 Django + DRF，支持 JWT 登录与角色权限管理。

## 目录

- [项目概述](#项目概述)
- [核心功能](#核心功能)
- [技术栈](#技术栈)
- [环境要求](#环境要求)
- [快速开始](#快速开始)
- [环境配置](#环境配置)
- [Docker 部署](#docker-部署)
- [目录结构](#目录结构)
- [API 接口](#api-接口)
- [开发规范](#开发规范)
- [常见问题](#常见问题)
- [贡献指南](#贡献指南)

## 项目概述

本系统是一个现代化的智能仓库管理解决方案，旨在帮助企业实现库存的精细化管理、智能化分析和科学化决策。系统集成了 AI 能力，可提供库存分析建议、动态定价策略和需求预测功能。

## 核心功能

### 库存管理
- 实时库存监控与更新
- 入库/出库操作管理
- 操作日志审计追踪
- 价格/库存历史可视化

### AI 智能分析
- 基于 Ollama/Qwen 的智能库存分析
- 动态定价建议生成
- 库存优化策略推荐

### 需求预测
- 客户需求分析
- 偏差分析与 MAPE 追踪
- 库存策略沙盒模拟

### 数据上传
- 统一数据集上传界面（支持 CSV/XLSX 格式）
- 智能文件解析与数据验证
- 拖拽上传与实时进度显示
- 上传历史记录与管理

### 用户与权限
- 多角色支持：管理员 / 经理 / 分析师 / 操作员 / 查看者
- JWT 身份认证与鉴权
- 登录历史与用户管理

### UI/UX 特色
- 🎨 Glassmorphism 玻璃拟态设计风格
- ✨ 流畅的 CSS 动画与微交互
- 🌈 渐变色彩与动态粒子背景
- 🎉 操作成功时的庆祝动效
- 📱 响应式布局，支持多设备

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Django 5.x, Django REST Framework, PostgreSQL/SQLite |
| 前端 | React 18, TypeScript, Ant Design, Zustand, Vite |
| AI | LangChain, Ollama (Qwen2.5) |
| 基础设施 | Docker, Nginx, Gunicorn, Redis |

## 环境要求

### 必需环境
- Python >= 3.11
- Node.js >= 18.x
- npm 或 yarn

### 可选环境
- Docker & Docker Compose（用于容器化部署）
- Ollama（用于 AI 分析功能）
- PostgreSQL（生产环境推荐，开发可用 SQLite）
- Redis（用于缓存和消息队列）

## 快速开始

### 方式一：一键启动脚本

```bash
# 克隆项目
git clone <repo-url> wms-maylody
cd wms-maylody

# Windows
scripts\start-dev.bat

# Linux/Mac
chmod +x scripts/start-dev.sh
./scripts/start-dev.sh
```

脚本会自动完成以下操作：
1. 启动 Docker 服务（PostgreSQL、Redis、Ollama）
2. 创建 Python 虚拟环境
3. 安装依赖
4. 运行数据库迁移
5. 创建默认管理员账号

### 方式二：手动启动

#### 1. 启动基础服务（可选）

如果需要使用 Docker 提供的数据库和 AI 服务：

```bash
docker-compose -f docker-compose.dev.yml up -d
```

#### 2. 后端启动

```bash
# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入实际配置

# 数据库迁移
python manage.py makemigrations
python manage.py migrate

# 创建管理员账号（可选）
python manage.py createsuperuser

# 导入测试数据（可选）
python manage.py seed_wms_data

# 启动开发服务器
python manage.py runserver 0.0.0.0:8000
```

#### 3. 前端启动

```bash
# 安装依赖
npm install

# 配置环境变量
cp .env.frontend.example .env.local
# 编辑 .env.local 文件

# 启动开发服务器
npm run dev
```

### 访问地址

- 前端：http://localhost:5173
- 后端 API：http://localhost:8000/api/
- Django Admin：http://localhost:8000/admin/

### 默认账号

- 用户名：`admin`
- 密码：`admin123`

## 环境配置

### 后端环境变量（.env）

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `DJANGO_SECRET_KEY` | Django 密钥（必需） | - |
| `DEBUG` | 调试模式 | `False` |
| `DATABASE_URL` | 数据库连接 URL | SQLite |
| `SUPABASE_DB_HOST` | Supabase 数据库主机 | - |
| `SUPABASE_DB_PORT` | Supabase 数据库端口 | `5432` |
| `SUPABASE_DB_NAME` | Supabase 数据库名 | - |
| `SUPABASE_DB_USER` | Supabase 数据库用户 | - |
| `SUPABASE_DB_PASSWORD` | Supabase 数据库密码 | - |
| `REDIS_URL` | Redis 连接 URL | - |
| `OLLAMA_BASE_URL` | Ollama 服务地址 | `http://localhost:11434` |
| `OLLAMA_MODEL` | Ollama 模型名称 | `qwen2.5:14b` |

### 前端环境变量（.env.local）

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `VITE_API_BASE_URL` | 后端 API 基址 | `http://localhost:8000/api` |
| `VITE_WS_URL` | WebSocket 地址 | `ws://localhost:8000/ws` |
| `VITE_ENABLE_AI_ANALYSIS` | 启用 AI 分析功能 | `true` |
| `VITE_ENABLE_FORECASTING` | 启用预测功能 | `true` |
| `VITE_GOOGLE_ANALYTICS_ID` | Google Analytics ID | - |

## Docker 部署

### 开发环境

使用 `docker-compose.dev.yml` 启动开发所需的基础服务：

```bash
# 启动服务
docker-compose -f docker-compose.dev.yml up -d

# 查看服务状态
docker-compose -f docker-compose.dev.yml ps

# 停止服务
docker-compose -f docker-compose.dev.yml down
```

开发环境包含以下服务：
- **PostgreSQL** (端口 5432)：数据库服务
- **Redis** (端口 6379)：缓存服务
- **Ollama** (端口 11434)：AI 模型服务

### 生产环境

使用 Dockerfile 构建后端镜像：

```bash
# 构建后端镜像
docker build -f Dockerfile.backend -t wms-backend:latest .

# 运行容器
docker run -d \
  --name wms-backend \
  -p 8000:8000 \
  -e DJANGO_SECRET_KEY=your-secret-key \
  -e DATABASE_URL=postgres://user:pass@host:5432/db \
  wms-backend:latest
```

### Ollama 模型配置

如果使用 AI 分析功能，需要拉取 Ollama 模型：

```bash
# 进入 Ollama 容器
docker exec -it wms_ollama_dev bash

# 拉取模型
ollama pull qwen2.5:14b

# 或者在宿主机上（如果本地安装了 Ollama）
ollama pull qwen2.5:14b
```

## 目录结构

```
wms-maylody/
├── wms/                          # Django 项目配置
│   ├── settings.py               # 项目设置
│   ├── urls.py                   # 路由配置
│   ├── asgi.py                   # ASGI 配置
│   └── wsgi.py                   # WSGI 配置
├── authentication/               # 认证模块
│   ├── models.py                 # 用户模型
│   ├── views.py                  # 认证视图
│   ├── serializers.py            # 序列化器
│   └── permissions.py            # 权限控制
├── inventory/                    # 库存管理模块
│   └── models.py                 # 库存模型
├── market/                       # 市场数据模块
│   └── models.py                 # 市场数据模型
├── pricing/                      # 定价模块
│   └── models.py                 # 定价日志模型
├── forecasting/                  # 需求预测模块
│   ├── models.py                 # 预测模型
│   ├── views.py                  # 预测视图
│   └── utils.py                  # 预测工具函数
├── ai_agent/                     # AI 引擎模块
│   └── engine.py                 # AI 引擎封装
├── core/                         # 核心模块
│   ├── models.py                 # 通用模型
│   ├── exceptions.py             # 异常处理
│   └── management/commands/      # 管理命令
├── src/                          # 前端源码
│   ├── components/               # React 组件
│   │   ├── InventoryTable/       # 库存表格组件
│   │   └── Layout/               # 布局组件
│   ├── pages/                    # 页面组件
│   │   ├── Home.tsx              # 首页
│   │   ├── AIAnalysis.tsx        # AI 分析页
│   │   ├── DemandPrediction.tsx  # 需求预测页
│   │   └── ForecastDashboard.tsx # 预测仪表盘
│   ├── services/                 # API 服务
│   │   └── websocket.ts          # WebSocket 服务
│   ├── stores/                   # Zustand 状态管理
│   │   ├── authStore.ts          # 认证状态
│   │   ├── inventoryStore.ts     # 库存状态
│   │   └── analysisStore.ts      # 分析状态
│   ├── utils/                    # 工具函数
│   └── main.tsx                  # 入口文件
├── scripts/                      # 脚本文件
│   ├── start-dev.bat             # Windows 启动脚本
│   └── start-dev.sh              # Linux/Mac 启动脚本
├── documents/                    # 项目文档
├── docker-compose.dev.yml        # 开发环境 Docker 配置
├── Dockerfile.backend            # 后端 Dockerfile
├── nginx.conf                    # Nginx 配置
├── requirements.txt              # Python 依赖
├── package.json                  # Node.js 依赖
└── README.md                     # 项目说明
```

## API 接口

### 统一响应格式

```json
{
  "code": 0,
  "data": { ... },
  "message": "optional"
}
```

### 核心接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/auth/login/` | 用户登录（JWT） |
| POST | `/api/auth/register/` | 用户注册 |
| POST | `/api/auth/refresh/` | 刷新 Token |
| GET | `/api/inventory/` | 获取库存列表 |
| GET | `/api/inventory/{id}/` | 获取库存详情 |
| PUT | `/api/inventory/{id}/stock/` | 库存变动操作 |
| PUT | `/api/inventory/{id}/price/` | 修改价格 |
| POST | `/api/ai/analyze-inventory/` | AI 库存分析 |
| POST | `/api/ai/update-pricing/` | AI 动态定价 |
| GET | `/api/forecast/dashboard/` | 预测概览数据 |
| GET | `/api/forecast/demand/` | 需求预测数据 |

### 查询参数

库存列表接口支持以下查询参数：
- `search`：搜索关键词
- `sortBy`：排序字段
- `sortOrder`：排序方向（asc/desc）
- `page`：页码
- `pageSize`：每页数量
- `all=1`：返回全量数据

## 开发规范

### 代码风格

**前端**
- 使用 ESLint + Prettier 进行代码检查和格式化
- 运行检查：`npm run lint`
- 类型检查：`npm run check`

**后端**
- 遵循 PEP8 规范
- 推荐使用 black 和 isort 进行格式化
- 运行检查：`flake8 .`
- 格式化：`black . && isort .`

### Git 提交规范

使用 Conventional Commits 规范：

```
feat: 新功能
fix: 修复 Bug
docs: 文档更新
style: 代码格式调整
refactor: 代码重构
test: 测试相关
chore: 构建/工具相关
```

示例：
```bash
git commit -m "feat: 添加库存预警功能"
git commit -m "fix: 修复登录状态丢失问题"
```

### 分支管理

- `main`：主分支，保持稳定
- `develop`：开发分支
- `feature/*`：功能分支
- `fix/*`：修复分支

## 常见问题

### 无法登录

1. 确认后端服务运行在 `8000` 端口
2. 检查前端 `.env.local` 中的 `VITE_API_BASE_URL` 配置
3. 确认数据库迁移已执行
4. 检查是否已创建管理员账号

### AI 分析功能不可用

1. 确认 Ollama 服务已启动
2. 检查 `.env` 中的 `OLLAMA_BASE_URL` 配置
3. 确认已拉取所需模型：`ollama pull qwen2.5:14b`

### 页面空白

1. 清理浏览器缓存
2. 清除 LocalStorage：`localStorage.clear()`
3. 检查浏览器控制台是否有错误信息

### 数据库连接失败

1. 确认数据库服务已启动
2. 检查 `.env` 中的数据库配置
3. 如使用 Docker，确认容器正常运行：`docker-compose -f docker-compose.dev.yml ps`

### 端口被占用

- 后端默认端口：8000
- 前端默认端口：5173（Vite 会自动切换可用端口）
- PostgreSQL：5432
- Redis：6379
- Ollama：11434

## 贡献指南

1. Fork 本仓库
2. 创建功能分支：`git checkout -b feature/your-feature`
3. 提交更改：`git commit -m "feat: 添加新功能"`
4. 推送分支：`git push origin feature/your-feature`
5. 创建 Pull Request

### 开发流程

1. 从 `main` 分支创建新分支
2. 完成开发并通过本地测试
3. 确保代码符合规范（lint 检查通过）
4. 提交 PR 并等待 Code Review
5. 合并后删除功能分支

## License

MIT License
