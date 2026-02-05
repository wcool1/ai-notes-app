/**
 * UI 状态管理 Store
 * 管理应用的 UI 状态
 * 
 * 功能：
 * - 管理模态框状态
 * - 管理加载状态
 * - 管理侧边栏状态
 * - 管理主题设置
 * 
 * 验证需求：12.2, 12.3, 12.4
 */

import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useUiStore = defineStore('ui', () => {
  // AI 模态框状态
  const showAIModal = ref(false);
  const aiModalContent = ref('');
  const isAIStreaming = ref(false);

  // 配置模态框状态
  const showConfigModal = ref(false);

  // 侧边栏状态（移动端）
  const showSidebar = ref(true);

  // 加载状态
  const isGlobalLoading = ref(false);

  // 主题设置
  const theme = ref<'light' | 'dark'>('light');

  // 响应式断点
  const isMobile = ref(false);
  const isTablet = ref(false);
  const isDesktop = ref(true);

  // Actions

  /**
   * 打开 AI 模态框
   */
  function openAIModal(): void {
    showAIModal.value = true;
    aiModalContent.value = '';
    isAIStreaming.value = true;
  }

  /**
   * 关闭 AI 模态框
   */
  function closeAIModal(): void {
    showAIModal.value = false;
    aiModalContent.value = '';
    isAIStreaming.value = false;
  }

  /**
   * 更新 AI 模态框内容
   */
  function updateAIModalContent(content: string): void {
    aiModalContent.value = content;
  }

  /**
   * 设置 AI 流式传输状态
   */
  function setAIStreaming(streaming: boolean): void {
    isAIStreaming.value = streaming;
  }

  /**
   * 打开配置模态框
   */
  function openConfigModal(): void {
    showConfigModal.value = true;
  }

  /**
   * 关闭配置模态框
   */
  function closeConfigModal(): void {
    showConfigModal.value = false;
  }

  /**
   * 切换侧边栏
   */
  function toggleSidebar(): void {
    showSidebar.value = !showSidebar.value;
  }

  /**
   * 设置侧边栏状态
   */
  function setSidebarVisible(visible: boolean): void {
    showSidebar.value = visible;
  }

  /**
   * 设置全局加载状态
   */
  function setGlobalLoading(loading: boolean): void {
    isGlobalLoading.value = loading;
  }

  /**
   * 切换主题
   */
  function toggleTheme(): void {
    theme.value = theme.value === 'light' ? 'dark' : 'light';
    applyTheme();
  }

  /**
   * 设置主题
   */
  function setTheme(newTheme: 'light' | 'dark'): void {
    theme.value = newTheme;
    applyTheme();
  }

  /**
   * 应用主题到 DOM
   */
  function applyTheme(): void {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme.value);
    }
  }

  /**
   * 更新响应式断点
   */
  function updateBreakpoints(width: number): void {
    isMobile.value = width < 768;
    isTablet.value = width >= 768 && width < 1024;
    isDesktop.value = width >= 1024;

    // 在移动端自动隐藏侧边栏
    if (isMobile.value && showSidebar.value) {
      showSidebar.value = false;
    }
  }

  /**
   * 初始化 UI 状态
   */
  function initializeUI(): void {
    // 应用主题
    applyTheme();

    // 监听窗口大小变化
    if (typeof window !== 'undefined') {
      updateBreakpoints(window.innerWidth);
      
      window.addEventListener('resize', () => {
        updateBreakpoints(window.innerWidth);
      });
    }
  }

  return {
    // AI 模态框状态
    showAIModal,
    aiModalContent,
    isAIStreaming,
    
    // 配置模态框状态
    showConfigModal,
    
    // 侧边栏状态
    showSidebar,
    
    // 加载状态
    isGlobalLoading,
    
    // 主题
    theme,
    
    // 响应式断点
    isMobile,
    isTablet,
    isDesktop,
    
    // Actions
    openAIModal,
    closeAIModal,
    updateAIModalContent,
    setAIStreaming,
    openConfigModal,
    closeConfigModal,
    toggleSidebar,
    setSidebarVisible,
    setGlobalLoading,
    toggleTheme,
    setTheme,
    updateBreakpoints,
    initializeUI
  };
}, {
  persist: {
    key: 'ai-notes-app:ui-store',
    storage: localStorage,
    paths: ['theme', 'showSidebar'] // 持久化主题和侧边栏状态
  }
});
