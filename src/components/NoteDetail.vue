<script setup lang="ts">
/**
 * NoteDetail 组件
 * 显示和编辑笔记详情,支持文本选择检测、AI 处理和 Markdown 渲染
 * 
 * 功能:
 * - 显示和编辑笔记标题
 * - 显示和编辑笔记内容
 * - Markdown 预览模式
 * - 编辑/预览模式切换
 * - 检测用户选中的文本
 * - 触发 AI 处理功能
 * - 实时更新笔记数据
 * 
 * 验证需求:1.2, 1.3, 3.1, 3.4, 9.1, 9.2, 15.2, 15.6
 */

import { ref, watch, computed } from 'vue';
import { marked } from 'marked';
import type { Note } from '../types/note';

/**
 * Props 接口
 */
interface Props {
  /** 当前笔记对象 */
  note: Note;
}

/**
 * Emits 接口
 */
interface Emits {
  /** 笔记更新事件 */
  (e: 'note-update', note: Note): void;
  /** AI 处理触发事件,可选参数为选中的文本 */
  (e: 'ai-trigger', selectedText?: string): void;
}

// 定义 props 和 emits
const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 本地编辑状态
const localTitle = ref(props.note.title);
const localContent = ref(props.note.content);

// 编辑模式:true 为编辑模式,false 为预览模式
const isEditMode = ref(true);

// 内容编辑器的引用
const contentTextarea = ref<HTMLTextAreaElement | null>(null);

// 当前选中的文本
const selectedText = ref<string>('');

// 浮动工具栏的显示状态
const showFloatingToolbar = ref(false);

// 配置 marked 选项
marked.setOptions({
  breaks: true, // 支持 GitHub 风格的换行
  gfm: true, // 启用 GitHub Flavored Markdown
});

/**
 * 计算渲染后的 Markdown HTML
 */
const renderedMarkdown = computed(() => {
  try {
    return marked(localContent.value || '');
  } catch (error) {
    console.error('Markdown 渲染错误:', error);
    return '<p>Markdown 渲染失败</p>';
  }
});

/**
 * 监听 props.note 的变化,更新本地状态
 * 当切换到不同的笔记时,需要更新编辑器内容
 */
watch(() => props.note, (newNote: Note) => {
  localTitle.value = newNote.title;
  localContent.value = newNote.content;
  selectedText.value = '';
  showFloatingToolbar.value = false;
}, { immediate: true });

/**
 * 切换编辑/预览模式
 */
const toggleMode = () => {
  isEditMode.value = !isEditMode.value;
  selectedText.value = ''; // 切换模式时清除选中文本
  showFloatingToolbar.value = false;
};

/**
 * 处理标题变化
 * 实时更新笔记数据
 */
const handleTitleChange = () => {
  const updatedNote: Note = {
    ...props.note,
    title: localTitle.value,
    updatedAt: Date.now()
  };
  emit('note-update', updatedNote);
};

/**
 * 处理内容变化
 * 实时更新笔记数据
 */
const handleContentChange = () => {
  const updatedNote: Note = {
    ...props.note,
    content: localContent.value,
    updatedAt: Date.now()
  };
  emit('note-update', updatedNote);
};

/**
 * 处理文本选择
 * 检测用户在内容编辑器中选中的文本，并显示浮动工具栏
 */
const handleTextSelection = () => {
  if (!contentTextarea.value) {
    selectedText.value = '';
    showFloatingToolbar.value = false;
    return;
  }

  const textarea = contentTextarea.value;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;

  // 如果有选中文本(起始位置不等于结束位置)
  if (start !== end) {
    selectedText.value = localContent.value.substring(start, end);
    showFloatingToolbar.value = true;
  } else {
    selectedText.value = '';
    showFloatingToolbar.value = false;
  }
};

/**
 * 处理快捷操作
 * @param action 操作类型：'expand'(扩展)、'polish'(润色)、'summarize'(总结)
 */
