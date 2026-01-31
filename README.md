# AI 驱动的笔记应用

一个基于 Vue 3 + Vite + TypeScript 的智能笔记应用，集成 AI 助手帮助用户润色、扩展和总结笔记内容。

## 技术栈

- **前端框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **语言**: TypeScript (strict mode)
- **样式**: Scoped CSS
- **测试框架**: Vitest + Vue Testing Library
- **属性测试**: fast-check

## 功能特性

- ✅ 笔记的创建、编辑、查看和删除（CRUD）
- ✅ 浏览器本地存储（LocalStorage）
- ✅ AI 助手集成，支持流式响应显示
- ✅ 响应式设计，支持桌面端和移动端
- ✅ TypeScript 严格模式和类型安全

## 项目结构

```
ai-notes-app/
├── src/
│   ├── components/     # Vue 组件
│   ├── services/       # 业务逻辑服务
│   ├── types/          # TypeScript 类型定义
│   ├── stores/         # 状态管理（可选）
│   ├── App.vue         # 主应用组件
│   ├── main.ts         # 应用入口
│   └── style.css       # 全局样式
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## 开发指南

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

### 运行测试

```bash
npm run test
```

### 测试覆盖率

```bash
npm run test:coverage
```

## API Key 配置

应用需要配置 LLM API Key 才能使用 AI 功能。支持以下提供商：

- OpenAI (GPT-3.5/GPT-4)
- Anthropic (Claude)
- Google Gemini

首次启动应用时会提示配置 API Key。

## 开发状态

🚧 项目正在开发中...

## License

MIT
