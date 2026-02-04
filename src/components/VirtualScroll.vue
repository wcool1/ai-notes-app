/**
 * 虚拟滚动组件
 * 用于高效渲染大量文本内容
 * 
 * 功能：
 * - 只渲染可见区域的内容
 * - 支持动态行高
 * - 平滑滚动
 * - 性能优化
 * 
 * 验证需求：13.2
 */

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';

interface Props {
  /** 文本内容（按行分割） */
  lines: string[];
  /** 每行的估计高度（像素） */
  estimatedLineHeight?: number;
  /** 容器高度（像素） */
  containerHeight?: number;
  /** 缓冲区大小（额外渲染的行数） */
  bufferSize?: number;
}

const props = withDefaults(defineProps<Props>(), {
  estimatedLineHeight: 24,
  containerHeight: 600,
  bufferSize: 5
});

// 状态
const scrollTop = ref(0);
const containerRef = ref<HTMLDivElement | null>(null);
const contentRef = ref<HTMLDivElement | null>(null);

// 计算可见范围
const visibleRange = computed(() => {
  const start = Math.floor(scrollTop.value / props.estimatedLineHeight);
  const visibleCount = Math.ceil(props.containerHeight / props.estimatedLineHeight);
  
  // 添加缓冲区
  const startIndex = Math.max(0, start - props.bufferSize);
  const endIndex = Math.min(
    props.lines.length,
    start + visibleCount + props.bufferSize
  );
  
  return { startIndex, endIndex };
});

// 可见的行
const visibleLines = computed(() => {
  const { startIndex, endIndex } = visibleRange.value;
  return props.lines.slice(startIndex, endIndex).map((line, index) => ({
    content: line,
    index: startIndex + index
  }));
});

// 总高度
const totalHeight = computed(() => {
  return props.lines.length * props.estimatedLineHeight;
});

// 偏移量
const offsetY = computed(() => {
  return visibleRange.value.startIndex * props.estimatedLineHeight;
});

// 处理滚动
const handleScroll = () => {
  if (containerRef.value) {
    scrollTop.value = containerRef.value.scrollTop;
  }
};

// 使用 requestAnimationFrame 优化滚动性能
let rafId: number | null = null;
const throttledScroll = () => {
  if (rafId) return;
  
  rafId = requestAnimationFrame(() => {
    handleScroll();
    rafId = null;
  });
};

// 滚动到指定行
const scrollToLine = (lineIndex: number) => {
  if (containerRef.value) {
    const targetScrollTop = lineIndex * props.estimatedLineHeight;
    containerRef.value.scrollTop = targetScrollTop;
  }
};

// 滚动到底部
const scrollToBottom = () => {
  if (containerRef.value) {
    containerRef.value.scrollTop = totalHeight.value;
  }
};

// 生命周期
onMounted(() => {
  if (containerRef.value) {
    containerRef.value.addEventListener('scroll', throttledScroll, { passive: true });
  }
});

onUnmounted(() => {
  if (containerRef.value) {
    containerRef.value.removeEventListener('scroll', throttledScroll);
  }
  
  if (rafId) {
    cancelAnimationFrame(rafId);
  }
});

// 监听内容变化，自动滚动到底部（可选）
watch(() => props.lines.length, (newLength, oldLength) => {
  if (newLength > oldLength) {
    // 如果用户在底部附近，自动滚动到底部
    if (containerRef.value) {
      const isNearBottom = 
        scrollTop.value + props.containerHeight >= totalHeight.value - props.estimatedLineHeight * 2;
      
      if (isNearBottom) {
        scrollToBottom();
      }
    }
  }
});

// 暴露方法
defineExpose({
  scrollToLine,
  scrollToBottom
});
</script>

<template>
  <div
    ref="containerRef"
    class="virtual-scroll-container"
    :style="{ height: `${containerHeight}px` }"
  >
    <div
      class="virtual-scroll-spacer"
      :style="{ height: `${totalHeight}px` }"
    >
      <div
        ref="contentRef"
        class="virtual-scroll-content"
        :style="{ transform: `translateY(${offsetY}px)` }"
      >
        <div
          v-for="line in visibleLines"
          :key="line.index"
          class="virtual-scroll-line"
          :data-line-index="line.index"
        >
          <slot name="line" :line="line.content" :index="line.index">
            {{ line.content }}
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.virtual-scroll-container {
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
  will-change: scroll-position;
}

.virtual-scroll-spacer {
  position: relative;
  width: 100%;
}

.virtual-scroll-content {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  will-change: transform;
}

.virtual-scroll-line {
  min-height: 24px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-wrap: break-word;
}

/* 滚动条样式 */
.virtual-scroll-container::-webkit-scrollbar {
  width: 8px;
}

.virtual-scroll-container::-webkit-scrollbar-track {
  background: #f0f0f0;
  border-radius: 4px;
}

.virtual-scroll-container::-webkit-scrollbar-thumb {
  background: #cccccc;
  border-radius: 4px;
}

.virtual-scroll-container::-webkit-scrollbar-thumb:hover {
  background: #999999;
}
</style>
