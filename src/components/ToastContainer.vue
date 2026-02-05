<script setup lang="ts">
/**
 * Toast 容器组件
 * 管理多个 Toast 通知的显示和堆叠
 * 
 * 功能：
 * - 支持多个 Toast 同时显示
 * - 自动管理 Toast 的添加和移除
 * - 提供全局 Toast 服务接口
 * 
 * 验证需求：10.2 - 显示友好的错误提示
 */

import { ref } from 'vue';
import Toast from './Toast.vue';

export interface ToastItem {
  id: number;
  type: 'error' | 'success' | 'warning' | 'info';
  message: string;
  duration?: number;
  visible: boolean;
  onClose?: () => void; // 关闭回调
}

const toasts = ref<ToastItem[]>([]);
let nextId = 1;

/**
 * 添加 Toast
 */
function addToast(
  message: string,
  type: 'error' | 'success' | 'warning' | 'info' = 'info',
  duration = 3000,
  onClose?: () => void
) {
  const id = nextId++;
  const toast: ToastItem = {
    id,
    type,
    message,
    duration,
    visible: true,
    onClose
  };
  
  toasts.value.push(toast);
  
  return id;
}

/**
 * 移除 Toast
 */
function removeToast(id: number) {
  const index = toasts.value.findIndex(t => t.id === id);
  if (index !== -1) {
    toasts.value.splice(index, 1);
  }
}

/**
 * 处理 Toast 关闭
 */
function handleToastClose(id: number) {
  const toast = toasts.value.find(t => t.id === id);
  if (toast?.onClose) {
    toast.onClose();
  }
  removeToast(id);
}

// 暴露方法供外部调用
defineExpose({
  addToast,
  removeToast
});
</script>

<template>
  <div class="toast-container">
    <Toast
      v-for="toast in toasts"
      :key="toast.id"
      :type="toast.type"
      :message="toast.message"
      :duration="toast.duration"
      :visible="toast.visible"
      @close="handleToastClose(toast.id)"
    />
  </div>
</template>

<style scoped>
.toast-container {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  pointer-events: none;
  max-width: 500px;
}

/* 响应式设计 - 移动端 */
@media (max-width: 768px) {
  .toast-container {
    top: 0.75rem;
    right: 0.75rem;
    left: 0.75rem;
    max-width: none;
  }
}
</style>
