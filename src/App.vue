<script setup lang="ts">
/**
 * App.vue - 主应用组件
 * 集成所有组件，实现核心功能
 * 
 * 功能：
 * - 集成 NoteList 和 NoteDetail 组件
 * - 实现组件间的事件通信
 * - 管理应用状态（当前选中的笔记、笔记列表）
 * - 集成 AIModal 组件
 * - 实现 AI 处理流程（触发 → 流式显示 → 接受/丢弃）
 * 
 * 验证需求：1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 15.2, 15.6
 */

import { ref, onMounted } from 'vue';
import NoteList from './components/NoteList.vue';
import NoteDetail from './components/NoteDetail.vue';
import AIModal from './components/AIModal.vue';
import ConfigModal from './components/ConfigModal.vue';
import ToastContainer from './components/ToastContainer.vue';
import { NoteService } from './services/NoteService';
import { AIService } from './services/AIService';
import { LocalStorageAdapter } from './services/LocalStorageAdapter';
import { ToastService } from './services/ToastService';
import type { Note } from './types/note';
import type { AIStreamChunk } from './types/note';
import type { AppConfig } from './types/config';

// LocalStorage 配置键名
const CONFIG_STORAGE_KEY = 'ai-notes-app:config';

// 初始化服务
const storageService = new LocalStorageAdapter();
const noteService = new NoteService(storageService);

// AI 服务将在配置加载后初始化
let aiService: AIService;

// 应用状态
const notes = ref<Note[]>([]);
const selectedNote = ref<Note | null>(null);
const isLoading = ref(true);
const errorMessage = ref<string>('');

// Toast 容器引用
const toastContainerRef = ref<InstanceType<typeof ToastContainer> | null>(null);

// 配置模态框状态
const showConfigModal = ref(false);
const appConfig = ref<AppConfig | null>(null);

// AI 模态框状态
const showAIModal = ref(false);
const aiStreamContent = ref('');
const isAIStreaming = ref(false);
const selectedTextForAI = ref<string>('');
const originalNoteContent = ref<string>(''); // 保存原始笔记内容，用于验证需求 4.3

/**
 * 从 LocalStorage 加载配置
 */
function loadConfigFromStorage(): AppConfig | null {
  try {
    const data = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!data) {
      return null;
    }
    return JSON.parse(data);
  } catch (error) {
    console.error('加载配置失败:', error);
    return null;
  }
}

/**
 * 初始化 AI 服务
 */
function initializeAIService(config: AppConfig) {
  aiService = new AIService({
    provider: config.llmProvider,
    apiKey: config.llmApiKey,
    model: config.llmModel
  });
}

/**
 * 检查并显示配置界面
 * 验证需求：6.2 - 应用首次启动时提供 API Key 配置界面
 */
function checkAndShowConfig() {
  const config = loadConfigFromStorage();
  
  if (!config || !config.llmApiKey) {
    // 首次启动或没有配置，显示配置界面
    showConfigModal.value = true;
  } else {
    // 已有配置，初始化 AI 服务
    appConfig.value = config;
    initializeAIService(config);
  }
}

/**
 * 处理配置保存
 */
function handleConfigSave(config: AppConfig) {
  appConfig.value = config;
  initializeAIService(config);
  showConfigModal.value = false;
  
  // 显示成功提示（验证需求：10.5 - 用户操作响应时间 < 100ms）
  ToastService.success('配置已保存');
}

/**
 * 处理配置取消
 */
function handleConfigCancel() {
  // 如果没有配置，不允许取消（首次启动必须配置）
  if (!appConfig.value) {
    ToastService.warning('请先完成配置才能使用应用');
    return;
  }
  
  showConfigModal.value = false;
}

/**
 * 打开设置界面
 */
function openSettings() {
  showConfigModal.value = true;
}

/**
 * 加载所有笔记
 * 验证需求：10.1 - 应用启动时间 < 3 秒
 */
