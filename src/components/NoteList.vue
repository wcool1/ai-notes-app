<script setup lang="ts">
/**
 * NoteList 组件
 * 显示笔记列表，支持创建、选择和删除笔记，以及分类筛选
 * 
 * 功能：
 * - 显示所有笔记的列表
 * - 创建新笔记按钮
 * - 选择笔记（高亮显示当前选中的笔记）
 * - 删除笔记按钮
 * - 分类筛选
 * 
 * 验证需求：1.1, 1.2, 1.4, 1.5, 9.1, 9.2, 15.2, 15.6
 */

import type { Note, TagConfig, TagFilterMode } from '../types/note';
import FilterPanel from './FilterPanel.vue';
import TagBadge from './TagBadge.vue';

/**
 * Props 接口
 */
interface Props {
  /** 笔记列表 */
  notes: Note[];
  /** 当前选中的笔记 ID（可选） */
  selectedNoteId?: string;
  /** 所有分类列表 */
  categories?: string[];
  /** 当前选中的分类 */
  selectedCategory?: string | null;
  /** 每个分类的笔记数量 */
  categoryCount?: Record<string, number>;
  /** 未分类笔记数量 */
  uncategorizedCount?: number;
  /** 所有笔记的总数（未筛选） */
  totalCount?: number;
  /** 所有标签配置 */
  tags?: TagConfig[];
  /** 当前选中的标签 */
  selectedTags?: string[];
  /** 标签筛选模式 */
  tagFilterMode?: TagFilterMode;
  /** 每个标签的笔记数量 */
  tagCount?: Record<string, number>;
}

/**
 * Emits 接口
 */
interface Emits {
  /** 选择笔记事件 */
  (e: 'note-select', noteId: string): void;
  /** 创建笔记事件 */
  (e: 'note-create'): void;
  /** 删除笔记事件 */
  (e: 'note-delete', noteId: string): void;
  /** 选择分类事件 */
  (e: 'category-select', category: string | null): void;
  /** 添加分类事件 */
  (e: 'category-add'): void;
  /** 删除分类事件 */
  (e: 'category-delete', category: string): void;
  /** 切换标签选择事件 */
  (e: 'tag-toggle', tag: string): void;
  /** 切换标签筛选模式事件 */
  (e: 'tag-mode-toggle'): void;
  /** 添加标签事件 */
  (e: 'tag-add'): void;
  /** 删除标签事件 */
  (e: 'tag-delete', tag: string): void;
}

// 定义 props 和 emits
const props = withDefaults(defineProps<Props>(), {
  categories: () => [],
  selectedCategory: null,
  categoryCount: () => ({}),
  uncategorizedCount: 0,
  totalCount: 0,
  tags: () => [],
  selectedTags: () => [],
  tagFilterMode: 'OR',
  tagCount: () => ({})
});
const emit = defineEmits<Emits>();

/**
 * 处理笔记选择
 * @param noteId 笔记 ID
 */
const handleNoteSelect = (noteId: string) => {
  emit('note-select', noteId);
};

/**
 * 处理创建笔记
 */
const handleNoteCreate = () => {
  emit('note-create');
};

/**
 * 处理删除笔记
 * @param noteId 笔记 ID
 * @param event 鼠标事件（用于阻止事件冒泡）
 */
const handleNoteDelete = (noteId: string, event: Event) => {
  // 阻止事件冒泡，避免触发笔记选择
  event.stopPropagation();
  
  // 确认删除
  if (confirm('确定要删除这条笔记吗？')) {
    emit('note-delete', noteId);
  }
};

/**
 * 格式化日期
 * @param timestamp 时间戳
 * @returns 格式化的日期字符串
 */
const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  // 小于 1 分钟
  if (diff < 60 * 1000) {
    return '刚刚';
  }
  
  // 小于 1 小时
  if (diff < 60 * 60 * 1000) {
    const minutes = Math.floor(diff / (60 * 1000));
    return `${minutes} 分钟前`;
  }
  
  // 小于 24 小时
  if (diff < 24 * 60 * 60 * 1000) {
    const hours = Math.floor(diff / (60 * 60 * 1000));
    return `${hours} 小时前`;
  }
  
  // 小于 7 天
  if (diff < 7 * 24 * 60 * 60 * 1000) {
    const days = Math.floor(diff / (24 * 60 * 60 * 1000));
    return `${days} 天前`;
  }
  
  // 显示完整日期
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
};

/**
 * 获取标签颜色
 */
const getTagColor = (tagName: string): string => {
  const tag = props.tags.find(t => t.name === tagName);
  return tag?.color || '#4CAF50';
};

/**
 * 获取笔记预览文本
 * @param note 笔记对象
 * @returns 预览文本
 */