const handleQuickAction = (action: 'expand' | 'polish' | 'summarize') => {
  if (!selectedText.value.trim()) return;
  
  // 保存原始选中文本
  const originalText = selectedText.value;
  
  // 根据操作类型构建提示词
  // 注意：这里直接传递完整的提示词给 AI 服务
  let prompt = '';
  switch (action) {
    case 'expand':
      prompt = `请扩展以下内容，添加更多细节、例子和解释，使内容更加丰富：\n\n${originalText}`;
      break;
    case 'polish':
      prompt = `请润色以下内容，使其更加流畅、专业和易读，保持原意不变：\n\n${originalText}`;
      break;
    case 'summarize':
      prompt = `请总结以下内容，提取核心要点，使其简洁明了：\n\n${originalText}`;
      break;
  }
  
  // 触发 AI 处理，传递构建好的提示词
  // 注意：这里传递的是完整提示词，但 App.vue 需要知道原始选中文本用于替换
  emit('ai-trigger', prompt);
  
  // 隐藏工具栏
  showFloatingToolbar.value = false;
  // 不要立即清空 selectedText，让 App.vue 能够获取到它进行替换
  // selectedText.value = '';
};

/**
 * 处理 AI 处理按钮点击
 * 根据是否有选中文本,触发不同的 AI 处理逻辑
 */
const handleAITrigger = () => {
  // 先更新选中文本状态
  handleTextSelection();

  // 如果有选中文本,传递选中的文本;否则不传参数(处理整篇笔记)
  if (selectedText.value.trim()) {
    emit('ai-trigger', selectedText.value);
  } else {
    emit('ai-trigger');
  }
};

/**
 * 格式化日期时间
 * @param timestamp 时间戳
 * @returns 格式化的日期时间字符串
 */
const formatDateTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};
</script>

<template>
  <div class="note-detail">
    <!-- 头部:AI 处理按钮、模式切换和时间信息 -->
    <div class="note-detail-header">
      <div class="note-info">
        <span class="note-time">
          最后编辑:{{ formatDateTime(note.updatedAt) }}
        </span>
      </div>
      <div class="header-actions">
        <button 
          class="btn-mode-toggle"
          @click="toggleMode"
          :title="isEditMode ? '切换到预览模式' : '切换到编辑模式'"
          aria-label="切换模式"
        >
          <svg v-if="isEditMode" class="mode-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" stroke="currentColor" stroke-width="2"/>
            <path d="M12 5C7 5 2.73 8.11 1 12.5C2.73 16.89 7 20 12 20C17 20 21.27 16.89 23 12.5C21.27 8.11 17 5 12 5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <svg v-else class="mode-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M11 4H4C3.44772 4 3 4.44772 3 5V19C3 19.5523 3.44772 20 4 20H18C18.5523 20 19 19.5523 19 19V12M18.5 2.5C19.3284 1.67157 20.6716 1.67157 21.5 2.5C22.3284 3.32843 22.3284 4.67157 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="btn-text">{{ isEditMode ? '预览' : '编辑' }}</span>
        </button>
        <button 
          class="btn-ai-trigger"
          @click="handleAITrigger"
          :title="selectedText ? '处理选中文本' : '处理整篇笔记'"
          aria-label="AI 处理"
        >
          <span class="ai-icon">✨</span>
          <span class="btn-text">AI 处理</span>
        </button>
      </div>
    </div>

    <!-- 编辑区域 -->
    <div class="note-detail-content">
      <!-- 标题输入框 -->
      <input
        v-model="localTitle"
        type="text"
        class="note-title-input"
        placeholder="笔记标题..."
        @input="handleTitleChange"
        aria-label="笔记标题"
      />

      <!-- 编辑模式:内容编辑器 -->
      <textarea
        v-if="isEditMode"
        ref="contentTextarea"
        v-model="localContent"
        class="note-content-textarea"
        placeholder="开始写笔记...支持 Markdown 语法"
        @input="handleContentChange"
        @mouseup="handleTextSelection"
        @keyup="handleTextSelection"
        aria-label="笔记内容"
      ></textarea>

      <!-- 预览模式:Markdown 渲染 -->
      <div
        v-else
        class="note-content-preview markdown-body"
        v-html="renderedMarkdown"
      ></div>

      <!-- 浮动工具栏 - 固定在编辑区域底部中央 -->
      <Transition name="toolbar-slide">
        <div
          v-if="showFloatingToolbar && isEditMode && selectedText"
          class="floating-toolbar"
        >
          <button
            class="toolbar-btn"
            @click="handleQuickAction('expand')"
            title="扩展选中内容"
          >
            <span class="toolbar-icon">📝</span>
            <span class="toolbar-text">扩展</span>
          </button>
          <button
            class="toolbar-btn"
            @click="handleQuickAction('polish')"
            title="润色选中内容"
          >
            <span class="toolbar-icon">✨</span>
            <span class="toolbar-text">润色</span>
          </button>
          <button
            class="toolbar-btn"
            @click="handleQuickAction('summarize')"
            title="总结选中内容"
          >
            <span class="toolbar-icon">📋</span>
            <span class="toolbar-text">总结</span>
          </button>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
