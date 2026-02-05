# AI 笔记应用 - 快速开始指南

## 📋 目录
- [快速开始](#快速开始)
- [项目简介](#项目简介)
- [核心功能](#核心功能)
- [技术栈](#技术栈)
- [系统要求](#系统要求)
- [功能详解](#功能详解)
- [LLM 配置](#llm-配置)
- [后端服务](#后端服务)
- [开发指南](#开发指南)

---
## 快速开始

### 方式一：仅前端

这是最简单的启动方式，无需配置数据库，数据存储在浏览器本地。

#### 1. 安装依赖

```bash
cd ai-notes-app
npm install
```

#### 2. 启动开发服务器

```bash
npm run dev
```

应用将在 `http://localhost:5173` 启动。

#### 3. 配置 LLM 服务

首次打开应用时，会自动弹出配置界面：

1. 选择 LLM 提供商（推荐：DeepSeek、Kimi、通义千问）
2. 输入 API Key
3. 选择模型
4. 点击"保存配置"

配置完成后即可开始使用 AI 功能。


### 方式二：前端 + 后端（完整功能）

如果需要远程存储、多设备同步和实时协作功能，需要启动后端服务。

#### 1. 安装 PostgreSQL

**Windows:**
```bash
# 下载并安装 PostgreSQL
# https://www.postgresql.org/download/windows/
```

**macOS:**
```bash
brew install postgresql
brew services start postgresql
```

**Linux:**
```bash
sudo apt-get install postgresql
sudo systemctl start postgresql
```

#### 2. 创建数据库

```bash
# 连接到 PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE ai_notes;

# 退出
\q
```

#### 3. 配置后端环境变量

```bash
cd ai-notes-app/server

# 复制环境变量模板
copy .env.example .env  # Windows
# 或
cp .env.example .env    # macOS/Linux
```

编辑 `.env` 文件：

```env
# 服务器端口
PORT=3001

# 开发环境
NODE_ENV=development

# PostgreSQL 连接字符串
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ai_notes

# CORS 配置（前端地址）
CORS_ORIGIN=http://localhost:5173
```

#### 4. 安装后端依赖并启动

```bash
# 在 server 目录下
npm install

# 启动后端开发服务器
npm run dev
```

后端服务将在以下端口启动：
- HTTP API: `http://localhost:3001`
- WebSocket: `ws://localhost:3001/ws`

#### 5. 启动前端

```bash
# 返回项目根目录
cd ..

# 启动前端
npm run dev
```

#### 6. 配置前端使用远程存储

在应用的配置界面中：
1. 存储类型选择"远程存储"
2. 输入后端 API 地址：`http://localhost:3001`
3. 保存配置

现在笔记将同步到 PostgreSQL 数据库。

---
## 项目简介

AI 笔记应用是一个现代化的智能笔记管理工具，集成了多个主流大语言模型（LLM）服务，提供 AI 辅助写作功能。应用采用前后端分离架构，支持本地存储和远程同步，提供实时协作编辑能力。

### 特点

- 🎯 **开箱即用**：无需后端，基于浏览器本地存储即可使用
- 🤖 **AI 增强**：支持 11 个 LLM 提供商，包括 DeepSeek、Kimi、通义千问、OpenAI、Claude 等
- 🏷️ **智能组织**：支持分类和标签管理，多维度筛选笔记
- 🔄 **实时协作**：可选的 WebSocket 实时同步功能
- 📱 **响应式设计**：完美适配桌面、平板和移动设备
- ⚡ **性能优化**：虚拟滚动、流式渲染、防抖节流
- 🧪 **高质量代码**：TypeScript 严格模式，完整的单元测试和属性测试

---

## 核心功能

### ✅ 已实现功能

#### 1. 笔记管理
- 创建、编辑、删除笔记
- 笔记列表展示和详情查看
- 自动保存（防抖 1 秒）
- 笔记分类管理（单选）
- 笔记标签管理（多选）
- 标签筛选（AND/OR 模式）
- 分类筛选
- 虚拟滚动（处理大量笔记）

#### 2. AI 辅助功能
- 文本润色：优化表达和语法
- 内容扩展：补充细节和深度
- 内容总结：提炼核心要点
- 选中文本处理：处理部分内容
- 全文处理：处理整篇笔记
- 流式响应：实时显示 AI 生成内容
- 接受/丢弃建议：灵活控制 AI 输出


#### 3. 存储方式
- **本地存储**（默认）：基于浏览器 LocalStorage，无需配置
- **远程存储**（可选）：支持 PostgreSQL 数据库，多设备同步
- **双写策略**：本地和远程同时写入，提高可靠性
- **数据持久化**：使用 Pinia 持久化插件

#### 4. 实时协作（可选）
- WebSocket 实时通信
- 笔记变更实时推送
- 协作用户状态显示
- 光标位置同步（计划中）

#### 5. 用户体验
- 响应式布局（桌面端、平板、移动端）
- Toast 消息提示
- 全局错误处理
- 加载状态提示
- 友好的错误提示

#### 6. 性能优化
- 虚拟滚动（VirtualScroll 组件）
- 流式文本渲染
- 防抖节流（输入、保存）
- 懒加载组件
- 代码分割

---

## 技术栈

### 前端
- **框架**: Vue 3.5+ (Composition API)
- **语言**: TypeScript 5.9+ (strict mode)
- **构建工具**: Vite 7.2+
- **状态管理**: Pinia 3.0+ (with persistedstate plugin)
- **Markdown 渲染**: marked 12.0+
- **测试框架**: Vitest 1.0+ + Vue Testing Library
- **属性测试**: fast-check 3.15+
- **样式**: Scoped CSS

### 后端（可选）
- **运行时**: Node.js 20+
- **框架**: Express 4.18+
- **数据库**: PostgreSQL 8.11+
- **实时通信**: WebSocket (ws 8.19+)
- **环境变量**: dotenv 16.3+
- **开发工具**: tsx 4.7+ (TypeScript 执行器)

---

## 系统要求

### 必需
- **Node.js**: 16.0+ （推荐 20.0+）
- **npm**: 7.0+ 或 **pnpm**: 8.0+
- **浏览器**: 
  - Chrome 90+
  - Firefox 88+
  - Safari 14+
  - Edge 90+

### 可选（用于后端功能）
- **PostgreSQL**: 12.0+（用于远程存储）
- **Git**: 2.0+（用于版本控制）

---



## 功能详解

### 笔记管理

#### 创建笔记
1. 点击左侧笔记列表顶部的"新建笔记"按钮
2. 在右侧编辑区输入标题和内容
3. 笔记会自动保存（1 秒防抖）

#### 编辑笔记
1. 在左侧列表中点击要编辑的笔记
2. 在右侧编辑区修改内容
3. 修改会实时自动保存

#### 删除笔记
1. 在笔记列表中找到要删除的笔记
2. 点击笔记右侧的删除按钮（垃圾桶图标）
3. 确认删除操作


### 分类和标签

#### 设置笔记分类
1. 在笔记详情页，点击"分类"下拉框
2. 选择一个分类（工作、学习、生活、想法）
3. 或输入新分类名称
4. 分类会自动保存

#### 添加标签
1. 在笔记详情页，点击"标签"输入框
2. 输入标签名称，按回车添加
3. 可以添加多个标签
4. 点击标签上的 × 可以删除标签

#### 筛选笔记
1. 点击左侧的"筛选"按钮
2. 选择分类进行筛选
3. 选择标签进行筛选
4. 标签筛选支持两种模式：
   - **AND 模式**：笔记必须包含所有选中的标签
   - **OR 模式**：笔记包含任一选中的标签即可
5. 点击"清除筛选"恢复显示所有笔记

### AI 辅助功能

#### 使用 AI 处理文本

1. **处理选中文本**：
   - 在笔记内容中选中要处理的文本
   - 点击"AI 处理"按钮
   - AI 只会处理选中的部分

2. **处理整篇笔记**：
   - 不选中任何文本
   - 点击"AI 处理"按钮
   - AI 会处理整篇笔记内容

3. **选择操作类型**：
   - **润色**：优化表达、修正语法、提升文采
   - **扩展**：补充细节、增加深度、丰富内容
   - **总结**：提炼要点、精简内容、突出核心

4. **查看 AI 响应**：
   - AI 响应会以流式方式逐字显示
   - 可以实时看到 AI 的生成过程

5. **应用或丢弃**：
   - 点击"接受"：将 AI 建议应用到笔记
   - 点击"丢弃"：保持原内容不变
   - 点击"关闭"：关闭 AI 模态框

#### AI 功能最佳实践

- **润色**：适合优化已有内容的表达
- **扩展**：适合需要补充细节的简短笔记
- **总结**：适合提炼长篇笔记的核心要点
- **选中处理**：适合只需要优化部分内容
- **全文处理**：适合整体优化笔记

---

## LLM 配置

### 支持的 LLM 提供商

应用支持 11 个 LLM 提供商，涵盖国内外主流服务：

#### 国内提供商（推荐）

1. **DeepSeek（深度求索）** ⭐ 推荐
   - 获取 API Key: https://platform.deepseek.com/api_keys
   - 推荐模型: `deepseek-chat`
   - 特点: 性价比高，中文能力强
   - 免费额度: 新用户有免费额度

2. **Kimi（月之暗面）** ⭐ 推荐
   - 获取 API Key: https://platform.moonshot.cn/console/api-keys
   - 推荐模型: `kimi-k2`
   - 特点: 超长上下文（最高 128k tokens）
   - 免费额度: 提供免费试用

3. **通义千问（阿里云）** ⭐ 推荐
   - 获取 API Key: https://dashscope.console.aliyun.com/apiKey
   - 推荐模型: `qwen-max`
   - 特点: 中文理解能力强，有免费额度
   - 免费额度: 每月 100 万 tokens

### 配置步骤

#### 首次配置
1. 首次启动应用时会自动弹出配置界面
2. 选择 LLM 提供商
3. 输入 API Key
4. 选择模型（或使用默认模型）
5. 点击"保存配置"

#### 修改配置
1. 点击应用右上角的"设置"按钮（齿轮图标）
2. 修改 LLM 提供商、API Key 或模型
3. 点击"保存配置"

#### 配置存储
- API Key 安全地存储在浏览器的 LocalStorage 中
- 不会上传到任何服务器
- 清除浏览器数据会清除配置

## 后端服务

### API 端点

后端服务提供以下 REST API：

#### 笔记管理
- `GET /api/notes` - 获取所有笔记
- `GET /api/notes/:id` - 获取单个笔记
- `POST /api/notes` - 创建笔记
- `PUT /api/notes/:id` - 更新笔记
- `DELETE /api/notes/:id` - 删除笔记

#### 健康检查
- `GET /health` - 服务器健康状态

### WebSocket 事件

实时协作功能使用 WebSocket 通信：

#### 客户端发送
- `note:update` - 笔记更新
- `note:create` - 笔记创建
- `note:delete` - 笔记删除
- `cursor:move` - 光标移动（计划中）

#### 服务器推送
- `note:updated` - 笔记已更新
- `note:created` - 笔记已创建
- `note:deleted` - 笔记已删除
- `user:joined` - 用户加入
- `user:left` - 用户离开

### 数据库表结构

PostgreSQL 数据库包含以下表：

```sql
CREATE TABLE notes (
  id VARCHAR(255) PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(100),
  tags TEXT[] DEFAULT '{}',
  user_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX idx_notes_updated_at ON notes(updated_at DESC);
CREATE INDEX idx_notes_user_updated ON notes(user_id, updated_at DESC);
CREATE INDEX idx_notes_category ON notes(category);
```

---

## 开发指南

### 项目结构

```
ai-notes-app/
├── src/                          # 前端源代码
│   ├── components/               # Vue 组件
│   │   ├── NoteList.vue         # 笔记列表
│   │   ├── NoteDetail.vue       # 笔记详情
│   │   ├── AIModal.vue          # AI 处理模态框
│   │   ├── ConfigModal.vue      # 配置模态框
│   │   ├── CategoryFilter.vue   # 分类筛选
│   │   ├── CategorySelector.vue # 分类选择器
│   │   ├── TagFilter.vue        # 标签筛选
│   │   ├── TagSelector.vue      # 标签选择器
│   │   ├── TagBadge.vue         # 标签徽章
│   │   ├── FilterPanel.vue      # 筛选面板
│   │   ├── VirtualScroll.vue    # 虚拟滚动
│   │   ├── CollaborationStatus.vue # 协作状态
│   │   ├── Toast.vue            # 消息提示
│   │   └── ToastContainer.vue   # 消息容器
│   ├── services/                # 业务逻辑服务
│   │   ├── NoteService.ts       # 笔记 CRUD 服务
│   │   ├── AIService.ts         # AI API 调用服务
│   │   ├── LocalStorageAdapter.ts  # 本地存储适配器
│   │   ├── RemoteStorageAdapter.ts # 远程存储适配器
│   │   ├── RealtimeService.ts   # 实时协作服务
│   │   ├── ToastService.ts      # 消息提示服务
│   │   └── interfaces.ts        # 服务接口定义
│   ├── stores/                  # Pinia 状态管理
│   │   ├── notesStore.ts        # 笔记状态
│   │   ├── configStore.ts       # 配置状态
│   │   ├── uiStore.ts           # UI 状态
│   │   └── index.ts             # Store 入口
│   ├── types/                   # TypeScript 类型定义
│   │   ├── note.ts              # 笔记相关类型
│   │   ├── config.ts            # 配置相关类型
│   │   └── index.ts             # 类型导出
│   ├── utils/                   # 工具函数
│   │   └── tagUtils.ts          # 标签工具函数
│   ├── App.vue                  # 根组件
│   ├── main.ts                  # 应用入口
│   └── style.css                # 全局样式
├── server/                      # 后端服务（可选）
│   ├── src/
│   │   ├── routes/
│   │   │   └── notes.ts         # 笔记路由
│   │   ├── config/
│   │   │   └── database.ts      # 数据库配置
│   │   ├── types/
│   │   │   └── note.ts          # 后端类型定义
│   │   ├── index.ts             # 服务器入口
│   │   └── websocket.ts         # WebSocket 服务
│   ├── .env.example             # 环境变量模板
│   ├── package.json             # 后端依赖
│   └── tsconfig.json            # TypeScript 配置
├── doc/                         # 文档目录
│   ├── GETTING_STARTED.md       # 本文档
│   ├── 后端 API 集成指南.md
│   ├── 状态管理集成指南.md
│   ├── 实时协作编辑指南.md
│   ├── 标签功能集成指南.md
│   ├── 笔记分类功能.md
│   ├── 笔记标签功能.md
│   ├── 长文本性能优化指南.md
│   ├── 响应式布局.md
│   ├── 全局错误处理.md
│   └── 双写策略实现.md
├── package.json                 # 前端依赖
├── vite.config.ts               # Vite 配置
├── vitest.config.ts             # Vitest 配置
├── tsconfig.json                # TypeScript 配置
└── README.md                    # 项目说明
```



### 代码规范

项目使用 TypeScript strict mode 确保代码质量：

- 所有函数参数和返回值必须有类型注解
- 避免使用 `any` 类型
- 组件样式使用 Scoped CSS 隔离
- 遵循 Vue 3 Composition API 最佳实践
- 使用 ESLint 进行代码检查

### 添加新功能

1. **定义类型**：在 `src/types/` 中定义相关 TypeScript 类型
2. **实现服务**：在 `src/services/` 中实现业务逻辑
3. **创建组件**：在 `src/components/` 中创建 UI 组件
4. **状态管理**：在 `src/stores/` 中添加状态管理（如需要）
5. **编写测试**：为服务和组件编写单元测试
6. **更新文档**：更新相关文档说明

---

