<script setup lang="ts">
/**
 * TagBadge 组件
 * 标签徽章,用于显示单个标签
 */

interface Props {
  /** 标签名称 */
  tag: string;
  /** 标签颜色 */
  color?: string;
  /** 是否可删除 */
  removable?: boolean;
  /** 是否可点击 */
  clickable?: boolean;
  /** 尺寸 */
  size?: 'small' | 'medium';
}

interface Emits {
  /** 点击标签事件 */
  (e: 'click', tag: string): void;
  /** 删除标签事件 */
  (e: 'remove', tag: string): void;
}

const props = withDefaults(defineProps<Props>(), {
  color: '#4CAF50',
  removable: false,
  clickable: false,
  size: 'medium'
});

const emit = defineEmits<Emits>();

/**
 * 处理标签点击
 */
const handleClick = () => {
  if (props.clickable) {
    emit('click', props.tag);
  }
};

/**
 * 处理删除按钮点击
 */
const handleRemove = (event: Event) => {
  event.stopPropagation();
  emit('remove', props.tag);
};

/**
 * 根据背景色计算文字颜色
 */
const getTextColor = (bgColor: string): string => {
  // 移除 # 号
  const hex = bgColor.replace('#', '');
  
  // 转换为 RGB
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  // 计算亮度
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  
  // 亮度大于 128 使用深色文字,否则使用浅色文字
  return brightness > 128 ? '#333333' : '#ffffff';
};
</script>

<template>
  <span 
    class="tag-badge"
    :class="[
      `tag-badge-${size}`,
      { 'tag-badge-clickable': clickable }
    ]"
    :style="{
      backgroundColor: color,
      color: getTextColor(color)
    }"
    @click="handleClick"
  >
    <span class="tag-text">#{{ tag }}</span>
    <button 
      v-if="removable"
      class="tag-remove"
      @click="handleRemove"
      aria-label="移除标签"
    >
      ×
    </button>
  </span>
</template>

<style scoped>
.tag-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
  transition: all 0.2s;
}

.tag-badge-small {
  padding: 0.125rem 0.375rem;
  font-size: 0.6875rem;
}

.tag-badge-medium {
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
}

.tag-badge-clickable {
  cursor: pointer;
}

.tag-badge-clickable:hover {
  opacity: 0.8;
  transform: translateY(-1px);
}

.tag-text {
  line-height: 1;
}

.tag-remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  padding: 0;
  background-color: rgba(0, 0, 0, 0.2);
  border: none;
  border-radius: 50%;
  color: inherit;
  font-size: 0.875rem;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.2s;
}

.tag-remove:hover {
  background-color: rgba(0, 0, 0, 0.4);
}

/* 响应式设计 */
@media (max-width: 768px) {
  .tag-badge {
    font-size: 0.6875rem;
  }
  
  .tag-badge-small {
    font-size: 0.625rem;
  }
}
</style>