/**
 * NoteDetail 组件样式
 * 使用 Scoped CSS 确保样式隔离
 */

.note-detail {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #ffffff;
}

/* 头部样式 */
.note-detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  background-color: #fafafa;
  border-bottom: 1px solid #e0e0e0;
}

.note-info {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.note-time {
  font-size: 0.8125rem;
  color: #999999;
}

.header-actions {
  display: flex;
  gap: 0.75rem;
  align-items: center;
}

/* 模式切换按钮样式 */
.btn-mode-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background-color: #f5f5f5;
  color: #666666;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-mode-toggle:hover {
  background-color: #eeeeee;
  border-color: #cccccc;
}

.btn-mode-toggle:active {
  background-color: #e0e0e0;
}

.mode-icon {
  width: 18px;
  height: 18px;
}

/* AI 处理按钮样式 */
.btn-ai-trigger {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
}

.btn-ai-trigger:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
}

.btn-ai-trigger:active {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
}

.ai-icon {
  font-size: 1.125rem;
  line-height: 1;
}

/* 编辑区域样式 */
.note-detail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  overflow: hidden;
  position: relative; /* 为浮动工具栏提供定位上下文 */
}

/* 标题输入框样式 */
.note-title-input {
  width: 100%;
  padding: 0.75rem 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: #333333;
  border: none;
  border-bottom: 2px solid transparent;
  outline: none;
  background-color: transparent;
  transition: border-color 0.2s;
}

.note-title-input::placeholder {
  color: #cccccc;
}

.note-title-input:focus {
  border-bottom-color: #667eea;
}

/* 内容编辑器样式 */
.note-content-textarea {
  flex: 1;
  width: 100%;
  padding: 0.75rem 0;
  font-size: 1rem;
  line-height: 1.6;
  color: #333333;
  border: none;
  outline: none;
  background-color: transparent;
  resize: none;
  font-family: inherit;
}

.note-content-textarea::placeholder {
  color: #cccccc;
}

/* Markdown 预览样式 */
.note-content-preview {
  flex: 1;
  width: 100%;
  padding: 0.75rem 0;
  overflow-y: auto;
  font-size: 1rem;
  line-height: 1.6;
  color: #333333;
}

/* Markdown 内容样式 */
.markdown-body :deep(p) {
  margin-top: 0;
  margin-bottom: 1em;
}
.markdown-body :deep(ul),
.markdown-body :deep(ol) {
  margin-top: 0;
  margin-bottom: 1em;
  padding-left: 2em;
  list-style-position: outside;
}

.markdown-body :deep(ul) {
  list-style-type: disc;
}

.markdown-body :deep(ol) {
  list-style-type: decimal;
}

.markdown-body :deep(li) {
  margin-top: 0.25em;
  display: list-item;
}

.markdown-body :deep(li)::marker {
  color: #666666;
}

.markdown-body :deep(blockquote) {
  margin: 0 0 1em 0;
  padding: 0 1em;
  color: #666666;
  border-left: 0.25em solid #e0e0e0;
}