async function loadNotes() {
  try {
    isLoading.value = true;
    errorMessage.value = '';
    notes.value = await noteService.getAllNotes();
    
    // 如果有笔记且没有选中的笔记，自动选中第一个
    if (notes.value.length > 0 && !selectedNote.value) {
      selectedNote.value = notes.value[0];
    }
  } catch (error) {
    const message = `加载笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    errorMessage.value = message;
    ToastService.error(message);
    console.error('加载笔记失败:', error);
  } finally {
    isLoading.value = false;
  }
}

/**
 * 处理笔记选择
 * 验证需求：1.2
 */
function handleNoteSelect(noteId: string) {
  const note = notes.value.find(n => n.id === noteId);
  if (note) {
    selectedNote.value = note;
  }
}

/**
 * 处理创建笔记
 * 验证需求：1.1, 10.5 - 用户操作响应时间 < 100ms
 */
async function handleNoteCreate() {
  try {
    errorMessage.value = '';
    const newNote = await noteService.createNote('', '');
    notes.value = await noteService.getAllNotes();
    selectedNote.value = newNote;
    
    // 显示成功提示
    ToastService.success('笔记创建成功');
  } catch (error) {
    const message = `创建笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    errorMessage.value = message;
    ToastService.error(message);
    console.error('创建笔记失败:', error);
  }
}

/**
 * 处理笔记更新
 * 验证需求：1.3
 */
async function handleNoteUpdate(updatedNote: Note) {
  try {
    errorMessage.value = '';
    await noteService.updateNote(updatedNote.id, {
      title: updatedNote.title,
      content: updatedNote.content
    });
    
    // 更新本地状态
    const index = notes.value.findIndex((n: Note) => n.id === updatedNote.id);
    if (index !== -1) {
      notes.value[index] = updatedNote;
    }
    
    // 更新选中的笔记
    if (selectedNote.value?.id === updatedNote.id) {
      selectedNote.value = updatedNote;
    }
  } catch (error) {
    errorMessage.value = `更新笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    console.error('更新笔记失败:', error);
  }
}

/**
 * 处理删除笔记
 * 验证需求：1.4, 10.5 - 用户操作响应时间 < 100ms
 */
async function handleNoteDelete(noteId: string) {
  try {
    errorMessage.value = '';
    await noteService.deleteNote(noteId);
    notes.value = await noteService.getAllNotes();
    
    // 如果删除的是当前选中的笔记，选中第一个笔记或清空选择
    if (selectedNote.value?.id === noteId) {
      selectedNote.value = notes.value.length > 0 ? notes.value[0] : null;
    }
    
    // 显示成功提示
    ToastService.success('笔记已删除');
  } catch (error) {
    const message = `删除笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    errorMessage.value = message;
    ToastService.error(message);
    console.error('删除笔记失败:', error);
  }
}

/**
 * 处理 AI 处理触发
 * 验证需求：3.1, 3.2, 3.3, 4.1, 4.3, 10.3 - 网络请求失败的重试功能
 */
