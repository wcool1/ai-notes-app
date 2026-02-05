<script setup lang="ts">
/**
 * FilterPanel 组件
 * 整合分类和标签筛选器，采用左右分栏布局
 */

import type { TagConfig, TagFilterMode } from '../types/note';
import TagBadge from './TagBadge.vue';

interface Props {
  /** 所有分类列表 */
  categories: string[];
  /** 当前选中的分类 */
  selectedCategory: string | null;
  /** 每个分类的笔记数量 */
  categoryCount: Record<string, number>;
  /** 未分类笔记数量 */
  uncategorizedCount: number;
  /** 总笔记数量 */
  totalCount: number;
  /** 所有标签配置 */
  tags: TagConfig[];
  /** 当前选中的标签 */
  selectedTags: string[];
  /** 标签筛选模式 */
  tagFilterMode: TagFilterMode;
  /** 每个标签的笔记数量 */
  tagCount: Record<string, number>;
}

interface Emits {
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

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

/**
 * 检查标签是否被选中
 */
const isTagSelected = (tag: string): boolean => {
  return props.selectedTags.includes(tag);
};

/**
 * 处理分类删除
 */
const handleCategoryDelete = (category: string, event: Event) => {
  event.stopPropagation();
  if (confirm(`确定要删除分类"${category}"吗？该分类下的笔记将变为未分类。`)) {
    emit('category-delete', category);
  }
};

/**
 * 处理标签删除
 */
const handleTagDelete = (tag: string, event: Event) => {
  event.stopPropagation();
  if (confirm(`确定要删除标签"${tag}"吗？该标签将从所有笔记中移除。`)) {
    emit('tag-delete', tag);
  }
};
</script>

<template>
  <div class="filter-panel">
    <!-- 筛选器容器 -->
    <div class="filter-container">
      <!-- 左侧：分类筛选 -->
      <div class="filter-section category-section">
        <div class="section-header">
          <span class="section-title">📂 分类</span>
        </div>
        
        <div class="section-content">
          <!-- 全部笔记 -->
          <div 
            class="filter-item"
            :class="{ 'filter-item-selected': selectedCategory === null }"
            @click="emit('category-select', null)"
          >
            <span class="item-name">📝 全部</span>
            <span class="item-count">{{ totalCount }}</span>
          </div>

          <!-- 分类列表 -->
          <div 
            v-for="category in categories" 
            :key="category"
            class="filter-item"
            :class="{ 'filter-item-selected': selectedCategory === category }"
            @click="emit('category-select', category)"
          >
            <span class="item-name">🏷️ {{ category }}</span>
            <div class="item-actions">
              <span class="item-count">{{ categoryCount[category] || 0 }}</span>
              <button 
                class="btn-delete"
                @click="handleCategoryDelete(category, $event)"
                aria-label="删除分类"
              >
                ×
              </button>
            </div>
          </div>

          <!-- 添加分类按钮 -->
          <button 
            class="btn-add"
            @click="emit('category-add')"
          >
            + 添加
          </button>
        </div>
      </div>

      <!-- 右侧：标签筛选 -->
      <div class="filter-section tag-section">
        <div class="section-header">
          <span class="section-title">🏷️ 标签</span>
          <button 
            v-if="selectedTags.length > 1"
            class="btn-mode-toggle"
            @click="emit('tag-mode-toggle')"
            :title="tagFilterMode === 'AND' ? '切换到 OR 模式' : '切换到 AND 模式'"
          >
            {{ tagFilterMode }}
          </button>
        </div>
        
        <div class="section-content">
          <!-- 标签列表 -->
          <div 
            v-for="tag in tags" 
            :key="tag.name"
            class="filter-item tag-item"
            :class="{ 'filter-item-selected': isTagSelected(tag.name) }"
            @click="emit('tag-toggle', tag.name)"
          >
            <TagBadge 
              :tag="tag.name"
              :color="tag.color"
              size="small"
            />
            <div class="item-actions">
              <span class="item-count">{{ tagCount[tag.name] || 0 }}</span>
              <button 
                class="btn-delete"
                @click="handleTagDelete(tag.name, $event)"
                aria-label="删除标签"
              >
                ×
              </button>
            </div>
          </div>

          <!-- 添加标签按钮 -->
          <button 
            class="btn-add"
            @click="emit('tag-add')"
          >
            + 添加
          </button>
        </div>
      </div>
    </div>

    <!-- 选中提示 -->
    <div v-if="selectedTags.length > 0" class="selected-info">
      <span class="info-text">
        已选 {{ selectedTags.length }} 个标签
        <span v-if="selectedTags.length > 1" class="info-mode">
          ({{ tagFilterMode === 'AND' ? '同时包含' : '包含任一' }})
        </span>
      </span>
      <button 
        class="btn-clear"
        @click="selectedTags.forEach(tag => emit('tag-toggle', tag))"
      >
        清除
      </button>
    </div>
  </div>
</template>

<style scoped>
.filter-panel {
  background-color: #fafafa;
  border-bottom: 1px solid #e0e0e0;
}

.filter-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1px;
  background-color: #e0e0e0;
  max-height: 200px;
  overflow: hidden;
}