.markdown-body :deep(code) {
  padding: 0.2em 0.4em;
  margin: 0;
  font-size: 85%;
  background-color: rgba(175, 184, 193, 0.2);
  border-radius: 6px;
  font-family: 'Courier New', Courier, monospace;
}

.markdown-body :deep(pre) {
  padding: 1em;
  overflow: auto;
  font-size: 85%;
  line-height: 1.45;
  background-color: #f6f8fa;
  border-radius: 6px;
  margin-bottom: 1em;
}

.markdown-body :deep(pre code) {
  padding: 0;
  margin: 0;
  background-color: transparent;
  border-radius: 0;
}

.markdown-body :deep(a) {
  color: #667eea;
  text-decoration: none;
}

.markdown-body :deep(a:hover) {
  text-decoration: underline;
}

.markdown-body :deep(hr) {
  height: 0.25em;
  padding: 0;
  margin: 1.5em 0;
  background-color: #e0e0e0;
  border: 0;
}

.markdown-body :deep(table) {
  border-spacing: 0;
  border-collapse: collapse;
  margin-bottom: 1em;
  width: 100%;
}

.markdown-body :deep(table th),
.markdown-body :deep(table td) {
  padding: 6px 13px;
  border: 1px solid #e0e0e0;
}

.markdown-body :deep(table th) {
  font-weight: 600;
  background-color: #f6f8fa;
}

.markdown-body :deep(table tr:nth-child(2n)) {
  background-color: #f6f8fa;
}

.markdown-body :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
}

.markdown-body :deep(strong) {
  font-weight: 600;
}

.markdown-body :deep(em) {
  font-style: italic;
}

/* 选中文本提示 */
.selection-hint {
  padding: 0.5rem 1.5rem;
  background-color: #e8f5e9;
  border-top: 1px solid #c8e6c9;
  font-size: 0.8125rem;
  color: #4CAF50;
  text-align: center;
}

/* 浮动工具栏样式 - 固定在编辑区域底部中央 */
.floating-toolbar {
  position: absolute;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.5rem;
  padding: 0.5rem;
  background: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 100;
  pointer-events: auto;
}

/* 工具栏滑入滑出动画 */
.toolbar-slide-enter-active,
.toolbar-slide-leave-active {
  transition: all 0.3s ease;
}

.toolbar-slide-enter-from {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

.toolbar-slide-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translate(-50%, 0) translateY(5px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0) translateY(0);
  }
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.5rem 0.875rem;
  background-color: #f5f5f5;
  color: #333333;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.toolbar-btn:hover {
  background-color: #667eea;
  color: #ffffff;
  border-color: #667eea;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(102, 126, 234, 0.3);
}

.toolbar-btn:active {
  transform: translateY(0);
  box-shadow: 0 1px 3px rgba(102, 126, 234, 0.3);
}

.toolbar-icon {
  font-size: 1rem;
  line-height: 1;
}

.toolbar-text {
  font-size: 0.875rem;
}

/* 响应式设计 - 移动端(375px ~ 768px)*/
/* 验证需求:7.2, 7.3, 7.4 */
@media (max-width: 768px) {
  .note-detail-header {
    padding: 0.875rem 1rem;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
  }

  .note-info {
    width: 100%;
  }

  .note-time {
    font-size: 0.75rem;
  }

  .header-actions {
    width: 100%;
    gap: 0.5rem;
  }

  .btn-mode-toggle,
  .btn-ai-trigger {
    flex: 1;
    justify-content: center;
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    /* 确保移动端点击区域足够大(需求 7.4:最小 44x44px) */
    min-height: 44px;
  }

  .note-detail-content {
    padding: 1rem;
  }

  .note-title-input {
    font-size: 1.25rem;
    padding: 0.625rem 0;
  }

  .note-content-textarea,
  .note-content-preview {
    font-size: 0.9375rem;
    padding: 0.625rem 0;
  }

  .selection-hint {
    padding: 0.5rem 1rem;
    font-size: 0.75rem;
  }

  /* 移动端浮动工具栏样式 */
  .floating-toolbar {
    padding: 0.375rem;
    gap: 0.375rem;
  }

  .toolbar-btn {
    padding: 0.5rem 0.75rem;
    font-size: 0.8125rem;
    min-height: 44px;
  }

  .toolbar-icon {
    font-size: 0.9375rem;
  }

  .toolbar-text {
    font-size: 0.8125rem;
  }

  /* Markdown 预览移动端样式 */
  .markdown-body :deep(h1) {
    font-size: 1.5em;
  }

  .markdown-body :deep(h2) {
    font-size: 1.25em;
  }

  .markdown-body :deep(h3) {
    font-size: 1.125em;
  }
}

