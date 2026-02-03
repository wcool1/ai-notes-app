<script setup lang="ts">
/**
 * AIModal 组件
 * 显示 AI 流式响应的模态框
 * 
 * 功能：
 * - 显示/隐藏模态框
 * - 流式渲染 AI 响应内容（逐字显示）
 * - Markdown 渲染支持
 * - 显示加载状态指示器
 * - 提供"接受"和"丢弃"按钮
 * 
 * 验证需求：4.1, 4.2, 4.4, 9.1, 9.2, 10.4, 15.2, 15.6
 */

import { ref, watch, nextTick, computed } from 'vue';
import { marked } from 'marked';

/**
 * Props 接口
 */
interface Props {
  /** 模态框是否可见 */
  visible: boolean;
  /** 流式内容（累积的 AI 响应） */
  streamContent: string;
  /** 是否正在流式传输 */
  isStreaming: boolean;
}

/**
 * Emits 接口
 */
interface Emits {
  /** 接受 AI 建议 */
  (e: 'accept'): void;
  /** 丢弃 AI 建议 */
  (e: 'reject'): void;
}

// 定义 props 和 emits
const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// 内容容器的引用，用于自动滚动
const contentContainer = ref<HTMLDivElement | null>(null);

/**
 * 配置 marked 选项
 */
marked.setOptions({
  breaks: true, // 支持 GFM 换行
  gfm: true, // 启用 GitHub Flavored Markdown
});

/**
 * 计算属性：将 markdown 内容渲染为 HTML
 */
const renderedContent = computed(() => {
  if (!props.streamContent) return '';
  try {
    return marked.parse(props.streamContent) as string;
  } catch (error) {
    console.error('Markdown 渲染错误:', error);
    return props.streamContent; // 渲染失败时返回原始文本
  }
});

/**
 * 监听流式内容变化，自动滚动到底部
 * 确保用户始终能看到最新的内容
 */
watch(() => props.streamContent, async () => {
  // 等待 DOM 更新
  await nextTick();
  
  // 滚动到底部
  if (contentContainer.value) {
    contentContainer.value.scrollTop = contentContainer.value.scrollHeight;
  }
});

/**
 * 处理接受按钮点击
 */
const handleAccept = () => {
  emit('accept');
};

/**
 * 处理丢弃按钮点击
 */
const handleReject = () => {
  emit('reject');
};

/**
 * 处理复制按钮点击
 */
const handleCopy = async () => {
  if (!props.streamContent) return;
  
  try {
    await navigator.clipboard.writeText(props.streamContent);
    // 动态导入 ToastService
    const { ToastService } = await import('../services/ToastService');
    ToastService.success('内容已复制到剪贴板');
  } catch (error) {
    console.error('复制失败:', error);
    const { ToastService } = await import('../services/ToastService');
    ToastService.error('复制失败，请重试');
  }
};

/**
 * 处理模态框背景点击
 * 仅在非流式传输状态下允许关闭
 */
const handleBackdropClick = (event: MouseEvent) => {
  // 只有点击背景层（不是内容区域）且不在流式传输时才关闭
  if (event.target === event.currentTarget && !props.isStreaming) {
    handleReject();
  }
};

/**
 * 处理 ESC 键关闭
 */
const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.visible && !props.isStreaming) {
    handleReject();
  }
};

// 监听键盘事件
watch(() => props.visible, (visible) => {
  if (visible) {
    document.addEventListener('keydown', handleKeydown);
  } else {
    document.removeEventListener('keydown', handleKeydown);
  }
});
</script>

