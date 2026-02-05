<script setup lang="ts">
/**
 * NoteDetail 组件
 * 显示和编辑笔记详情,支持文本选择检测、AI 处理、Markdown 渲染和分类选择
 * 
 * 功能:
 * - 显示和编辑笔记标题
 * - 显示和编辑笔记内容
 * - Markdown 预览模式
 * - 编辑/预览模式切换
 * - 检测用户选中的文本
 * - 触发 AI 处理功能
 * - 实时更新笔记数据（带防抖优化）
 * - 实时协作：光标位置同步
 * - 分类选择
 * 
 * 验证需求:1.2, 1.3, 3.1, 3.4, 9.1, 9.2, 11.4, 15.2, 15.6
 */

import { ref, watch, computed, onUnmounted } from 'vue';
import { marked } from 'marked';
import type { Note, TagConfig } from '../types/note';
import type { CollaborationUser } from '../services/RealtimeService';
import CategorySelector from './CategorySelector.vue';
import TagSelector from './TagSelector.vue';

/**
 * 节流函数
 * @param fn 要节流的函数
 * @param delay 延迟时间（毫秒）
 * @returns 节流后的函数
 */
function throttle<T extends (...args: any[]) => any>(fn: T, delay: number): (...args: Parameters<T>) => void {
  let lastCall = 0;
  
  return function(this: any, ...args: Parameters<T>) {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      fn.apply(this, args);
    }
  };
}

/**
 * 防抖函数
 * @param fn 要防抖的函数
 * @param delay 延迟时间（毫秒）
 * @returns 防抖后的函数
 */
function debounce<T extends (...args: any[]) => any>(fn: T, delay: number): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  
  return function(this: any, ...args: Parameters<T>) {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => {
      fn.apply(this, args);
      timeoutId = null;
    }, delay);
  };
}

/**
 * Props 接口
 */
interface Props {
  /** 当前笔记对象 */
  note: Note;
  /** 协作用户列表（包含光标位置） */
  collaborators?: CollaborationUser[];
  /** 所有分类列表 */
  categories?: string[];
  /** 所有标签配置 */
  tags?: TagConfig[];
}

/**
 * Emits 接口
 */
interface Emits {
  /** 笔记更新事件 */
  (e: 'note-update', note: Note): void;
  /** AI 处理触发事件,可选参数为选中的文本 */
  (e: 'ai-trigger', selectedText?: string): void;
  /** 光标位置更新事件 */
  (e: 'cursor-update', position: number): void;
  /** 标签变更事件 */
  (e: 'tags-change', tags: string[]): void;
  /** 创建新标签事件 */
  (e: 'tag-create', tagName: string): void;
}

// 定义 props 和 emits
const props = withDefaults(defineProps<Props>(), {
  categories: () => [],
  tags: () => []
});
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

// 保存选区位置
const selectionStart = ref<number>(0);
const selectionEnd = ref<number>(0);

// AI 工具栏展开状态
const isAIToolbarExpanded = ref(false);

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
}, { immediate: true });

/**
 * 切换编辑/预览模式
 */
const toggleMode = () => {
  isEditMode.value = !isEditMode.value;
  selectedText.value = ''; // 切换模式时清除选中文本
};

/**
 * 触发笔记更新事件（实际更新函数）
 */
const emitNoteUpdate = () => {
  const updatedNote: Note = {
    ...props.note,
    title: localTitle.value,
    content: localContent.value,
    updatedAt: Date.now()
  };
  emit('note-update', updatedNote);
};

/**
 * 防抖后的更新函数（500ms 延迟）
 */
const debouncedUpdate = debounce(emitNoteUpdate, 500);

/**
 * 处理标题变化
 * 使用防抖优化，避免频繁更新
 */
const handleTitleChange = () => {
  debouncedUpdate();
};

/**
 * 处理内容变化
 * 使用防抖优化，避免频繁更新
 */
const handleContentChange = () => {
  debouncedUpdate();
  
  // 同时更新光标位置
  handleCursorMove();
};

/**
 * 处理光标移动（节流优化，200ms）
 */
const handleCursorMove = throttle(() => {
  if (!contentTextarea.value) return;
  
  const position = contentTextarea.value.selectionStart;
  emit('cursor-update', position);
}, 200);

/**
 * 计算光标在编辑器中的位置（精确版本）
 */
