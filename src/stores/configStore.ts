/**
 * 配置状态管理 Store
 * 管理应用配置
 * 
 * 功能：
 * - 管理 AI 配置（API Key、提供商、模型）
 * - 管理存储配置
 * - 配置持久化
 * 
 * 验证需求：12.2, 12.3, 12.4
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { AppConfig, LLMProvider } from '../types/config';
import { getDefaultModel } from '../types/config';

export const useConfigStore = defineStore('config', () => {
  // AI 配置
  const llmProvider = ref<LLMProvider>('deepseek');
  const llmApiKey = ref<string>('');
  const llmModel = ref<string>('deepseek-chat');
  const customApiUrl = ref<string>('');

  // 存储配置
  const useRemoteStorage = ref(false);
  const remoteApiUrl = ref('http://localhost:3001');

  // 应用设置
  const autoSave = ref(true);
  const autoSaveDelay = ref(1000); // 毫秒

  // 计算属性
  const isConfigured = computed(() => {
    return llmApiKey.value.trim().length > 0;
  });

  const appConfig = computed<AppConfig>(() => ({
    llmProvider: llmProvider.value,
    llmApiKey: llmApiKey.value,
    llmModel: llmModel.value,
    customApiUrl: customApiUrl.value || undefined,
    storageConfig: {
      type: useRemoteStorage.value ? 'remote' : 'localStorage',
      remoteUrl: remoteApiUrl.value
    }
  }));

  // Actions

  /**
   * 更新 LLM 配置
   */
  function updateLLMConfig(config: {
    provider?: LLMProvider;
    apiKey?: string;
    model?: string;
    customApiUrl?: string;
  }): void {
    if (config.provider !== undefined) {
      llmProvider.value = config.provider;
      
      // 根据提供商设置默认模型
      if (config.model === undefined) {
        llmModel.value = getDefaultModel(config.provider);
      }
    }
    
    if (config.apiKey !== undefined) {
      llmApiKey.value = config.apiKey;
    }
    
    if (config.model !== undefined) {
      llmModel.value = config.model;
    }
    
    if (config.customApiUrl !== undefined) {
      customApiUrl.value = config.customApiUrl;
    }
  }

  /**
   * 更新存储配置
   */
  function updateStorageConfig(config: {
    useRemote?: boolean;
    apiUrl?: string;
  }): void {
    if (config.useRemote !== undefined) {
      useRemoteStorage.value = config.useRemote;
    }
    
    if (config.apiUrl !== undefined) {
      remoteApiUrl.value = config.apiUrl;
    }
  }

  /**
   * 更新应用设置
   */
  function updateAppSettings(settings: {
    autoSave?: boolean;
    autoSaveDelay?: number;
  }): void {
    if (settings.autoSave !== undefined) {
      autoSave.value = settings.autoSave;
    }
    
    if (settings.autoSaveDelay !== undefined) {
      autoSaveDelay.value = settings.autoSaveDelay;
    }
  }

  /**
   * 重置配置
   */
  function resetConfig(): void {
    llmProvider.value = 'deepseek';
    llmApiKey.value = '';
    llmModel.value = 'deepseek-chat';
    customApiUrl.value = '';
    useRemoteStorage.value = false;
    remoteApiUrl.value = 'http://localhost:3001';
    autoSave.value = true;
    autoSaveDelay.value = 1000;
  }

  /**
   * 验证配置
   */
  function validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!llmApiKey.value.trim()) {
      errors.push('API Key 不能为空');
    }

    if (!llmModel.value.trim()) {
      errors.push('模型名称不能为空');
    }

    if (useRemoteStorage.value && !remoteApiUrl.value.trim()) {
      errors.push('远程 API URL 不能为空');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * 导出配置
   */
  function exportConfig(): string {
    return JSON.stringify(appConfig.value, null, 2);
  }

  /**
   * 导入配置
   */
  function importConfig(configJson: string): boolean {
    try {
      const config = JSON.parse(configJson) as AppConfig;
      
      updateLLMConfig({
        provider: config.llmProvider,
        apiKey: config.llmApiKey,
        model: config.llmModel,
        customApiUrl: config.customApiUrl
      });
      
      updateStorageConfig({
        useRemote: config.storageConfig.type === 'remote',
        apiUrl: config.storageConfig.remoteUrl
      });
      
      return true;
    } catch (error) {
      console.error('导入配置失败:', error);
      return false;
    }
  }

  return {
    // AI 配置
    llmProvider,
    llmApiKey,
    llmModel,
    customApiUrl,
    
    // 存储配置
    useRemoteStorage,
    remoteApiUrl,
    
    // 应用设置
    autoSave,
    autoSaveDelay,
    
    // 计算属性
    isConfigured,
    appConfig,
    
    // Actions
    updateLLMConfig,
    updateStorageConfig,
    updateAppSettings,
    resetConfig,
    validateConfig,
    exportConfig,
    importConfig
  };
}, {
  persist: {
    key: 'ai-notes-app:config-store',
    storage: localStorage,
    paths: [
      'llmProvider',
      'llmApiKey',
      'llmModel',
      'customApiUrl',
      'useRemoteStorage',
      'remoteApiUrl',
      'autoSave',
      'autoSaveDelay'
    ]
  }
});