<template>
  <!-- 模态框遮罩层 -->
  <Transition name="modal-fade">
    <div 
      v-if="visible" 
      class="modal-backdrop"
      @click="handleBackdropClick"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <!-- 模态框内容 -->
      <div class="modal-container">
        <!-- 头部 -->
        <div class="modal-header">
          <h2 id="modal-title" class="modal-title">
            <span class="ai-icon">✨</span>
            AI 处理结果
          </h2>
          <button
            v-if="!isStreaming"
            class="btn-close"
            @click="handleReject"
            aria-label="关闭"
            title="关闭 (ESC)"
          >
            ✕
          </button>
        </div>

        <!-- 内容区域 -->
        <div 
          ref="contentContainer"
          class="modal-content"
          :class="{ 'is-streaming': isStreaming }"
        >
          <!-- 加载状态指示器 -->
          <div v-if="isStreaming && !streamContent" class="loading-indicator">
            <div class="loading-spinner"></div>
            <p class="loading-text">AI 正在思考中...</p>
          </div>

          <!-- 流式内容显示 -->
          <div 
            v-if="streamContent" 
            class="stream-content markdown-body"
            v-html="renderedContent"
          ></div>

          <!-- 空状态提示 -->
          <div v-if="!isStreaming && !streamContent" class="empty-state">
            <p>暂无内容</p>
          </div>
        </div>

        <!-- 底部操作按钮 -->
        <div class="modal-footer">
          <!-- 流式传输状态提示 -->
          <div v-if="isStreaming" class="streaming-hint">
            <div class="streaming-dot"></div>
            <span>正在生成中...</span>
          </div>

          <!-- 操作按钮（仅在流式传输完成后显示） -->
          <div v-else class="action-buttons">
            <button
              class="btn btn-reject"
              @click="handleReject"
              aria-label="丢弃 AI 建议"
            >
              <span class="btn-icon">✕</span>
              <span class="btn-text">丢弃</span>
            </button>
            <button
              class="btn btn-copy"
              @click="handleCopy"
              :disabled="!streamContent"
              aria-label="复制内容"
            >
              <span class="btn-icon">📋</span>
              <span class="btn-text">复制</span>
            </button>
            <button
              class="btn btn-accept"
              @click="handleAccept"
              :disabled="!streamContent"
              aria-label="接受 AI 建议"
            >
              <span class="btn-icon">✓</span>
              <span class="btn-text">接受</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/**
 * AIModal 组件样式
 * 使用 Scoped CSS 确保样式隔离
 */

/* 模态框遮罩层 */
.modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
  backdrop-filter: blur(2px);
}

/* 模态框容器 */
.modal-container {
  background-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  width: 100%;
  max-width: 700px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: modal-slide-up 0.3s ease-out;
}

/* 模态框头部 */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.modal-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.ai-icon {
  font-size: 1.5rem;
  line-height: 1;
}

.btn-close {
  background: transparent;
  border: none;
  color: white;
  font-size: 1.5rem;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: background-color 0.2s;
  line-height: 1;
}

.btn-close:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

/* 模态框内容区域 */
.modal-content {
  flex: 1;
  padding: 1.5rem;
  overflow-y: auto;
  min-height: 200px;
  max-height: 50vh;
  background-color: #fafafa;
}

.modal-content.is-streaming {
  background: linear-gradient(
    to bottom,
    #fafafa 0%,
    #f5f5f5 100%
  );
}

/* 加载状态指示器 */
.loading-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  gap: 1rem;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e0e0e0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  margin: 0;
  color: #666666;
  font-size: 0.9375rem;
}

/* 流式内容显示 */
.stream-content {
  font-size: 1rem;
  line-height: 1.6;
  color: #333333;
  word-wrap: break-word;
  font-family: inherit;
}


/* 空状态 */
.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  color: #999999;
  font-size: 0.9375rem;
}

/* 模态框底部 */
.modal-footer {
  padding: 1rem 1.5rem;
  background-color: #ffffff;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  min-height: 70px;
}

/* 流式传输状态提示 */
.streaming-hint {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #667eea;
  font-size: 0.9375rem;
  font-weight: 500;
}

.streaming-dot {
  width: 8px;
  height: 8px;
  background-color: #667eea;
  border-radius: 50%;
  animation: pulse 1.5s ease-in-out infinite;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 0.75rem;
}

.btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  border: none;
  border-radius: 8px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 100px;
  justify-content: center;
}

.btn-icon {
  font-size: 1.125rem;
  line-height: 1;
}

/* 丢弃按钮 */
.btn-reject {
  background-color: #f5f5f5;
  color: #666666;
  border: 1px solid #e0e0e0;
}

.btn-reject:hover {
  background-color: #eeeeee;
  border-color: #cccccc;
}

.btn-reject:active {
  background-color: #e0e0e0;
}

/* 复制按钮 */
.btn-copy {
  background-color: #ffffff;
  color: #667eea;
  border: 1px solid #667eea;
}

.btn-copy:hover:not(:disabled) {
  background-color: #f0f2ff;
  border-color: #5568d3;
}

.btn-copy:active:not(:disabled) {
  background-color: #e6e9ff;
}

.btn-copy:disabled {
  background-color: #f5f5f5;
  color: #cccccc;
  border-color: #e0e0e0;
  cursor: not-allowed;
}

/* 接受按钮 */
.btn-accept {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
}

.btn-accept:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
}

.btn-accept:active {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
}

.btn-accept:disabled {
  background: #cccccc;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* 动画定义 */

/* 模态框淡入动画 */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

/* 模态框滑入动画 */
@keyframes modal-slide-up {
  from {
    transform: translateY(20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* 加载旋转动画 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 脉冲动画 */
@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.5;
    transform: scale(1.2);
  }
}

/* 滚动条样式 */
.modal-content::-webkit-scrollbar {
  width: 8px;
}

.modal-content::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 4px;
}

.modal-content::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 4px;
}

.modal-content::-webkit-scrollbar-thumb:hover {
  background: #999999;
}