const getCursorPosition = (position: number) => {
  if (!contentTextarea.value) {
    return { top: 0, left: 0 };
  }
  
  const textarea = contentTextarea.value;
  const text = localContent.value.substring(0, position);
  const lines = text.split('\n');
  const lineNumber = lines.length - 1;
  const currentLineText = lines[lines.length - 1];
  
  // 获取 textarea 的样式
  const style = window.getComputedStyle(textarea);
  const lineHeight = parseFloat(style.lineHeight) || 24;
  const paddingTop = parseFloat(style.paddingTop) || 0;
  const paddingLeft = parseFloat(style.paddingLeft) || 0;
  
  // 计算垂直位置
  const top = lineNumber * lineHeight + paddingTop;
  
  // 使用 Canvas 精确测量文本宽度
  let left = paddingLeft;
  if (currentLineText && currentLineText.length > 0) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (context) {
      // 设置与 textarea 相同的字体
      const fontSize = style.fontSize;
      const fontFamily = style.fontFamily;
      const fontWeight = style.fontWeight;
      context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      
      // 测量当前行到光标位置的文本宽度
      const metrics = context.measureText(currentLineText);
      left += metrics.width;
    }
  }
  
  return { top, left };
};

/**
 * 判断光标标签应该显示在上方还是下方
 */
const getCursorLabelPosition = (cursorTop: number) => {
  // 如果光标距离顶部小于 30px，标签显示在下方
  return cursorTop < 30 ? 'bottom' : 'top';
};

/**
 * 获取当前笔记的协作者（正在编辑此笔记的用户）
 */
const currentNoteCollaborators = computed(() => {
  if (!props.collaborators) return [];
  
  return props.collaborators.filter(user => 
    user.currentNoteId === props.note.id && 
    user.cursorPosition !== undefined
  );
});

/**
 * 处理文本选择
 * 检测用户在内容编辑器中选中的文本，并保存选区位置
 */
const handleTextSelection = () => {
  if (!contentTextarea.value) {
    selectedText.value = '';
    selectionStart.value = 0;
    selectionEnd.value = 0;
    return;
  }

  const textarea = contentTextarea.value;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;

  // 保存选区位置
  selectionStart.value = start;
  selectionEnd.value = end;

  // 如果有选中文本(起始位置不等于结束位置)
  if (start !== end) {
    selectedText.value = localContent.value.substring(start, end);
  } else {
    selectedText.value = '';
  }
};

/**
 * 处理快捷操作
 * @param action 操作类型：'expand'(扩展)、'polish'(润色)、'summarize'(总结)
 */
const handleQuickAction = (action: 'expand' | 'polish' | 'summarize') => {
  // 使用保存的选中文本，如果没有则使用整篇内容
  const textToProcess = selectedText.value.trim() || localContent.value;
  
  if (!textToProcess) return;
  
  // 根据操作类型构建提示词
  let prompt = '';
  switch (action) {
    case 'expand':
      prompt = `请扩展以下内容，添加更多细节、例子和解释，使内容更加丰富：\n\n${textToProcess}`;
      break;
    case 'polish':
      prompt = `请润色以下内容，使其更加流畅、专业和易读，保持原意不变：\n\n${textToProcess}`;
      break;
    case 'summarize':
      prompt = `请总结以下内容，提取核心要点，使其简洁明了：\n\n${textToProcess}`;
      break;
  }
  
  // 触发 AI 处理，传递构建好的提示词
  emit('ai-trigger', prompt);
  
  // 收起工具栏
  isAIToolbarExpanded.value = false;
  
  // 恢复 textarea 的焦点和选区
  restoreSelection();
};

/**
 * 恢复 textarea 的选区
 */
const restoreSelection = () => {
  if (!contentTextarea.value) return;
  
  // 恢复焦点
  contentTextarea.value.focus();
  
  // 恢复选区
  if (selectionStart.value !== selectionEnd.value) {
    contentTextarea.value.setSelectionRange(selectionStart.value, selectionEnd.value);
  }
};

/**
 * 处理 AI 处理按钮点击
 * 切换工具栏展开/收起状态
 */