/* 小屏幕移动设备(375px ~ 420px)*/
/* 验证需求:7.2 */
@media (max-width: 420px) {
  .note-detail-header {
    padding: 0.75rem 0.875rem;
    gap: 0.625rem;
  }

  .note-time {
    font-size: 0.6875rem;
  }

  .header-actions {
    gap: 0.5rem;
  }

  .btn-mode-toggle,
  .btn-ai-trigger {
    padding: 0.625rem 0.875rem;
    font-size: 0.8125rem;
    min-height: 44px;
  }

  .mode-icon,
  .ai-icon {
    font-size: 1rem;
  }

  .note-detail-content {
    padding: 0.875rem;
  }

  .note-title-input {
    font-size: 1.125rem;
    padding: 0.5rem 0;
  }

  .note-content-textarea,
  .note-content-preview {
    font-size: 0.875rem;
    padding: 0.5rem 0;
    line-height: 1.5;
  }

  .selection-hint {
    padding: 0.5rem 0.875rem;
    font-size: 0.6875rem;
  }
}

/* 平板设备(769px ~ 1024px)*/
/* 验证需求:7.1, 7.3 */
@media (min-width: 769px) and (max-width: 1024px) {
  .note-detail-header {
    padding: 1rem 1.25rem;
  }

  .note-detail-content {
    padding: 0 1.25rem;
  }

  .btn-mode-toggle,
  .btn-ai-trigger {
    padding: 0.625rem 1.125rem;
  }
}

/* 桌面端(> 1024px)*/
/* 验证需求:7.1, 7.3 */
@media (min-width: 1025px) {
  .note-detail-header {
    padding: 1.125rem 1.625rem;
  }

  .note-detail-content {
    padding:0 1.625rem;
  }

  .note-title-input {
    font-size: 1.625rem;
    padding: 0.875rem 0;
  }

  .note-content-textarea,
  .note-content-preview {
    font-size: 1.0625rem;
    padding: 0.875rem 0;
    line-height: 1.7;
  }

  .btn-mode-toggle,
  .btn-ai-trigger {
    padding: 0.75rem 1.375rem;
    font-size: 1rem;
  }
}

/* 大屏幕桌面端(> 1440px)*/
/* 验证需求:7.1 */
@media (min-width: 1441px) {
  .note-detail-header {
    padding: 1.25rem 2rem;
  }

  .note-detail-content {
    padding:0 2rem;
  }

  .note-title-input {
    font-size: 1.75rem;
    padding: 1rem 0;
  }

  .note-content-textarea,
  .note-content-preview {
    font-size: 1.125rem;
    padding: 1rem 0;
    line-height: 1.8;
  }

  .btn-mode-toggle,
  .btn-ai-trigger {
    padding: 0.875rem 1.5rem;
    font-size: 1.0625rem;
  }

  .ai-icon {
    font-size: 1.25rem;
  }
}

/* 滚动条样式(可选) */
.note-content-textarea::-webkit-scrollbar,
.note-content-preview::-webkit-scrollbar {
  width: 8px;
}

.note-content-textarea::-webkit-scrollbar-track,
.note-content-preview::-webkit-scrollbar-track {
  background: transparent;
}

.note-content-textarea::-webkit-scrollbar-thumb,
.note-content-preview::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 4px;
}

.note-content-textarea::-webkit-scrollbar-thumb:hover,
.note-content-preview::-webkit-scrollbar-thumb:hover {
  background: #999999;
}
</style>
