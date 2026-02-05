<script setup lang="ts">
/**
 * TagSelector 组件
 * 用于在笔记详情中选择和管理标签
 */

import { ref, computed } from 'vue';
import type { TagConfig } from '../types/note';
import TagBadge from './TagBadge.vue';

interface Props {
  /** 所有标签配置 */
  tags: TagConfig[];
  /** 当前笔记的标签 */
  selectedTags: string[];
}

interface Emits {
  /** 标签变更事件 */
  (e: 'tags-change', tags: string[]): void;
  /** 创建新标签事件 */
  (e: 'tag-create', tagName: string): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const isOpen = ref(false);
const searchQuery = ref('');

/**
 * 过滤后的标签列表
 */
const filteredTags = computed(() => {
  if (!searchQuery.value) return props.tags;
  
  const query = searchQuery.value.toLowerCase();
  return props.tags.filter(tag => 
    tag.name.toLowerCase().includes(query)
  );
});

/**
 * 检查标签是否被选中
 */
const isTagSelected = (tagName: string): boolean => {
  return props.selectedTags.includes(tagName);
};

/**
 * 切换标签选中状态
 */
const toggleTag = (tagName: string) => {
  const newTags = isTagSelected(tagName)
    ? props.selectedTags.filter(t => t !== tagName)
    : [...props.selectedTags, tagName];
  
  console.log('TagSelector - toggleTag:', { tagName, oldTags: props.selectedTags, newTags });
  emit('tags-change', newTags);
};

/**
 * 移除标签
 */
const removeTag = (tagName: string) => {
  const newTags = props.selectedTags.filter(t => t !== tagName);
  emit('tags-change', newTags);
};

/**
 * 切换面板显示
 */
const togglePanel = () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    searchQuery.value = '';
  }
};

/**
 * 关闭面板
 */
const closePanel = () => {
  isOpen.value = false;
  searchQuery.value = '';
};

/**
 * 处理搜索输入
 */
const handleSearch = (event: Event) => {
  const target = event.target as HTMLInputElement;
  searchQuery.value = target.value;
};

/**
 * 处理回车键创建新标签
 */
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && searchQuery.value.trim()) {
    const tagName = searchQuery.value.trim();
    
    // 检查标签是否已存在
    const exists = props.tags.some(t => t.name === tagName);
    
    if (!exists) {
      emit('tag-create', tagName);
      searchQuery.value = '';
    } else {
      // 如果标签已存在,直接添加到笔记
      toggleTag(tagName);
      searchQuery.value = '';
    }
  }
};

/**
 * 获取标签颜色
 */
const getTagColor = (tagName: string): string => {
  const tag = props.tags.find(t => t.name === tagName);
  return tag?.color || '#4CAF50';
};
</script>

<template>
  <div class="tag-selector" v-click-outside="closePanel">
    <!-- 当前标签显示 -->
    <div class="current-tags">
      <span class="tags-label">标签:</span>
      <div class="tags-list">
        <TagBadge
          v-for="tag in selectedTags"
          :key="tag"
          :tag="tag"
          :color="getTagColor(tag)"
          :removable="true"
          size="small"
          @remove="removeTag"
        />
        <button 
          class="btn-add-tag"
          @click="togglePanel"
          :aria-expanded="isOpen"
        >
          <span class="btn-icon">+</span>
          <span class="btn-text">添加标签</span>
        </button>
      </div>
    </div>

    <!-- 标签选择面板 -->
    <div v-if="isOpen" class="tag-panel">
      <!-- 搜索框 -->
      <div class="search-box">
        <input
          type="text"
          class="search-input"
          placeholder="搜索或创建标签 (按 Enter 创建)"
          :value="searchQuery"
          @input="handleSearch"
          @keydown="handleKeydown"
          autofocus
        />
      </div>

      <!-- 标签列表 -->
      <div class="tag-options">
        <div 
          v-for="tag in filteredTags" 
          :key="tag.name"
          class="tag-option"
          @click="toggleTag(tag.name)"
        >
          <input
            type="checkbox"
            :checked="isTagSelected(tag.name)"
            class="tag-checkbox"
            @click.stop
            @change="toggleTag(tag.name)"
          />
          <TagBadge
            :tag="tag.name"
            :color="tag.color"
            size="small"
          />
        </div>

        <!-- 无结果提示 -->
        <div v-if="filteredTags.length === 0 && searchQuery" class="no-results">
          <p class="no-results-text">未找到标签 "{{ searchQuery }}"</p>
          <p class="no-results-hint">按 Enter 键创建新标签</p>
        </div>

        <!-- 空状态 -->
        <div v-if="tags.length === 0 && !searchQuery" class="empty-state">
          <p class="empty-text">还没有标签</p>
          <p class="empty-hint">输入标签名称并按 Enter 创建</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tag-selector {
  position: relative;
}

.current-tags {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
}

.tags-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #666666;
  padding-top: 0.25rem;
  white-space: nowrap;
}

.tags-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  flex: 1;
}

.btn-add-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.75rem;
  background-color: #f5f5f5;
  border: 1px dashed #cccccc;
  border-radius: 4px;
  color: #666666;
  font-size: 0.75rem;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-add-tag:hover {
  border-color: #4CAF50;
  color: #4CAF50;
  background-color: #f9f9f9;
}

.btn-icon {
  font-size: 1rem;
  line-height: 1;
  font-weight: 300;
}

.btn-text {
  font-weight: 500;
  line-height: 1;
}

.tag-panel {
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  right: 0;
  min-width: 280px;
  background-color: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  max-height: 360px;
  display: flex;
  flex-direction: column;
}

.search-box {
  padding: 0.875rem;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.search-input {
  width: 100%;
  padding: 0.625rem 0.75rem;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  font-size: 0.875rem;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #4CAF50;
}

.search-input::placeholder {
  color: #999999;
}

.tag-options {
  flex: 1;
  overflow-y: auto;
  padding: 0.625rem;
  min-height: 100px;
  max-height: 280px;
}

.tag-option {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.625rem 0.75rem;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-bottom: 0.25rem;
}

.tag-option:last-child {
  margin-bottom: 0;
}

.tag-option:hover {
  background-color: #f5f5f5;
}

.tag-checkbox {
  width: 18px;
  height: 18px;
  cursor: pointer;
  flex-shrink: 0;
}

.no-results,
.empty-state {
  padding: 1.5rem;
  text-align: center;
}

.no-results-text,
.empty-text {
  font-size: 0.875rem;
  color: #666666;
  margin: 0 0 0.25rem 0;
}

.no-results-hint,
.empty-hint {
  font-size: 0.75rem;
  color: #999999;
  margin: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .tag-selector {
    width: 100%;
  }

  .current-tags {
    flex-direction: row;
    gap: 0.25rem;
    align-items: center;
  }

  .tags-label {
    padding-top: 0;
    font-size: 0.75rem;
    flex-shrink: 0;
  }

  .tags-list {
    gap: 0.25rem;
    flex: 1;
    min-width: 0;
  }

  .btn-add-tag {
    padding: 0.25rem 0.5rem;
    font-size: 0.6875rem;
    flex-shrink: 0;
  }

  .btn-icon {
    font-size: 0.875rem;
  }

  .tag-panel {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90%;
    max-width: 400px;
    max-height: 70vh;
  }

  .search-box {
    padding: 0.625rem;
  }

  .search-input {
    font-size: 0.8125rem;
  }
}
</style>