const handleAITrigger = () => {
  isAIToolbarExpanded.value = !isAIToolbarExpanded.value;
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

/**
 * 处理分类变化
 */
const handleCategoryChange = (category: string | undefined) => {
  const updatedNote: Note = {
    ...props.note,
    category,
    updatedAt: Date.now()
  };
  emit('note-update', updatedNote);
};

/**
 * 组件卸载时清理防抖定时器
 */
onUnmounted(() => {
  // 组件卸载时立即保存未保存的更改
  emitNoteUpdate();
});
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
        <div class="metadata-row">
          <!-- 分类选择器 -->
          <CategorySelector
            :categories="categories"
            :selected-category="note.category"
            @category-change="handleCategoryChange"
          />
          
          <!-- 标签选择器 -->
          <TagSelector
            :tags="tags"
            :selected-tags="note.tags || []"
            @tags-change="(newTags) => emit('tags-change', newTags)"
            @tag-create="(tagName) => emit('tag-create', tagName)"
          />
        </div>
        
        <div class="action-buttons">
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
        
        <!-- AI 工具栏容器 -->
        <div class="ai-toolbar-container">
          <button 
            class="btn-ai-trigger"
            @click="handleAITrigger"
            @mousedown.prevent
            :class="{ 'expanded': isAIToolbarExpanded }"
            title="针对整篇文章/选中文本"
            aria-label="AI 工具"
          >
            <span class="ai-icon">✨</span>
            <span class="btn-text">AI 工具</span>
            <span class="expand-icon" :class="{ 'rotated': isAIToolbarExpanded }">▼</span>
          </button>
          <!-- 展开的快捷操作按钮组 -->
          <Transition name="toolbar-expand">
            <div v-if="isAIToolbarExpanded" class="ai-actions-group">
              <button
                class="btn-quick-action"
                @click="handleQuickAction('expand')"
                @mousedown.prevent
                title="扩展内容"
                aria-label="扩展"
              >
                <span class="action-icon">📝</span>
                <span class="btn-text">扩展</span>
              </button>
              <button
                class="btn-quick-action"
                @click="handleQuickAction('polish')"
                @mousedown.prevent
                title="润色内容"
                aria-label="润色"
              >
                <span class="action-icon">✨</span>
                <span class="btn-text">润色</span>
              </button>
              <button
                class="btn-quick-action"
                @click="handleQuickAction('summarize')"
                @mousedown.prevent
                title="总结内容"
                aria-label="总结"
              >
                <span class="action-icon">📋</span>
                <span class="btn-text">总结</span>
              </button>
            </div>
          </Transition>
        </div>
        </div>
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
      <div v-if="isEditMode" class="editor-container">
        <textarea
          ref="contentTextarea"
          v-model="localContent"
          class="note-content-textarea"
          placeholder="开始写笔记...支持 Markdown 语法"
          @input="handleContentChange"
          @mouseup="handleTextSelection"
          @keyup="handleTextSelection"
          @click="handleCursorMove"
          aria-label="笔记内容"
        ></textarea>

        <!-- 其他用户的光标 -->
        <div
          v-for="user in currentNoteCollaborators"
          :key="user.id"
          class="remote-cursor"
          :class="{ 'label-bottom': getCursorLabelPosition(getCursorPosition(user.cursorPosition!).top) === 'bottom' }"
          :style="{
            top: getCursorPosition(user.cursorPosition!).top + 'px',
            left: getCursorPosition(user.cursorPosition!).left + 'px',
            borderColor: user.color
          }"
        >
          <span class="cursor-label" :style="{ backgroundColor: user.color }">
            {{ user.name }}
          </span>
        </div>
      </div>

      <!-- 预览模式:Markdown 渲染 -->
      <div
        v-else
        class="note-content-preview markdown-body"
        v-html="renderedMarkdown"
      ></div>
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
  flex-direction: row;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: wrap;
}

.metadata-row {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: nowrap;
}

.action-buttons {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  flex-wrap: nowrap;
}

/* AI 工具栏容器 */
.ai-toolbar-container {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

/* AI 快捷操作按钮组 - 使用绝对定位，不影响布局 */
.ai-actions-group {
  position: absolute;
  top: 100%;
  right: -4px;
  margin-top: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.5rem;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.95) 0%, rgba(118, 75, 162, 0.95) 100%);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
  z-index: 100;
  min-width: 140px;
  align-items: center;
}

/* 工具栏展开/收起动画 */
.toolbar-expand-enter-active,
.toolbar-expand-leave-active {
  transition: all 0.3s ease;
  transform-origin: top right;
}

.toolbar-expand-enter-from {
  opacity: 0;
  transform: translateY(-10px) scale(0.9);
}

.toolbar-expand-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.9);
}