async function handleAITrigger(selectedText?: string) {
  if (!selectedNote.value) {
    return;
  }

  // 检查是否已配置 AI 服务
  if (!aiService || !appConfig.value) {
    ToastService.warning('请先配置 AI 服务');
    showConfigModal.value = true;
    return;
  }

  try {
    errorMessage.value = '';
    
    // 保存原始笔记内容（验证需求 4.3：AI 响应期间原笔记不变）
    originalNoteContent.value = selectedNote.value.content;
    
    // 确定要处理的内容
    let contentToProcess: string;
    if (selectedText && selectedText.trim()) {
      // 验证需求 3.2：AI 仅处理选中文本
      contentToProcess = selectedText;
      selectedTextForAI.value = selectedText;
    } else {
      // 验证需求 3.3：未选中文本时处理整篇笔记
      contentToProcess = selectedNote.value.content;
      selectedTextForAI.value = '';
    }

    // 如果内容为空，提示用户
    if (!contentToProcess.trim()) {
      ToastService.warning('笔记内容为空，无法进行 AI 处理');
      return;
    }

    // 显示 AI 模态框（验证需求 4.1）
    showAIModal.value = true;
    aiStreamContent.value = '';
    isAIStreaming.value = true;

    // 调用 AI 服务进行流式处理（验证需求 4.2）
    await aiService.processTextStream(
      {
        content: contentToProcess,
        operation: 'polish' // 默认使用润色操作
      },
      (chunk: AIStreamChunk) => {
        // 流式显示内容
        if (!chunk.done) {
          aiStreamContent.value += chunk.delta;
        } else {
          isAIStreaming.value = false;
        }
      },
      (error: Error) => {
        // 错误处理（验证需求 10.3：显示重试选项）
        isAIStreaming.value = false;
        const message = `AI 处理失败: ${error.message}`;
        errorMessage.value = message;
        ToastService.error(message, 0); // 不自动关闭，让用户看到重试提示
        console.error('AI 处理失败:', error);
      }
    );
  } catch (error) {
    isAIStreaming.value = false;
    const message = `AI 处理失败: ${error instanceof Error ? error.message : '未知错误'}`;
    errorMessage.value = message;
    ToastService.error(message, 0); // 不自动关闭
    console.error('AI 处理失败:', error);
  }
}

/**
 * 处理接受 AI 建议
 * 验证需求：5.1, 10.5 - 用户操作响应时间 < 100ms
 */
async function handleAIAccept() {
  if (!selectedNote.value || !aiStreamContent.value) {
    return;
  }

  try {
    errorMessage.value = '';
    
    let newContent: string;
    
    // 如果有选中文本，只替换选中部分
    if (selectedTextForAI.value) {
      newContent = selectedNote.value.content.replace(
        selectedTextForAI.value,
        aiStreamContent.value
      );
    } else {
      // 否则替换整篇内容
      newContent = aiStreamContent.value;
    }

    // 更新笔记内容
    const updatedNote: Note = {
      ...selectedNote.value,
      content: newContent,
      updatedAt: Date.now()
    };

    await handleNoteUpdate(updatedNote);
    
    // 关闭模态框
    showAIModal.value = false;
    aiStreamContent.value = '';
    selectedTextForAI.value = '';
    
    // 显示成功提示
    ToastService.success('AI 建议已应用');
  } catch (error) {
    const message = `接受 AI 建议失败: ${error instanceof Error ? error.message : '未知错误'}`;
    errorMessage.value = message;
    ToastService.error(message);
    console.error('接受 AI 建议失败:', error);
  }
}

/**
 * 处理丢弃 AI 建议
 * 验证需求：5.2
 */
function handleAIReject() {
  // 关闭模态框，保持原笔记内容不变
  showAIModal.value = false;
  aiStreamContent.value = '';
  selectedTextForAI.value = '';
  
  // 验证需求 5.2：丢弃 AI 建议保持笔记不变
  // 原笔记内容已经保持不变，无需额外操作
}

/**
 * 组件挂载时加载笔记和检查配置
 * 验证需求：10.1 - 应用启动时间 < 3 秒
 */
onMounted(() => {
  // 初始化 Toast 服务
  if (toastContainerRef.value) {
    ToastService.setContainer(toastContainerRef.value);
  }
  
  // 先检查配置
  checkAndShowConfig();
  
  // 加载笔记（异步，不阻塞界面显示）
  loadNotes();
});
</script>

