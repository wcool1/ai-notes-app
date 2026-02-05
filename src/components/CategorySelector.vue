<script setup lang="ts">
/**
 * CategorySelector 组件
 * 用于在笔记详情中选择分类
 */

import { ref } from 'vue';

interface Props {
  /** 所有分类列表 */
  categories: string[];
  /** 当前选中的分类 */
  selectedCategory?: string;
}

interface Emits {
  /** 选择分类事件 */
  (e: 'category-change', category: string | undefined): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const isOpen = ref(false);

/**
 * 处理分类选择
 */
const handleCategorySelect = (category: string | undefined) => {
  emit('category-change', category);
  isOpen.value = false;
};

/**
 * 切换下拉菜单
 */
const toggleDropdown = () => {
  isOpen.value = !isOpen.value;
};

/**
 * 关闭下拉菜单
 */
const closeDropdown = () => {
  isOpen.value = false;
};
</script>

<template>
  <div class="category-selector" v-click-outside="closeDropdown">
    <button 
      class="category-button"
      @click="toggleDropdown"
      :aria-expanded="isOpen"
    >
      <span class="category-icon">{{ selectedCategory ? '🏷️' : '📂' }}</span>
      <span class="btn-text">{{ selectedCategory || '未分类' }}</span>
      <span class="dropdown-icon" :class="{ 'dropdown-icon-open': isOpen }">▼</span>
    </button>

    <div v-if="isOpen" class="category-dropdown">
      <!-- 未分类选项 -->
      <div 
        class="category-option"
        :class="{ 'category-option-selected': !selectedCategory }"
        @click="handleCategorySelect(undefined)"
      >
        📂 未分类
      </div>

      <!-- 分类选项 -->
      <div 
        v-for="category in categories" 
        :key="category"
        class="category-option"
        :class="{ 'category-option-selected': selectedCategory === category }"
        @click="handleCategorySelect(category)"
      >
        🏷️ {{ category }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.category-selector {
  position: relative;
  display: inline-block;
}

/* 分类选择器样式 - 完全匹配预览按钮 */
.category-selector {
  position: relative;
  display: inline-block;
}

.category-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background-color: #f5f5f5;
  color: #333333;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.category-button:hover {
  background-color: #eeeeee;
  border-color: #cccccc;
}

.category-button:active {
  background-color: #e0e0e0;
}

.category-icon {
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dropdown-icon {
  font-size: 0.625rem;
  color: #999999;
  transition: transform 0.2s;
}

.dropdown-icon-open {
  transform: rotate(180deg);
}

.category-dropdown {
  position: absolute;
  top: calc(100% + 0.25rem);
  left: 0;
  min-width: 150px;
  background-color: #ffffff;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  overflow: hidden;
}

.category-option {
  padding: 0.625rem 0.75rem;
  font-size: 0.875rem;
  color: #333333;
  cursor: pointer;
  transition: background-color 0.2s;
}

.category-option:hover {
  background-color: #f5f5f5;
}

.category-option-selected {
  background-color: #e8f5e9;
  color: #2e7d32;
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .category-selector {
    width: 100%;
  }

  .category-button {
    width: 100%;
    padding: 0.5rem 0.625rem;
    font-size: 0.8125rem;
  }

  .category-dropdown {
    min-width: 120px;
    left: 0;
    right: 0;
  }

  .category-option {
    padding: 0.5rem 0.625rem;
    font-size: 0.8125rem;
  }
}
</style>
