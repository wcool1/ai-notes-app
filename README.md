# AI 驱动的笔记应用

一个基于 Vue 3 + Vite + TypeScript 的智能笔记应用，集成 AI 助手帮助用户快速记录灵感并通过 AI 润色、扩展或总结笔记内容。应用提供直观的笔记管理界面和无缝的 AI 交互体验，支持桌面端和移动端使用。

## ✨ 功能特性

### 核心功能
- ✅ **笔记管理**：完整的 CRUD 功能（创建、查看、编辑、删除）
- ✅ **本地存储**：基于浏览器 LocalStorage 的数据持久化，关闭浏览器后数据不丢失
- ✅ **AI 智能助手**：集成大语言模型 API，支持文本润色、扩展和总结
- ✅ **流式响应**：AI 响应逐字显示，提供流畅的交互体验
- ✅ **选择性处理**：支持处理选中的文本片段或整篇笔记
- ✅ **响应式设计**：完美适配桌面端（>768px）和移动端（375px-420px）
- ✅ **类型安全**：TypeScript 严格模式，完整的类型定义
- ✅ **错误处理**：友好的错误提示和重试机制

### 可选功能（加分项）
- 🔄 后端数据库存储和云端同步
- 🔄 企业级状态管理（Pinia）
- 🔄 长文本性能优化（虚拟滚动）
- 🔄 实时协作编辑

## 🛠️ 技术栈

### 前端
- **框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **语言**: TypeScript (strict mode)
- **样式**: Scoped CSS / CSS Modules
- **HTTP 客户端**: Fetch API
- **测试框架**: Vitest + Vue Testing Library
- **属性测试**: fast-check

### AI 集成
- **支持的 LLM 提供商**:
  - OpenAI (GPT-3.5-turbo, GPT-4)
  - Anthropic (Claude)
  - Google Gemini
- **流式响应**: 基于 ReadableStream 的实时文本流

### 后端（可选）
- **运行时**: Node.js
- **框架**: Express
- **数据库**: MongoDB / PostgreSQL / Firebase Firestore

## 📦 项目结构

```
ai-notes-app/
├── src/
│   ├── components/          # Vue 组件
│   │   ├── NoteList.vue    # 笔记列表组件
│   │   ├── NoteDetail.vue  # 笔记详情组件
│   │   ├── AIModal.vue     # AI 交互模态框
│   │   ├── ConfigModal.vue # API Key 配置组件
│   │   └── Toast.vue       # 错误提示组件
│   ├── services/            # 业务逻辑服务
│   │   ├── NoteService.ts  # 笔记 CRUD 服务
│   │   ├── AIService.ts    # AI API 调用服务
│   │   ├── LocalStorageAdapter.ts  # 本地存储适配器
│   │   └── interfaces.ts   # 服务接口定义
│   ├── types/               # TypeScript 类型定义
│   │   ├── note.ts         # 笔记相关类型
│   │   └── config.ts       # 配置相关类型
│   ├── stores/              # 状态管理（可选）
│   ├── App.vue              # 主应用组件
│   ├── main.ts              # 应用入口
│   └── style.css            # 全局样式
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 🚀 快速开始

### 前置要求

- Node.js >= 16.0.0
- npm >= 7.0.0

### 安装依赖

```bash
cd ai-notes-app
npm install
```

### 启动开发服务器

```bash
npm run dev
```

应用将在 `http://localhost:5173` 启动（端口可能不同）。

### 构建生产版本

```bash
npm run build
```

构建产物将输出到 `dist/` 目录。

### 预览生产构建

```bash
npm run preview
```

## 🔑 API Key 配置

应用需要配置 LLM API Key 才能使用 AI 功能。

### 配置方式

1. **首次启动配置**：应用首次启动时会自动显示配置界面
2. **手动配置**：点击应用右上角的设置按钮打开配置界面

### 支持的 LLM 提供商

#### OpenAI
- **获取 API Key**: https://platform.openai.com/api-keys
- **推荐模型**: `gpt-3.5-turbo` (快速且经济) 或 `gpt-4` (更强大)
- **免费额度**: 新用户有 $5 免费额度

#### Anthropic
- **获取 API Key**: https://console.anthropic.com/
- **推荐模型**: `claude-3-haiku` (快速) 或 `claude-3-sonnet` (平衡)
- **免费额度**: 提供试用额度