<template>
  <div class="app">
    <!-- Toast 容器 -->
    <ToastContainer ref="toastContainerRef" />
    
    <!-- 应用头部 -->
    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">
          <span class="title-icon">📝</span>
          AI 笔记应用
        </h1>
        <button
          class="btn-settings"
          @click="openSettings"
          aria-label="打开设置"
          title="设置"
        >
          <span class="settings-icon">⚙️</span>
          <span class="settings-text">设置</span>
        </button>
      </div>
    </header>

    <!-- 错误提示 -->
    <div v-if="errorMessage" class="error-banner">
      <span class="error-icon">⚠️</span>
      <span class="error-text">{{ errorMessage }}</span>
      <button class="error-close" @click="errorMessage = ''" aria-label="关闭错误提示">
        ✕
      </button>
    </div>

    <!-- 主内容区域 -->
    <div class="app-container">
      <!-- 左侧：笔记列表 -->
      <aside class="app-sidebar">
        <NoteList
          :notes="notes"
          :selected-note-id="selectedNote?.id"
          @note-select="handleNoteSelect"
          @note-create="handleNoteCreate"
          @note-delete="handleNoteDelete"
        />
      </aside>

      <!-- 右侧：笔记详情 -->
      <main class="app-main">
        <!-- 加载状态 -->
        <div v-if="isLoading" class="loading-state">
          <div class="loading-spinner"></div>
          <p class="loading-text">加载中...</p>
        </div>

        <!-- 空状态：没有笔记 -->
        <div v-else-if="!selectedNote" class="empty-state">
          <div class="empty-icon">📝</div>
          <h2 class="empty-title">欢迎使用 AI 笔记应用</h2>
          <p class="empty-description">点击左侧的"新建笔记"按钮开始创建您的第一条笔记</p>
        </div>

        <!-- 笔记详情 -->
        <NoteDetail
          v-else
          :note="selectedNote"
          @note-update="handleNoteUpdate"
          @ai-trigger="handleAITrigger"
        />
      </main>
    </div>

    <!-- AI 模态框 -->
    <AIModal
      :visible="showAIModal"
      :stream-content="aiStreamContent"
      :is-streaming="isAIStreaming"
      @accept="handleAIAccept"
      @reject="handleAIReject"
    />

    <!-- 配置模态框 -->
    <ConfigModal
      :visible="showConfigModal"
      :initial-config="appConfig || undefined"
      @save="handleConfigSave"
      @cancel="handleConfigCancel"
    />
  </div>
</template>

<style scoped>
/**
 * App 主应用样式
 * 使用 Scoped CSS 确保样式隔离
 */

/* 全局重置 */
* {
  box-sizing: border-box;
}

/* 应用容器 */
.app {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #f5f5f5;
}

/* 应用头部 */
.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.875rem 1.5rem;
  max-width: 100%;
}

.app-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: white;
}

.title-icon {
  font-size: 1.5rem;
  line-height: 1;
}

.btn-settings {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background-color: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 44px;
}

.btn-settings:hover {
  background-color: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.5);
  transform: translateY(-1px);
}

.btn-settings:active {
  transform: translateY(0);
}

.settings-icon {
  font-size: 1.125rem;
  line-height: 1;
}

.settings-text {
  line-height: 1;
}

/* 错误提示横幅 */
.error-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
  background-color: #ffebee;
  border-bottom: 2px solid #f44336;
  color: #c62828;
  font-size: 0.9375rem;
  animation: slide-down 0.3s ease-out;
}

.error-icon {
  font-size: 1.25rem;
  line-height: 1;
}

.error-text {
  flex: 1;
}

.error-close {
  background: transparent;
  border: none;
  color: #c62828;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.error-close:hover {
  background-color: rgba(198, 40, 40, 0.1);
}