/* 快捷操作按钮样式 */
.btn-quick-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 0.625rem 0;
  background: rgba(255, 255, 255, 0.95);
  color: #667eea;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  width: 140px !important;
  min-width: 140px !important;
  max-width: 140px !important;
  text-align: center;
}

.btn-quick-action:hover {
  background: #ffffff;
  color: #5568d3;
  transform: scale(1.02);
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.15);
}

.btn-quick-action:active {
  transform: scale(1);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.action-icon {
  font-size: 1rem;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  min-width: 1.25rem;
  max-width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  overflow: hidden;
  margin-right: 0.5rem;
}

.btn-quick-action .btn-text {
  flex: 0 0 auto;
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
  padding: 0.625rem 1rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: 1px solid transparent; /* 添加透明边框保持一致的盒模型 */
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

.btn-ai-trigger.expanded {
  box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
}

.ai-icon {
  font-size: 1rem; /* 改为与其他图标一致的大小 */
  line-height: 1;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 展开图标 */
.expand-icon {
  font-size: 0.75rem;
  transition: transform 0.3s ease;
  margin-left: 0.25rem;
}

.expand-icon.rotated {
  transform: rotate(180deg);
}

/* 编辑区域样式 */
.note-detail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
  overflow: hidden;
  position: relative; /* 为浮动工具栏和光标提供定位上下文 */
}

/* 编辑器容器 */
.editor-container {
  flex: 1;
  position: relative;
  width: 100%;
  overflow: hidden;
}

/* 内容编辑器样式 */
.note-content-textarea {
  flex: 1;
  width: 100%;
  height: 100%;
  padding: 0.75rem 0;
  font-size: 1rem;
  line-height: 1.6;
  color: #333333;
  border: none;
  outline: none;
  background-color: transparent;
  resize: none;
  font-family: inherit;
  position: relative;
  z-index: 1;
}

/* 远程光标样式 */
.remote-cursor {
  position: absolute;
  width: 2px;
  height: 20px;
  background-color: transparent;
  border-left: 2px solid;
  pointer-events: none;
  z-index: 10;
  transition: all 0.1s ease;
  transform: translateY(4px); /* 向下偏移，与文字基线对齐 */
}

.cursor-label {
  position: absolute;
  top: -26px; /* 默认显示在上方 */
  left: 0;
  padding: 2px 6px;
  font-size: 0.75rem;
  color: white;
  border-radius: 4px;
  white-space: nowrap;
  font-weight: 500;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: top 0.2s ease;
}

/* 当光标靠近顶部时，标签显示在下方 */
.remote-cursor.label-bottom .cursor-label {
  top: 22px; /* 显示在光标下方 */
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
  user-select: none;
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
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
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }

  .metadata-row {
    width: 100%;
    flex-direction: row;
    justify-content: flex-start;
    align-items: flex-start;
    gap: 0.5rem;
  }

  /* 移动端：分类和标签选择器各占一半空间 */
  .metadata-row > * {
    flex: 1;
    min-width: 0;
  }

  .action-buttons {
    width: 100%;
    flex-direction: row;
    gap: 0.5rem;
  }

  .btn-mode-toggle {
    flex: 1;
    justify-content: center;
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    min-height: 44px;
  }

  /* 移动端：AI 工具栏容器 */
  .ai-toolbar-container {
    flex: 1;
    width: auto;
    align-items: stretch;
  }

  .btn-ai-trigger {
    width: 100%;
    justify-content: center;
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    min-height: 44px;
  }

  /* 移动端：AI 快捷操作按钮组 - 横向排列 */
  .ai-actions-group {
    position: absolute;
    right: auto;
    left: 50%;
    transform: translateX(-50%);
    flex-direction: row;
    width: auto;
    margin: 0.5rem 0 0 0;
    min-width: auto;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem;
  }

  .btn-quick-action {
    width: auto !important;
    min-width: auto !important;
    max-width: none !important;
    justify-content: center;
    padding: 0.625rem 0.75rem;
    font-size: 0.8125rem;
    min-height: 44px;
    flex: 0 0 auto;
  }
  
  .action-icon {
    margin-right: 0.375rem;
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

  .metadata-row {
    gap: 0.5rem;
  }

  .action-buttons {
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
    padding: 0.625rem 1rem;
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
    padding: 0.75rem 1.125rem;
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
    padding: 0.875rem 1.25rem;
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