#### Google Gemini
- **获取 API Key**: https://makersuite.google.com/app/apikey
- **推荐模型**: `gemini-pro`
- **免费额度**: 每分钟 60 次请求

### 配置存储

API Key 会安全地存储在浏览器的 LocalStorage 中，不会上传到任何服务器。

### 环境变量配置（可选）

如果不想在界面中配置，可以创建 `.env.local` 文件：

```env
VITE_LLM_PROVIDER=openai
VITE_LLM_API_KEY=your-api-key-here
VITE_LLM_MODEL=gpt-3.5-turbo
```

**注意**: 请勿将 `.env.local` 文件提交到 Git 仓库！

## 🧪 测试

### 运行所有测试

```bash
npm run test
```

### 运行测试（监听模式）

```bash
npm run test:watch
```

### 生成测试覆盖率报告

```bash
npm run test:coverage
```

### 测试策略

本项目采用双重测试方法：

- **单元测试**：验证特定示例、边缘情况和错误条件
- **属性测试**：使用 fast-check 验证通用属性（每个属性运行 100+ 次随机测试）

测试覆盖率目标：
- 核心业务逻辑：≥ 80%
- 服务层：≥ 80%
- 组件：≥ 70%

## 📖 使用指南

### 创建笔记

1. 点击左侧笔记列表顶部的"新建笔记"按钮
2. 在右侧编辑区输入标题和内容
3. 笔记会自动保存到本地存储

### 编辑笔记

1. 在左侧列表中点击要编辑的笔记
2. 在右侧编辑区修改内容
3. 修改会实时保存

### 使用 AI 助手

1. 在笔记详情页选中要处理的文本（或不选中以处理整篇笔记）
2. 点击"AI 处理"按钮
3. 在弹出的模态框中查看 AI 的流式响应
4. 点击"接受"应用 AI 建议，或点击"丢弃"保持原内容

### 删除笔记

1. 在左侧列表中找到要删除的笔记
2. 点击笔记旁边的删除按钮（垃圾桶图标）
3. 确认删除操作

## 🎨 响应式设计

应用针对不同屏幕尺寸进行了优化：

- **桌面端** (> 768px)：左右分栏布局，笔记列表和详情并排显示
- **移动端** (375px - 420px)：单栏布局，列表和详情切换显示
- **交互元素**：移动端所有可点击元素最小尺寸为 44x44px

## 🔧 开发指南

### 代码规范

- 使用 TypeScript strict mode
- 所有函数参数和返回值必须有类型注解
- 避免使用 `any` 类型
- 组件样式使用 Scoped CSS 隔离

### Git 提交规范

推荐使用语义化的提交信息：

```
feat: 添加新功能
fix: 修复错误
refactor: 代码重构
style: 样式调整
test: 添加测试
docs: 文档更新
chore: 构建/工具配置
```

### 添加新功能

1. 在 `src/types/` 中定义相关类型
2. 在 `src/services/` 中实现业务逻辑
3. 在 `src/components/` 中创建 UI 组件
4. 编写单元测试和属性测试
5. 更新文档
6. 提交代码

## 🐛 错误处理

应用实现了完善的错误处理机制：

- **存储错误**：配额超限时显示提示，尝试降级到其他存储方式
- **网络错误**：显示重试按钮，使用本地存储作为降级方案
- **AI API 错误**：显示描述性错误信息，提供重新配置入口
- **全局错误**：Vue 全局错误处理器捕获未处理的错误

## 📝 版本控制

本项目使用 Git 进行版本控制，遵循以下原则：

- 每完成一个功能模块就创建一次提交
- 提交信息清晰描述所做的更改
- 使用 `.gitignore` 排除 `node_modules/`、`dist/`、`.env` 等文件

## 🚀 部署

### Vercel 部署

```bash
npm install -g vercel
vercel
```

### Netlify 部署

```bash
npm run build
# 将 dist/ 目录拖拽到 Netlify 网站
```

### 环境变量配置

在部署平台配置以下环境变量（如果使用环境变量方式配置 API Key）：

- `VITE_LLM_PROVIDER`
- `VITE_LLM_API_KEY`
- `VITE_LLM_MODEL`

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 License

MIT

## 🙏 致谢

- Vue.js 团队提供的优秀框架
- Vite 团队提供的快速构建工具
- OpenAI、Anthropic、Google 提供的 AI 能力