/* 主内容容器 */
.app-container {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 侧边栏（笔记列表） */
.app-sidebar {
  width: 320px;
  flex-shrink: 0;
  overflow: hidden;
  background-color: #ffffff;
  border-right: 1px solid #e0e0e0;
}

/* 主内容区域（笔记详情） */
.app-main {
  flex: 1;
  overflow: hidden;
  background-color: #ffffff;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 1rem;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e0e0e0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  margin: 0;
  color: #666666;
  font-size: 1rem;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2rem;
  text-align: center;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

.empty-title {
  margin: 0 0 0.75rem 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: #333333;
}

.empty-description {
  margin: 0;
  font-size: 1rem;
  color: #666666;
  max-width: 400px;
}

/* 动画定义 */

/* 错误横幅滑入动画 */
@keyframes slide-down {
  from {
    transform: translateY(-100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* 加载旋转动画 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 响应式设计 - 移动端（375px ~ 768px）*/
/* 验证需求：7.2, 7.3, 7.4 */
@media (max-width: 768px) {
  .header-content {
    padding: 0.75rem 1rem;
  }

  .app-title {
    font-size: 1.125rem;
  }

  .title-icon {
    font-size: 1.25rem;
  }

  .btn-settings {
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
  }

  .settings-text {
    display: none; /* 移动端只显示图标 */
  }

  .app-container {
    flex-direction: column;
  }

  .app-sidebar {
    width: 100%;
    height: 40%;
    border-right: none;
    border-bottom: 1px solid #e0e0e0;
  }

  .app-main {
    height: 60%;
  }

  .error-banner {
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
  }

  /* 确保错误关闭按钮在移动端有足够的点击区域（需求 7.4） */
  .error-close {
    min-width: 44px;
    min-height: 44px;
    padding: 0.5rem;
  }

  .empty-icon {
    font-size: 3rem;
  }

  .empty-title {
    font-size: 1.25rem;
  }

  .empty-description {
    font-size: 0.9375rem;
  }
}

/* 小屏幕移动设备（375px ~ 420px）*/
/* 验证需求：7.2 */
@media (max-width: 420px) {
  .header-content {
    padding: 0.625rem 0.875rem;
  }

  .app-title {
    font-size: 1rem;
  }

  .title-icon {
    font-size: 1.125rem;
  }

  .btn-settings {
    padding: 0.5rem;
    min-width: 44px;
  }

  .error-banner {
    padding: 0.625rem 0.875rem;
    font-size: 0.8125rem;
  }

  .empty-icon {
    font-size: 2.5rem;
  }

  .empty-title {
    font-size: 1.125rem;
  }

  .empty-description {
    font-size: 0.875rem;
    padding: 0 1rem;
  }

  .loading-spinner {
    width: 40px;
    height: 40px;
  }

  .loading-text {
    font-size: 0.9375rem;
  }
}

/* 平板设备（769px ~ 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 769px) and (max-width: 1024px) {
  .header-content {
    padding: 0.875rem 1.25rem;
  }

  .app-sidebar {
    width: 280px;
  }
}

/* 桌面端（> 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 1025px) {
  .header-content {
    padding: 1rem 1.75rem;
  }

  .app-title {
    font-size: 1.375rem;
  }

  .title-icon {
    font-size: 1.625rem;
  }

  .btn-settings {
    padding: 0.625rem 1.125rem;
    font-size: 1rem;
  }

  .app-sidebar {
    width: 360px;
  }
}

/* 大屏幕桌面端（> 1440px）*/
/* 验证需求：7.1 */
@media (min-width: 1441px) {
  .header-content {
    padding: 1.125rem 2rem;
  }

  .app-title {
    font-size: 1.5rem;
  }

  .title-icon {
    font-size: 1.75rem;
  }

  .btn-settings {
    padding: 0.75rem 1.25rem;
    font-size: 1.0625rem;
  }

  .app-sidebar {
    width: 400px;
  }

  .empty-icon {
    font-size: 5rem;
  }

  .empty-title {
    font-size: 1.75rem;
  }

  .empty-description {
    font-size: 1.125rem;
  }
}

/* 减少动画（用户偏好设置） */
@media (prefers-reduced-motion: reduce) {
  .error-banner,
  .loading-spinner {
    animation: none;
  }
}
</style>