/* 响应式设计 - 移动端（375px ~ 768px）*/
/* 验证需求：7.2, 7.3, 7.4 */
@media (max-width: 768px) {
  .modal-backdrop {
    padding: 0.5rem;
  }

  .modal-container {
    max-width: 100%;
    max-height: 90vh;
    border-radius: 8px;
  }

  .modal-header {
    padding: 1rem 1.25rem;
  }

  .modal-title {
    font-size: 1.125rem;
  }

  .ai-icon {
    font-size: 1.25rem;
  }

  /* 确保关闭按钮在移动端有足够的点击区域（需求 7.4） */
  .btn-close {
    min-width: 44px;
    min-height: 44px;
    padding: 0.5rem;
  }

  .modal-content {
    padding: 1.25rem;
    max-height: 60vh;
  }

  .modal-footer {
    padding: 0.875rem 1.25rem;
    flex-direction: column;
    gap: 0.75rem;
    align-items: stretch;
  }

  .streaming-hint {
    justify-content: center;
  }

  .action-buttons {
    width: 100%;
    gap: 0.5rem;
  }

  .btn {
    flex: 1;
    padding: 0.75rem 1rem;
    /* 确保移动端点击区域足够大（需求 7.4：最小 44x44px） */
    min-height: 44px;
  }

  .stream-content {
    font-size: 0.9375rem;
  }

  .loading-text {
    font-size: 0.875rem;
  }
}

/* 小屏幕移动设备（375px ~ 420px）*/
/* 验证需求：7.2 */
@media (max-width: 420px) {
  .modal-backdrop {
    padding: 0.25rem;
  }

  .modal-container {
    max-height: 95vh;
    border-radius: 6px;
  }

  .modal-header {
    padding: 0.875rem 1rem;
  }

  .modal-title {
    font-size: 1rem;
  }

  .ai-icon {
    font-size: 1.125rem;
  }

  .btn-close {
    font-size: 1.25rem;
    min-width: 44px;
    min-height: 44px;
  }

  .modal-content {
    padding: 1rem;
    max-height: 55vh;
    min-height: 150px;
  }

  .stream-content {
    font-size: 0.875rem;
    line-height: 1.5;
  }

  .loading-spinner {
    width: 36px;
    height: 36px;
  }

  .loading-text {
    font-size: 0.8125rem;
  }

  .modal-footer {
    padding: 0.75rem 1rem;
    gap: 0.625rem;
  }

  .btn {
    padding: 0.625rem 0.875rem;
    font-size: 0.875rem;
    min-height: 44px;
  }

  .btn-icon {
    font-size: 1rem;
  }

  .streaming-hint {
    font-size: 0.875rem;
  }
}

/* 平板设备（769px ~ 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 769px) and (max-width: 1024px) {
  .modal-container {
    max-width: 600px;
  }

  .modal-header {
    padding: 1.125rem 1.375rem;
  }

  .modal-content {
    padding: 1.375rem;
  }

  .modal-footer {
    padding: 0.875rem 1.375rem;
  }
}

/* 桌面端（> 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 1025px) {
  .modal-container {
    max-width: 800px;
  }

  .modal-header {
    padding: 1.375rem 1.625rem;
  }

  .modal-title {
    font-size: 1.375rem;
  }

  .ai-icon {
    font-size: 1.625rem;
  }

  .modal-content {
    padding: 1.625rem;
    max-height: 55vh;
  }

  .stream-content {
    font-size: 1.0625rem;
    line-height: 1.7;
  }

  .modal-footer {
    padding: 1rem 1.625rem;
  }

  .btn {
    padding: 0.75rem 1.375rem;
    font-size: 1rem;
    min-width: 110px;
  }
}

/* 大屏幕桌面端（> 1440px）*/
/* 验证需求：7.1 */
@media (min-width: 1441px) {
  .modal-container {
    max-width: 900px;
  }

  .modal-header {
    padding: 1.5rem 2rem;
  }

  .modal-title {
    font-size: 1.5rem;
  }

  .ai-icon {
    font-size: 1.75rem;
  }

  .modal-content {
    padding: 2rem;
    max-height: 60vh;
  }

  .stream-content {
    font-size: 1.125rem;
    line-height: 1.8;
  }

  .modal-footer {
    padding: 1.25rem 2rem;
    min-height: 80px;
  }

  .btn {
    padding: 0.875rem 1.5rem;
    font-size: 1.0625rem;
    min-width: 120px;
  }

  .btn-icon {
    font-size: 1.25rem;
  }
}

/* 减少动画（用户偏好设置） */
@media (prefers-reduced-motion: reduce) {
  .modal-container,
  .modal-fade-enter-active,
  .modal-fade-leave-active,
  .btn {
    animation: none;
    transition: none;
  }
}
</style>
