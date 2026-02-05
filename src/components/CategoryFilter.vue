<script setup lang="ts">
/**
 * CategoryFilter 组件
 * 分类筛选器，支持查看所有笔记或按分类筛选
 */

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
}

interface Emits {
  /** 选择分类事件 */
  (e: 'category-select', category: string | null): void;
  /** 添加分类事件 */
  (e: 'category-add'): void;
  /** 删除分类事件 */
  (e: 'category-delete', category: string): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

/**
 * 处理分类选择
 */
const handleCategorySelect = (category: string | null) => {
  emit('category-select', category);
};

/**
 * 处理删除分类
 */
const handleCategoryDelete = (category: string, event: Event) => {
  event.stopPropagation();
  if (confirm(`确定要删除分类"${category}"吗？该分类下的笔记将变为未分类。`)) {
    emit('category-delete', category);
  }
};
</script>

<template>
  <div class="category-filter">
    <!-- 全部笔记 -->
    <div 
      class="category-item"
      :class="{ 'category-item-selected': selectedCategory === null }"
      @click="handleCategorySelect(null)"
    >
      <span class="category-name">📝 全部笔记</span>
      <span class="category-count">{{ totalCount }}</span>
    </div>

  

    <!-- 分类列表 -->
    <div 
      v-for="category in categories" 
      :key="category"
      class="category-item"
      :class="{ 'category-item-selected': selectedCategory === category }"
      @click="handleCategorySelect(category)"
    >
      <span class="category-name">🏷️ {{ category }}</span>
      <div class="category-actions">
        <span class="category-count">{{ categoryCount[category] || 0 }}</span>
        <button 
          class="btn-delete-category"
          @click="handleCategoryDelete(category, $event)"
          aria-label="删除分类"
        >
          ×
        </button>
      </div>
    </div>

    <!-- 添加分类按钮 -->
    <button 
      class="btn-add-category"
      @click="emit('category-add')"
    >
      <span class="btn-icon">+</span>
      <span class="btn-text">添加分类</span>
    </button>
  </div>
</template>

<style scoped>
.category-filter {
  padding: 0.5rem;
  background-color: #fafafa;
  border-bottom: 1px solid #e0e0e0;
  max-height: 180px;
  overflow-y: auto;
}

.category-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.625rem 0.75rem;
  margin-bottom: 0.25rem;
  background-color: #ffffff;
  border: 1px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.category-item:hover {
  border-color: #4CAF50;
  background-color: #f9f9f9;
}

.category-item-selected {
  background-color: #e8f5e9;
  border-color: #4CAF50;
}

.category-name {
  font-size: 0.875rem;
  color: #333333;
  font-weight: 500;
}

.category-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.category-count {
  font-size: 0.75rem;
  color: #999999;
  background-color: #f0f0f0;
  padding: 0.125rem 0.5rem;
  border-radius: 12px;
  min-width: 24px;
  text-align: center;
}

.category-item-selected .category-count {
  background-color: #c8e6c9;
  color: #2e7d32;
}

.btn-delete-category {
  width: 20px;
  height: 20px;
  background-color: transparent;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1.25rem;
  line-height: 1;
  color: #999999;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-delete-category:hover {
  background-color: #ffebee;
  color: #f44336;
}

.btn-add-category {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.625rem;
  margin-top: 0.5rem;
  background-color: #ffffff;
  border: 1px dashed #cccccc;
  border-radius: 6px;
  color: #666666;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-add-category:hover {
  border-color: #4CAF50;
  color: #4CAF50;
  background-color: #f9f9f9;
}

.btn-icon {
  font-size: 1.25rem;
  line-height: 1;
}

.btn-text {
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .category-filter {
    padding: 0.375rem;
  }

  .category-item {
    padding: 0.5rem 0.625rem;
  }

  .category-name {
    font-size: 0.8125rem;
  }

  .btn-add-category {
    padding: 0.5rem;
    font-size: 0.8125rem;
  }
}

/* 滚动条样式 */
.category-filter::-webkit-scrollbar {
  width: 6px;
}

.category-filter::-webkit-scrollbar-track {
  background: #f5f5f5;
  border-radius: 3px;
}

.category-filter::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 3px;
}

.category-filter::-webkit-scrollbar-thumb:hover {
  background: #999999;
}
</style>
