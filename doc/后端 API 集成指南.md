# 后端 API 集成指南

## 概述

本文档详细说明如何将后端 API 集成到 AI 笔记应用中，包括服务器配置、前端集成、数据同步策略和离线支持等内容。

## 目录

- [后端服务器配置](#后端服务器配置)
- [前端集成](#前端集成)
- [API 端点](#api-端点)
- [数据同步策略](#数据同步策略)
- [智能离线检测](#智能离线检测)
- [冲突解决机制](#冲突解决机制)
- [实时协作集成](#实时协作集成)
- [常见问题](#常见问题)

---

## 后端服务器配置

### 安装依赖

```bash
cd server
npm install
```

### 配置环境变量

复制 `.env.example` 到 `.env` 并配置：

```env
PORT=3001
DATABASE_URL=postgresql://localhost:5432/ai-notes
CORS_ORIGIN=http://localhost:5173
```

**配置说明**：
- `PORT`: 后端服务器端口（默认 3001）
- `DATABASE_URL`: PostgreSQL 数据库连接字符串
- `CORS_ORIGIN`: 允许的前端域名（开发环境）

### 启动服务器

```bash
# 开发模式（支持热重载）
npm run dev

# 生产模式
npm run build
npm start
```

### 验证服务器运行

访问 `http://localhost:3001/api/notes` 应该返回空数组 `[]` 或笔记列表。

---

## 前端集成

### 1. 配置远程存储

在 `src/App.vue` 中已经配置了远程存储：

```typescript
import { RemoteStorageAdapter } from './services/RemoteStorageAdapter';

// 初始化存储服务 - 使用远程存储适配器连接后端
const storageService = new RemoteStorageAdapter({
  apiUrl: 'http://localhost:3001'
});

const noteService = new NoteService(storageService);
```

### 2. 环境变量配置（可选）

如果需要在不同环境使用不同的 API 地址，可以在 `.env` 文件中配置：

```env
VITE_API_URL=http://localhost:3001
```

然后在代码中使用：

```typescript
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const storageService = new RemoteStorageAdapter({ apiUrl });
```

### 3. 手动同步功能

应用已经集成了自动同步功能，网络恢复时会自动同步数据。如需手动同步：

```typescript
// 在 RemoteStorageAdapter 中调用
await storageService.manualSync();
```

---

## API 端点

### 获取所有笔记

```http
GET /api/notes
```

**响应示例**：
```json
[
  {
    "id": "uuid-1",
    "title": "笔记标题",
    "content": "笔记内容",
    "category": "工作",
    "tags": ["重要", "待办"],
    "createdAt": 1707034800000,
    "updatedAt": 1707034800000
  }
]
```

### 获取单个笔记

```http
GET /api/notes/:id
```

**响应示例**：
```json
{
  "id": "uuid-1",
  "title": "笔记标题",
  "content": "笔记内容",
  "category": "工作",
  "tags": ["重要"],
  "createdAt": 1707034800000,
  "updatedAt": 1707034800000
}
```

### 创建笔记

```http
POST /api/notes
Content-Type: application/json

{
  "id": "uuid-1",
  "title": "新笔记",
  "content": "笔记内容",
  "category": "学习",
  "tags": ["技术"],
  "createdAt": 1707034800000,
  "updatedAt": 1707034800000
}
```

**注意**：前端会生成 UUID，后端优先使用前端提供的 ID，确保本地和远程 ID 一致。

### 更新笔记

```http
PUT /api/notes/:id
Content-Type: application/json

{
  "title": "更新后的标题",
  "content": "更新后的内容",
  "category": "工作",
  "tags": ["重要", "紧急"]
}
```

**自动降级**：如果笔记不存在（404），会自动转为创建操作。

### 删除笔记

```http
DELETE /api/notes/:id
```

**响应**：
```json
{
  "message": "笔记已删除"
}
```

---

## 数据同步策略

### 双写策略

所有写操作（创建、更新、删除）都采用双写策略：

```
用户操作
    ↓
① 立即保存到本地存储 ✅ (< 10ms)
    ↓
用户看到操作成功
    ↓
② 异步同步到远程服务器 (后台进行)
    ↓
    ┌───────┴───────┐
    │               │
  成功 ✅          失败 ⚠️
    │               │
同步完成      等待网络恢复后重试
```

**优势**：
- ✅ 快速响应：本地操作立即完成
- ✅ 数据安全：本地优先，不会丢失数据
- ✅ 离线可用：网络断开时仍可正常使用
- ✅ 自动同步：网络恢复后自动同步

### 数据加载策略

应用启动或刷新页面时的加载流程：

```typescript
async loadNotes(): Promise<Note[]> {
  // 1. 先加载本地数据
  const localNotes = await this.localAdapter.loadNotes();
  
  if (this.isOnline) {
    // 2. 加载远程数据
    const remoteNotes = await this.loadNotesFromRemote();
    
    // 3. 合并数据（关键！避免丢失离线创建的笔记）
    const mergedNotes = this.resolveConflicts(localNotes, remoteNotes);
    
    // 4. 同步本地独有的笔记到远程
    await this.syncLocalOnlyNotesToRemote(localNotes, remoteNotes);
    
    return mergedNotes;
  }
  
  return localNotes;
}
```

**流程图**：

```
页面加载
    ↓
加载本地笔记 [A, B, C]
    ↓
检查网络状态
    ↓
    ┌───────┴───────┐
    │               │
  在线 ✅          离线 ⚠️
    ↓               ↓
加载远程笔记      直接返回本地笔记
[A, D]            [A, B, C]
    ↓
合并数据
[A, B, C, D]
    ↓
同步本地独有笔记 (B, C) 到远程
    ↓
返回合并后的笔记
[A, B, C, D]
```

---

## 智能离线检测

### 自动离线检测机制

系统会自动检测网络状态，无需手动判断：

```typescript
// 连续失败计数
private consecutiveFailures: number = 0;
private readonly MAX_FAILURES = 2;

// 请求失败时
catch (error) {
  this.consecutiveFailures++;
  
  // 连续失败 2 次后自动切换到离线模式
  if (this.consecutiveFailures >= this.MAX_FAILURES) {
    this.isOnline = false;
    console.log('⚠️ 检测到网络不可用，切换到离线模式');
  }
}

// 请求成功时
if (response.ok) {
  this.consecutiveFailures = 0; // 重置计数
  if (!this.isOnline) {
    this.isOnline = true;
    console.log('✅ 网络已恢复');
  }
}
```

### 离线模式优势

**优化前**：
```
后端关闭
    ↓
每次操作都尝试远程请求
    ↓
等待超时（10秒）
    ↓
操作完成
    ↓
用户体验：卡顿 😞
```

**优化后**：
```
后端关闭
    ↓
前 2 次操作检测网络（各 10 秒）
    ↓
自动切换到离线模式
    ↓
后续操作直接使用本地存储
    ↓
操作响应时间 < 10ms
    ↓
用户体验：流畅 🚀
```

### 网络状态监听

系统同时监听浏览器的网络事件：

```typescript
window.addEventListener('online', () => {
  this.isOnline = true;
  this.consecutiveFailures = 0;
  console.log('✅ 网络已连接');
  this.syncToRemote(); // 自动同步
});

window.addEventListener('offline', () => {
  this.isOnline = false;
  console.log('⚠️ 网络已断开，使用本地存储');
});
```

---

## 冲突解决机制

### LWW (Last-Write-Wins) 策略

使用时间戳 `updatedAt` 判断哪个版本更新：

```typescript
private resolveConflicts(local: Note[], remote: Note[]): Note[] {
  const noteMap = new Map<string, Note>();
  
  // 1. 添加所有远程笔记
  for (const note of remote) {
    noteMap.set(note.id, note);
  }
  
  // 2. 处理本地笔记
  for (const localNote of local) {
    const remoteNote = noteMap.get(localNote.id);
    
    if (!remoteNote) {
      // 本地独有 → 保留本地版本
      noteMap.set(localNote.id, localNote);
    } else {
      // 两边都有 → 比较时间戳
      if (localNote.updatedAt > remoteNote.updatedAt) {
        noteMap.set(localNote.id, localNote); // 保留本地版本
      }
      // 否则保留远程版本
    }
  }
  
  return Array.from(noteMap.values());
}
```

### 冲突场景示例

#### 场景 1：离线创建笔记

```
时间线：
T0: 后端在线
    本地: []
    远程: []

T1: 后端关闭
    ↓
T2: 创建笔记 A
    本地: [A]
    远程: [] (离线)
    ↓
T3: 后端恢复 + 刷新页面
    ↓
    加载本地: [A]
    加载远程: []
    合并结果: [A]
    同步到远程: POST /api/notes (A) ✅
    ↓
结果: 笔记 A 保留 ✅
```

#### 场景 2：离线修改笔记

```
时间线：
T0: 后端在线
    本地: [A(v1, updatedAt: 500)]
    远程: [A(v1, updatedAt: 500)]

T1: 后端关闭
    ↓
T2: 修改笔记 A
    本地: [A(v2, updatedAt: 1000)]
    远程: [A(v1, updatedAt: 500)] (离线)
    ↓
T3: 后端恢复 + 刷新页面
    ↓
    加载本地: [A(v2, updatedAt: 1000)]
    加载远程: [A(v1, updatedAt: 500)]
    合并结果: [A(v2)] (1000 > 500)
    同步到远程: PUT /api/notes/A (v2) ✅
    ↓
结果: 保留最新版本 ✅
```

#### 场景 3：多设备冲突

```
设备 A 离线修改: A(v2, updatedAt: 1000)
设备 B 在线修改: A(v3, updatedAt: 1500)
    ↓
设备 A 恢复在线
    ↓
    加载本地: [A(v2, updatedAt: 1000)]
    加载远程: [A(v3, updatedAt: 1500)]
    合并结果: [A(v3)] (1500 > 1000)
    ↓
结果: 保留设备 B 的版本（时间戳更新）✅
```

---

## 实时协作集成

### WebSocket 连接

实时协作功能通过 WebSocket 实现：

```typescript
const realtimeService = new RealtimeService({
  wsUrl: 'ws://localhost:3001/ws',
  userId: generateUserId(),
  userName: getUserName()
});

realtimeService.connect();
```

### 连接状态管理

系统会自动管理 WebSocket 连接状态，并提供友好的用户提示：

```typescript
realtimeService.onConnectionChange((connected, reconnectInfo) => {
  if (connected) {
    ToastService.success('实时协作已连接');
  } else {
    if (reconnectInfo) {
      // 显示重连进度
      const message = `实时协作已断开，正在重连 ${reconnectInfo.attempt}/${reconnectInfo.max}...`;
      ToastService.warning(message, 0);
    }
  }
});
```

**重连策略**：
- 最大重连次数：5 次
- 重连延迟：指数退避（1s, 2s, 4s, 8s, 16s）
- 用户可关闭提示，关闭后不再显示

### 实时同步

笔记变更会实时推送给其他用户：

```typescript
// 推送笔记变更
realtimeService.pushChange({
  noteId: note.id,
  userId: currentUserId,
  type: 'update',
  data: { title, content },
  timestamp: Date.now()
});

// 接收其他用户的变更
realtimeService.onNoteChange((change) => {
  // 更新本地笔记
  updateLocalNote(change);
});
```

---

## 常见问题

### Q1: 离线创建的笔记刷新后消失了？

**原因**：旧版本的 `loadNotes()` 直接用远程数据覆盖本地数据。

**解决**：已修复。现在会合并本地和远程数据，并自动同步本地独有的笔记到远程。

### Q2: 后端关闭后操作很慢？

**原因**：每次操作都尝试远程请求并等待超时。

**解决**：已实现智能离线检测。连续 2 次请求失败后自动切换到离线模式，后续操作直接使用本地存储。

### Q3: 如何手动触发同步？

```typescript
// 在 RemoteStorageAdapter 实例上调用
await storageService.manualSync();
```

或者在 App.vue 中添加同步按钮：

```vue
<button @click="handleManualSync">同步笔记</button>

<script setup>
async function handleManualSync() {
  try {
    await storageService.manualSync();
    ToastService.success('同步成功');
  } catch (error) {
    ToastService.error('同步失败');
  }
}
</script>
```

### Q4: 多设备同时编辑同一笔记会怎样？

使用 LWW（Last-Write-Wins）策略，保留时间戳最新的版本。建议使用实时协作功能，可以看到其他用户的编辑状态。

### Q5: 如何查看当前网络状态？

```typescript
const isOnline = storageService.isNetworkAvailable();
console.log('网络状态:', isOnline ? '在线' : '离线');
```

### Q6: 数据会丢失吗？

不会。所有操作都是本地优先，即使远程同步失败，数据也已保存在本地。网络恢复后会自动同步。

---

## 性能优化建议

### 1. 防抖优化

在 `NoteDetail.vue` 中已实现输入防抖（500ms），避免频繁保存：

```typescript
const debouncedUpdate = debounce(emitNoteUpdate, 500);
```

### 2. 批量同步

`syncToRemote()` 方法会批量处理多个笔记的同步，减少网络请求。

### 3. 超时设置

默认请求超时时间为 10 秒，可以根据需要调整：

```typescript
const storageService = new RemoteStorageAdapter({
  apiUrl: 'http://localhost:3001',
  timeout: 5000 // 5 秒超时
});
```

---

## 相关文档

- [双写策略实现](./双写策略实现.md) - 详细的双写策略说明
- [实时协作编辑指南](./实时协作编辑指南.md) - WebSocket 实时协作功能
- [全局错误处理](./全局错误处理.md) - 错误处理和用户提示

---

## 总结

通过本指南，你应该能够：

1. ✅ 配置和启动后端服务器
2. ✅ 理解前端与后端的集成方式
3. ✅ 掌握数据同步策略和冲突解决机制
4. ✅ 了解智能离线检测和自动恢复功能
5. ✅ 集成实时协作功能
6. ✅ 解决常见问题

如有其他问题，请参考相关文档或查看源代码实现。