const getNotePreview = (note: Note): string => {
  // 如果有标题，显示标题
  if (note.title.trim()) {
    return note.title;
  }
  
  // 如果没有标题但有内容，显示内容的前 50 个字符
  if (note.content.trim()) {
    const preview = note.content.trim().substring(0, 50);
    return preview + (note.content.length > 50 ? '...' : '');
  }
  
  // 如果标题和内容都为空，显示默认文本
  return '空白笔记';
};
</script>

<template>
  <div class="note-list">
    <!-- 头部：标题和创建按钮 -->
    <div class="note-list-header">
      <h2 class="note-list-title">我的笔记</h2>
      <button 
        class="btn-create" 
        @click="handleNoteCreate"
        aria-label="创建新笔记"
      >
        <span class="btn-icon">+</span>
        <span class="btn-text">新建笔记</span>
      </button>
    </div>

    <!-- 筛选面板 -->
    <FilterPanel
      :categories="categories"
      :selected-category="selectedCategory"
      :category-count="categoryCount"
      :uncategorized-count="uncategorizedCount"
      :total-count="totalCount"
      :tags="tags"
      :selected-tags="selectedTags"
      :tag-filter-mode="tagFilterMode"
      :tag-count="tagCount"
      @category-select="emit('category-select', $event)"
      @category-add="emit('category-add')"
      @category-delete="emit('category-delete', $event)"
      @tag-toggle="emit('tag-toggle', $event)"
      @tag-mode-toggle="emit('tag-mode-toggle')"
      @tag-add="emit('tag-add')"
      @tag-delete="emit('tag-delete', $event)"
    />

    <!-- 笔记列表 -->
    <div class="note-list-content">
      <!-- 空状态 -->
      <div v-if="notes.length === 0" class="empty-state">
        <p class="empty-text">还没有笔记</p>
        <p class="empty-hint">点击"新建笔记"开始创建</p>
      </div>

      <!-- 笔记项列表 -->
      <div 
        v-for="note in notes" 
        :key="note.id"
        class="note-item"
        :class="{ 'note-item-selected': note.id === selectedNoteId }"
        @click="handleNoteSelect(note.id)"
        role="button"
        tabindex="0"
        :aria-label="`选择笔记: ${getNotePreview(note)}`"
      >
        <!-- 笔记内容 -->
        <div class="note-item-content">
          <h3 class="note-item-title">{{ getNotePreview(note) }}</h3>
          
          <!-- 分类和标签显示 -->
          <div class="note-metadata">
            <!-- 分类显示 -->
            <div v-if="note.category" class="note-category">
              <span class="category-icon">🏷️</span>
              <span class="category-text">{{ note.category }}</span>
            </div>
            
            <!-- 标签显示 -->
            <div v-if="note.tags && note.tags.length > 0" class="note-tags">
              <TagBadge
                v-for="tag in note.tags.slice(0, 3)"
                :key="tag"
                :tag="tag"
                :color="getTagColor(tag)"
                size="small"
              />
              <span v-if="note.tags.length > 3" class="more-tags">
                +{{ note.tags.length - 3 }}
              </span>
            </div>
          </div>
          
          <p class="note-item-date">{{ formatDate(note.updatedAt) }}</p>
        </div>

        <!-- 删除按钮 -->
        <button 
          class="btn-delete"
          @click="handleNoteDelete(note.id, $event)"
          aria-label="删除笔记"
        >
          <svg class="delete-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 7L18.1327 19.1425C18.0579 20.1891 17.187 21 16.1378 21H7.86224C6.81296 21 5.94208 20.1891 5.86732 19.1425L5 7M10 11V17M14 11V17M15 7V4C15 3.44772 14.5523 3 14 3H10C9.44772 3 9 3.44772 9 4V7M4 7H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/**
 * NoteList 组件样式
 * 使用 Scoped CSS 确保样式隔离
 */

.note-list {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #f5f5f5;
  border-right: 1px solid #e0e0e0;
}

/* 头部样式 */
.note-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  background-color: #ffffff;
  border-bottom: 1px solid #e0e0e0;
}

.note-list-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #333333;
}

/* 创建按钮样式 */
.btn-create {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background-color: #4CAF50;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s, transform 0.1s;
}

.btn-create:hover {
  background-color: #45a049;
}

.btn-create:active {
  transform: scale(0.98);
}

.btn-icon {
  font-size: 1.5rem;
  line-height: 1;
  font-weight: 300;
  transform: translateY(-1px);
}

.btn-text {
  line-height: 1.5;
}

/* 笔记列表内容区域 */
.note-list-content {
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
}

