<script setup lang="ts">
/**
 * NoteDetail 组件
 * 显示和编辑笔记详情，支持文本选择检测和 AI 处理
 * 
 * 功能：
 * - 显示和编辑笔记标题
 * - 显示和编辑笔记内容
 * - 检测用户选中的文本
 * - 触发 AI 处理功能
 * - 实时更新笔记数据
 * 
 * 验证需求：1.2, 1.3, 3.1, 3.4, 9.1, 9.2, 15.2, 15.6
 */

import { ref, watch } from 'vue';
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
  /** AI 处理触发事件，可选参数为选中的文本 */
  (e: 'ai-trigger', selectedText?: string): void;
}

// 定义 props 和 emits
const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 本地编辑状态
const localTitle = ref(props.note.title);
const localContent = ref(props.note.content);

// 内容编辑器的引用
const contentTextarea = ref<HTMLTextAreaElement | null>(null);

// 当前选中的文本
const selectedText = ref<string>('');

/**
 * 监听 props.note 的变化，更新本地状态
 * 当切换到不同的笔记时，需要更新编辑器内容
 */
watch(() => props.note, (newNote: Note) => {
  localTitle.value = newNote.title;
  localContent.value = newNote.content;
  selectedText.value = '';
}, { immediate: true });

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
 * 检测用户在内容编辑器中选中的文本
 */
const handleTextSelection = () => {
  if (!contentTextarea.value) {
    selectedText.value = '';
    return;
  }

  const textarea = contentTextarea.value;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;

  // 如果有选中文本（起始位置不等于结束位置）
  if (start !== end) {
    selectedText.value = localContent.value.substring(start, end);
  } else {
    selectedText.value = '';
  }
};

/**
 * 处理 AI 处理按钮点击
 * 根据是否有选中文本，触发不同的 AI 处理逻辑
 */
const handleAITrigger = () => {
  // 先更新选中文本状态
  handleTextSelection();

  // 如果有选中文本，传递选中的文本；否则不传参数（处理整篇笔记）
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
    <!-- 头部：AI 处理按钮和时间信息 -->
    <div class="note-detail-header">
      <div class="note-info">
        <span class="note-time">
          最后编辑：{{ formatDateTime(note.updatedAt) }}
        </span>
      </div>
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

      <!-- 内容编辑器 -->
      <textarea
        ref="contentTextarea"
        v-model="localContent"
        class="note-content-textarea"
        placeholder="开始写笔记..."
        @input="handleContentChange"
        @select="handleTextSelection"
        @mouseup="handleTextSelection"
        @keyup="handleTextSelection"
        aria-label="笔记内容"
      ></textarea>
    </div>

    <!-- 提示信息 -->
    <div v-if="selectedText" class="selection-hint">
      已选中 {{ selectedText.length }} 个字符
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
}

/* 标题输入框样式 */
.note-title-input {
  width: 100%;
  padding: 0.75rem 0;
  margin-bottom: 1rem;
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

/* 选中文本提示 */
.selection-hint {
  padding: 0.5rem 1.5rem;
  background-color: #e8f5e9;
  border-top: 1px solid #c8e6c9;
  font-size: 0.8125rem;
  color: #4CAF50;
  text-align: center;
}

/* 响应式设计 - 移动端（375px ~ 768px）*/
/* 验证需求：7.2, 7.3, 7.4 */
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

  .btn-ai-trigger {
    width: 100%;
    justify-content: center;
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    /* 确保移动端点击区域足够大（需求 7.4：最小 44x44px） */
    min-height: 44px;
  }

  .note-detail-content {
    padding: 1rem;
  }

  .note-title-input {
    font-size: 1.25rem;
    padding: 0.625rem 0;
  }

  .note-content-textarea {
    font-size: 0.9375rem;
    padding: 0.625rem 0;
  }

  .selection-hint {
    padding: 0.5rem 1rem;
    font-size: 0.75rem;
  }
}

/* 小屏幕移动设备（375px ~ 420px）*/
/* 验证需求：7.2 */
@media (max-width: 420px) {
  .note-detail-header {
    padding: 0.75rem 0.875rem;
    gap: 0.625rem;
  }

  .note-time {
    font-size: 0.6875rem;
  }

  .btn-ai-trigger {
    padding: 0.625rem 0.875rem;
    font-size: 0.8125rem;
    min-height: 44px;
  }

  .ai-icon {
    font-size: 1rem;
  }

  .note-detail-content {
    padding: 0.875rem;
  }

  .note-title-input {
    font-size: 1.125rem;
    padding: 0.5rem 0;
    margin-bottom: 0.75rem;
  }

  .note-content-textarea {
    font-size: 0.875rem;
    padding: 0.5rem 0;
    line-height: 1.5;
  }

  .selection-hint {
    padding: 0.5rem 0.875rem;
    font-size: 0.6875rem;
  }
}

/* 平板设备（769px ~ 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 769px) and (max-width: 1024px) {
  .note-detail-header {
    padding: 1rem 1.25rem;
  }

  .note-detail-content {
    padding: 1.25rem;
  }

  .btn-ai-trigger {
    padding: 0.625rem 1.125rem;
  }
}

/* 桌面端（> 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 1025px) {
  .note-detail-header {
    padding: 1.125rem 1.625rem;
  }

  .note-detail-content {
    padding: 1.625rem;
  }

  .note-title-input {
    font-size: 1.625rem;
    padding: 0.875rem 0;
    margin-bottom: 1.25rem;
  }

  .note-content-textarea {
    font-size: 1.0625rem;
    padding: 0.875rem 0;
    line-height: 1.7;
  }

  .btn-ai-trigger {
    padding: 0.75rem 1.375rem;
    font-size: 1rem;
  }
}

/* 大屏幕桌面端（> 1440px）*/
/* 验证需求：7.1 */
@media (min-width: 1441px) {
  .note-detail-header {
    padding: 1.25rem 2rem;
  }

  .note-detail-content {
    padding: 2rem;
  }

  .note-title-input {
    font-size: 1.75rem;
    padding: 1rem 0;
    margin-bottom: 1.5rem;
  }

  .note-content-textarea {
    font-size: 1.125rem;
    padding: 1rem 0;
    line-height: 1.8;
  }

  .btn-ai-trigger {
    padding: 0.875rem 1.5rem;
    font-size: 1.0625rem;
  }

  .ai-icon {
    font-size: 1.25rem;
  }
}

/* 滚动条样式（可选） */
.note-content-textarea::-webkit-scrollbar {
  width: 8px;
}

.note-content-textarea::-webkit-scrollbar-track {
  background: transparent;
}

.note-content-textarea::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 4px;
}

.note-content-textarea::-webkit-scrollbar-thumb:hover {
  background: #999999;
}
</style>