.filter-section {
  background-color: #ffffff;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-height: 0;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 0.75rem;
  background-color: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.section-title {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #333333;
}

.btn-mode-toggle {
  padding: 0.125rem 0.375rem;
  background-color: #4CAF50;
  color: #ffffff;
  border: none;
  border-radius: 3px;
  font-size: 0.6875rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-mode-toggle:hover {
  background-color: #45a049;
}

.section-content {
  flex: 1;
  overflow-y: scroll; /* 改为 scroll 强制显示滚动条 */
  overflow-x: hidden;
  padding: 0.5rem;
  min-height: 0;
  max-height: 160px; /* 设置最大高度确保触发滚动 */
}

.filter-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.625rem;
  margin-bottom: 0.375rem;
  background-color: #fafafa;
  border: 1px solid transparent;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.filter-item:hover {
  border-color: #4CAF50;
  background-color: #f5f5f5;
}

.filter-item-selected {
  background-color: #e8f5e9;
  border-color: #4CAF50;
}

.item-name {
  font-size: 0.8125rem;
  color: #333333;
  font-weight: 500;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.item-count {
  font-size: 0.6875rem;
  color: #999999;
  background-color: #f0f0f0;
  padding: 0.125rem 0.375rem;
  border-radius: 10px;
  min-width: 20px;
  text-align: center;
}

.filter-item-selected .item-count {
  background-color: #c8e6c9;
  color: #2e7d32;
}

.btn-delete {
  width: 16px;
  height: 16px;
  background-color: transparent;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  color: #999999;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-delete:hover {
  background-color: #ffebee;
  color: #f44336;
}

.btn-add {
  width: 100%;
  padding: 0.5rem;
  background-color: #ffffff;
  border: 1px dashed #cccccc;
  border-radius: 4px;
  color: #666666;
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add:hover {
  border-color: #4CAF50;
  color: #4CAF50;
  background-color: #f9f9f9;
}

.tag-item {
  gap: 0.5rem;
}

.selected-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.75rem;
  background-color: #e3f2fd;
  border-top: 1px solid #e0e0e0;
}

.info-text {
  font-size: 0.75rem;
  color: #1976d2;
  font-weight: 500;
}

.info-mode {
  color: #1565c0;
}

.btn-clear {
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

.btn-clear:hover {
  background-color: #1976d2;
  color: #ffffff;
}

/* 滚动条样式 - 始终显示 */
.section-content {
  scrollbar-width: thin; /* Firefox */
  scrollbar-color: #cccccc #f5f5f5; /* Firefox */
}

.section-content::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.section-content::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 4px;
}

.section-content::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 4px;
  border: 2px solid #f5f5f5;
}

.section-content::-webkit-scrollbar-thumb:hover {
  background: #999999;
}

.section-content::-webkit-scrollbar-corner {
  background: #f5f5f5;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .filter-container {
    grid-template-columns: 1fr 1fr;
    max-height: 150px; /* 减小移动端高度，给笔记列表更多空间 */
  }
  
  .section-header {
    padding: 0.375rem 0.5rem; /* 减小内边距 */
  }
  
  .section-title {
    font-size: 0.6875rem; /* 减小字体 */
  }
  
  .section-content {
    padding: 0.25rem; /* 减小内边距 */
    max-height: 100px; /* 减小最大高度 */
  }
  
  .filter-item {
    padding: 0.25rem 0.375rem; /* 减小内边距 */
    margin-bottom: 0.1875rem; /* 减小间距 */
  }
  
  .item-name {
    font-size: 0.6875rem; /* 减小字体 */
  }
  
  .item-count {
    font-size: 0.625rem;
    padding: 0.0625rem 0.25rem;
  }
  
  .btn-add {
    padding: 0.25rem; /* 减小内边距 */
    font-size: 0.625rem; /* 减小字体 */
  }
  
  .selected-info {
    padding: 0.25rem 0.5rem; /* 减小内边距 */
  }
  
  .info-text {
    font-size: 0.625rem; /* 减小字体 */
  }
  
  .btn-clear {
    padding: 0.125rem 0.25rem; /* 减小内边距 */
    font-size: 0.5625rem; /* 减小字体 */
  }
}

/* 小屏幕移动设备 */
@media (max-width: 420px) {
  .filter-container {
    max-height: 140px; /* 进一步减小高度 */
  }
  
  .section-header {
    padding: 0.25rem 0.375rem;
  }
  
  .section-title {
    font-size: 0.625rem;
  }
  
  .section-content {
    padding: 0.1875rem;
    max-height: 100px;
  }
  
  .filter-item {
    padding: 0.1875rem 0.25rem;
    margin-bottom: 0.125rem;
  }
  
  .item-name {
    font-size: 0.625rem;
  }
  
  .btn-mode-toggle {
    padding: 0.0625rem 0.1875rem;
    font-size: 0.5625rem;
  }
  
  .btn-add {
    padding: 0.1875rem;
    font-size: 0.5625rem;
  }
}
</style>