/* 空状态样式 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2rem;
  text-align: center;
}

.empty-text {
  margin: 0 0 0.5rem 0;
  font-size: 1.125rem;
  font-weight: 500;
  color: #666666;
}

.empty-hint {
  margin: 0;
  font-size: 0.875rem;
  color: #999999;
}

/* 笔记项样式 */
.note-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.875rem 1rem;
  margin-bottom: 0.5rem;
  background-color: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.note-item:hover {
  border-color: #4CAF50;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.note-item-selected {
  background-color: #e8f5e9;
  border-color: #4CAF50;
}

.note-item-content {
  flex: 1;
  min-width: 0; /* 允许文本截断 */
}

.note-item-title {
  margin: 0 0 0.25rem 0;
  font-size: 0.9375rem;
  font-weight: 500;
  color: #333333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.note-metadata {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0.375rem 0;
  flex-wrap: wrap;
}

.note-category {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.125rem 0.5rem;
  background-color: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 0.6875rem;
  color: #666666;
}

.category-icon {
  font-size: 0.75rem;
  line-height: 1;
}

.category-text {
  font-weight: 500;
  line-height: 1;
}

.note-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  align-items: center;
}

.more-tags {
  font-size: 0.6875rem;
  color: #999999;
  padding: 0.125rem 0.375rem;
  align-self: center;
}

.note-item-date {
  margin: 0;
  font-size: 0.75rem;
  color: #999999;
}

/* 删除按钮样式 */
.btn-delete {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  margin-left: 0.5rem;
  background-color: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-delete:hover {
  background-color: #ffebee;
}

.delete-icon {
  width: 18px;
  height: 18px;
  color: #f44336;
}

/* 响应式设计 - 移动端（375px ~ 768px）*/
/* 验证需求：7.2, 7.3, 7.4 */
@media (max-width: 768px) {
  .note-list-header {
    padding: 0.875rem 1rem;
  }

  .note-list-title {
    font-size: 1.125rem;
  }

  .btn-create {
    padding: 0.5rem;
    font-size: 0.8125rem;
    /* 确保移动端点击区域足够大（需求 7.4：最小 44x44px） */
    min-width: 44px;
    min-height: 44px;
    justify-content: center;
  }

  .btn-text {
    display: none; /* 在小屏幕上隐藏文字，只显示图标 */
  }

  .btn-icon {
    font-size: 1.5rem;
  }

  .note-item {
    padding: 0.75rem 0.875rem;
  }

  .note-item-title {
    font-size: 0.875rem;
  }

  /* 确保移动端删除按钮点击区域足够大（需求 7.4） */
  .btn-delete {
    min-width: 44px;
    min-height: 44px;
  }
}

/* 小屏幕移动设备（375px ~ 420px）*/
/* 验证需求：7.2 */
@media (max-width: 420px) {
  .note-list-header {
    padding: 0.75rem 0.875rem;
  }

  .note-list-title {
    font-size: 1rem;
  }

  .btn-create {
    padding: 0.5rem;
    min-width: 44px;
    min-height: 44px;
  }

  .note-list-content {
    padding: 0.375rem;
  }

  .note-item {
    padding: 0.625rem 0.75rem;
    margin-bottom: 0.375rem;
  }

  .note-item-title {
    font-size: 0.8125rem;
  }

  .note-item-date {
    font-size: 0.6875rem;
  }

  .empty-text {
    font-size: 1rem;
  }

  .empty-hint {
    font-size: 0.8125rem;
  }
}

/* 平板设备（769px ~ 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 769px) and (max-width: 1024px) {
  .note-list-header {
    padding: 1rem 1.125rem;
  }

  .btn-create {
    padding: 0.5rem 0.875rem;
  }
}

/* 桌面端（> 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 1025px) {
  .note-list-header {
    padding: 1.125rem 1.375rem;
  }

  .note-list-title {
    font-size: 1.375rem;
  }

  .btn-create {
    padding: 0.625rem 1.125rem;
    font-size: 0.9375rem;
  }

  .note-item {
    padding: 1rem 1.125rem;
  }

  .note-item-title {
    font-size: 1rem;
  }
}

/* 大屏幕桌面端（> 1440px）*/
/* 验证需求：7.1 */
@media (min-width: 1441px) {
  .note-list-header {
    padding: 1.25rem 1.5rem;
  }

  .note-list-title {
    font-size: 1.5rem;
  }

  .btn-create {
    padding: 0.75rem 1.25rem;
    font-size: 1rem;
  }

  .note-item {
    padding: 1.125rem 1.25rem;
  }

  .note-item-title {
    font-size: 1.0625rem;
  }

  .note-item-date {
    font-size: 0.8125rem;
  }
}

/* 滚动条样式（可选） */
.note-list-content::-webkit-scrollbar {
  width: 8px;
}

.note-list-content::-webkit-scrollbar-track {
  background: #f5f5f5;
}

.note-list-content::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 4px;
}

.note-list-content::-webkit-scrollbar-thumb:hover {
  background: #999999;
}
</style>
