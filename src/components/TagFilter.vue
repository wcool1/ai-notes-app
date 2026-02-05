<script setup lang="ts">
/**
 * TagFilter 组件
 * 标签筛选器,支持多选和 AND/OR 模式切换
 */

import { computed } from 'vue';
import type { TagConfig, TagFilterMode } from '../types/note';
import TagBadge from './TagBadge.vue';

interface Props {
  /** 所有标签配置 */
  tags: TagConfig[];
  /** 当前选中的标签 */
  selectedTags: string[];
  /** 筛选模式 */
  filterMode: TagFilterMode;
  /** 每个标签的笔记数量 */
  tagCount: Record<string, number>;
}

interface Emits {
  /** 选择/取消选择标签 */
  (e: 'tag-toggle', tag: string): void;
  /** 切换筛选模式 */
  (e: 'mode-toggle'): void;
  /** 添加新标签 */
  (e: 'tag-add'): void;
  /** 删除标签 */
  (e: 'tag-delete', tag: string): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

/**
 * 检查标签是否被选中
 */
const isTagSelected = (tag: string): boolean => {
  return props.selectedTags.includes(tag);
};

/**
 * 处理标签点击
 */
const handleTagToggle = (tag: string) => {
  emit('tag-toggle', tag);
};

/**
 * 处理删除标签
 */
const handleTagDelete = (tag: string, event: Event) => {
  event.stopPropagation();
  if (confirm(`确定要删除标签"${tag}"吗？该标签将从所有笔记中移除。`)) {
    emit('tag-delete', tag);
  }
};

/**
 * 是否显示筛选模式切换按钮
 */
const showModeToggle = computed(() => {
  return props.selectedTags.length > 1;
});
</script>

<template>
  <div class="tag-filter">
    <!-- 标题栏 -->
    <div class="tag-filter-header">
      <span class="tag-filter-title">🏷️ 标签筛选</span>
      <button 
        v-if="showModeToggle"
        class="btn-mode-toggle"
        @click="emit('mode-toggle')"
        :title="filterMode === 'AND' ? '切换到 OR 模式' : '切换到 AND 模式'"
      >
        {{ filterMode }}
      </button>
    </div>

    <!-- 标签列表 -->
    <div class="tag-list">
      <div 
        v-for="tag in tags" 
        :key="tag.name"
        class="tag-item"
        :class="{ 'tag-item-selected': isTagSelected(tag.name) }"
        @click="handleTagToggle(tag.name)"
      >
        <TagBadge 
          :tag="tag.name"
          :color="tag.color"
          size="small"
        />
        <div class="tag-actions">
          <span class="tag-count">{{ tagCount[tag.name] || 0 }}</span>
          <button 
            class="btn-delete-tag"
            @click="handleTagDelete(tag.name, $event)"
            aria-label="删除标签"
          >
            ×
          </button>
        </div>
      </div>
    </div>

    <!-- 添加标签按钮 -->
    <button 
      class="btn-add-tag"
      @click="emit('tag-add')"
    >
      <span class="btn-icon">+</span>
      <span class="btn-text">添加标签</span>
    </button>

    <!-- 选中提示 -->
    <div v-if="selectedTags.length > 0" class="selected-tags-info">
      <span class="info-text">
        已选择 {{ selectedTags.length }} 个标签
        <span v-if="showModeToggle" class="info-mode">
          ({{ filterMode === 'AND' ? '同时包含' : '包含任一' }})
        </span>
      </span>
      <button 
        class="btn-clear-selection"
        @click="selectedTags.forEach(tag => emit('tag-toggle', tag))"
      >
        清除
      </button>
    </div>
  </div>
</template>

<style scoped>
.tag-filter {
  padding: 0.5rem;
  background-color: #fafafa;
  border-bottom: 1px solid #e0e0e0;
  max-height: 200px;
  overflow-y: auto;
}

.tag-filter-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  padding: 0 0.25rem;
}

.tag-filter-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #333333;
}

.btn-mode-toggle {
  padding: 0.25rem 0.5rem;
  background-color: #4CAF50;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-mode-toggle:hover {
  background-color: #45a049;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  max-height: 120px;
  overflow-y: auto;
}

.tag-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.375rem 0.5rem;
  background-color: #ffffff;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.tag-item:hover {
  border-color: #4CAF50;
  background-color: #f9f9f9;
}

.tag-item-selected {
  background-color: #e8f5e9;
  border-color: #4CAF50;
}

.tag-actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.tag-count {
  font-size: 0.6875rem;
  color: #999999;
  background-color: #f0f0f0;
  padding: 0.125rem 0.375rem;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

.tag-item-selected .tag-count {
  background-color: #c8e6c9;
  color: #2e7d32;
}

.btn-delete-tag {
  width: 18px;
  height: 18px;
  background-color: transparent;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1.125rem;
  line-height: 1;
  color: #999999;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-delete-tag:hover {
  background-color: #ffebee;
  color: #f44336;
}

.btn-add-tag {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  width: 100%;
  padding: 0.5rem;
  background-color: #ffffff;
  border: 1px dashed #cccccc;
  border-radius: 6px;
  color: #666666;
  font-size: 0.8125rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add-tag:hover {
  border-color: #4CAF50;
  color: #4CAF50;
  background-color: #f9f9f9;
}

.btn-icon {
  font-size: 1.125rem;
  line-height: 1;
}

.btn-text {
  font-weight: 500;
}

.selected-tags-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 0.5rem;
  padding: 0.5rem;
  background-color: #e3f2fd;
  border-radius: 6px;
}

.info-text {
  font-size: 0.75rem;
  color: #1976d2;
  font-weight: 500;
}

.info-mode {
  color: #1565c0;
}

.btn-clear-selection {
  padding: 0.25rem 0.5rem;
  background-color: transparent;
  border: 1px solid #1976d2;
  border-radius: 4px;
  color: #1976d2;
  font-size: 0.6875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-clear-selection:hover {
  background-color: #1976d2;
  color: #ffffff;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .tag-filter {
    padding: 0.375rem;
  }

  .tag-filter-title {
    font-size: 0.8125rem;
  }

  .tag-list {
    gap: 0.375rem;
  }

  .tag-item {
    padding: 0.25rem 0.375rem;
  }

  .btn-add-tag {
    padding: 0.375rem;
    font-size: 0.75rem;
  }
}

/* 滚动条样式 */
.tag-filter::-webkit-scrollbar,
.tag-list::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.tag-filter::-webkit-scrollbar-track,
.tag-list::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 3px;
}

.tag-filter::-webkit-scrollbar-thumb,
.tag-list::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 3px;
}

.tag-filter::-webkit-scrollbar-thumb:hover,
.tag-list::-webkit-scrollbar-thumb:hover {
  background: #999999;
}
</style>
