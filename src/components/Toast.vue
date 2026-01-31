<script setup lang="ts">
/**
 * Toast 通知组件
 * 用于显示全局错误提示、成功消息和警告信息
 * 
 * 功能：
 * - 支持多种类型（error、success、warning、info）
 * - 自动消失（可配置时长）
 * - 支持手动关闭
 * - 支持多个 Toast 堆叠显示
 * 
 * 验证需求：10.2 - 显示友好的错误提示
 */

import { ref, computed, onMounted, watch } from 'vue';

export interface ToastProps {
  /** Toast 类型 */
  type?: 'error' | 'success' | 'warning' | 'info';
  /** 消息内容 */
  message: string;
  /** 显示时长（毫秒），0 表示不自动关闭 */
  duration?: number;
  /** 是否显示 */
  visible?: boolean;
  /** 是否显示关闭按钮 */
  closable?: boolean;
}

const props = withDefaults(defineProps<ToastProps>(), {
  type: 'info',
  duration: 3000,
  visible: false,
  closable: true
});

const emit = defineEmits<{
  close: [];
}>();

const isVisible = ref(props.visible);
let timer: number | null = null;

// 图标映射
const iconMap = {
  error: '❌',
  success: '✅',
  warning: '⚠️',
  info: 'ℹ️'
};

// 样式类映射
const typeClass = computed(() => `toast-${props.type}`);

// 关闭 Toast
function close() {
  isVisible.value = false;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  emit('close');
}

// 设置自动关闭定时器
function setAutoClose() {
  if (props.duration > 0) {
    timer = window.setTimeout(() => {
      close();
    }, props.duration);
  }
}

// 监听 visible 属性变化
watch(() => props.visible, (newVal) => {
  isVisible.value = newVal;
  if (newVal) {
    setAutoClose();
  }
});

// 组件挂载时设置自动关闭
onMounted(() => {
  if (isVisible.value) {
    setAutoClose();
  }
});
</script>

<template>
  <Transition name="toast-fade">
    <div v-if="isVisible" :class="['toast', typeClass]" role="alert">
      <span class="toast-icon">{{ iconMap[type] }}</span>
      <span class="toast-message">{{ message }}</span>
      <button
        v-if="closable"
        class="toast-close"
        @click="close"
        aria-label="关闭通知"
      >
        ✕
      </button>
    </div>
  </Transition>
</template>

<style scoped>
/* Toast 基础样式 */
.toast {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 300px;
  max-width: 500px;
  padding: 1rem 1.25rem;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  font-size: 0.9375rem;
  line-height: 1.5;
  pointer-events: auto;
}

.toast-icon {
  font-size: 1.25rem;
  line-height: 1;
  flex-shrink: 0;
}

.toast-message {
  flex: 1;
  word-break: break-word;
}

.toast-close {
  background: transparent;
  border: none;
  color: inherit;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: background-color 0.2s;
  flex-shrink: 0;
  opacity: 0.7;
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toast-close:hover {
  opacity: 1;
  background-color: rgba(0, 0, 0, 0.1);
}

/* Toast 类型样式 */
.toast-error {
  background-color: #ffebee;
  border-left: 4px solid #f44336;
  color: #c62828;
}

.toast-success {
  background-color: #e8f5e9;
  border-left: 4px solid #4caf50;
  color: #2e7d32;
}

.toast-warning {
  background-color: #fff3e0;
  border-left: 4px solid #ff9800;
  color: #e65100;
}

.toast-info {
  background-color: #e3f2fd;
  border-left: 4px solid #2196f3;
  color: #1565c0;
}

/* Toast 动画 */
.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: all 0.3s ease;
}

.toast-fade-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

/* 响应式设计 - 移动端 */
@media (max-width: 768px) {
  .toast {
    min-width: 280px;
    max-width: calc(100vw - 2rem);
    padding: 0.875rem 1rem;
    font-size: 0.875rem;
  }

  .toast-icon {
    font-size: 1.125rem;
  }

  .toast-close {
    font-size: 1.125rem;
  }
}

/* 减少动画（用户偏好设置） */
@media (prefers-reduced-motion: reduce) {
  .toast-fade-enter-active,
  .toast-fade-leave-active {
    transition: none;
  }
}
</style>
