<script setup lang="ts">
/**
 * ConfigModal 组件
 * 显示应用配置界面，用于设置 API Key 和 LLM 提供商
 * 
 * 功能：
 * - 实现 API Key 输入表单
 * - 实现 LLM 提供商选择（OpenAI、Anthropic、Gemini）
 * - 实现配置保存到 LocalStorage
 * - 添加配置验证功能
 * 
 * 验证需求：6.2, 6.4
 */

import { ref, watch, computed } from 'vue';
import type { LLMProvider, AppConfig } from '../types/config';
import { LLM_PROVIDERS, getLLMProviderInfo } from '../types/config';

/**
 * Props 接口
 */
interface Props {
  /** 模态框是否可见 */
  visible: boolean;
  /** 初始配置（可选） */
  initialConfig?: Partial<AppConfig>;
}

/**
 * Emits 接口
 */
interface Emits {
  /** 配置保存成功 */
  (e: 'save', config: AppConfig): void;
  /** 取消配置 */
  (e: 'cancel'): void;
}

// 定义 props 和 emits
const props = defineProps<Props>();
const emit = defineEmits<Emits>();

// LocalStorage 配置键名
const CONFIG_STORAGE_KEY = 'ai-notes-app:config';

// 表单状态
const selectedProvider = ref<LLMProvider>('deepseek');
const apiKey = ref('');
const modelName = ref('deepseek-chat');
const customApiUrl = ref('');
const showApiKey = ref(false);
const validationError = ref('');
const isSaving = ref(false);

/**
 * 获取当前选中提供商的信息
 */
const currentProvider = computed(() => {
  return getLLMProviderInfo(selectedProvider.value);
});

/**
 * 获取可用模型列表
 */
const availableModels = computed(() => {
  return currentProvider.value?.models || [];
});

/**
 * 按地区分组的提供商
 */
const internationalProviders = computed(() => {
  return LLM_PROVIDERS.filter(p => 
    ['openai', 'anthropic', 'gemini'].includes(p.id)
  );
});

const domesticProviders = computed(() => {
  return LLM_PROVIDERS.filter(p => 
    ['deepseek', 'kimi', 'qwen', 'ernie', 'spark', 'chatglm', 'baichuan', 'minimax'].includes(p.id)
  );
});

const otherProviders = computed(() => {
  return LLM_PROVIDERS.filter(p => p.id === 'custom');
});

/**
 * 验证 API Key 格式
 */
function validateApiKey(provider: LLMProvider, key: string): boolean {
  const providerInfo = getLLMProviderInfo(provider);
  
  // 自定义 API 可以不需要 API Key
  if (provider === 'custom' && !providerInfo?.requiresApiKey) {
    validationError.value = '';
    return true;
  }
  
  if (!key || key.trim() === '') {
    validationError.value = 'API Key 不能为空';
    return false;
  }

  // 基本格式验证
  switch (provider) {
    case 'openai':
      if (!key.startsWith('sk-')) {
        validationError.value = 'OpenAI API Key 应该以 "sk-" 开头';
        return false;
      }
      if (key.length < 20) {
        validationError.value = 'OpenAI API Key 长度不正确';
        return false;
      }
      break;
    
    case 'anthropic':
      if (!key.startsWith('sk-ant-')) {
        validationError.value = 'Anthropic API Key 应该以 "sk-ant-" 开头';
        return false;
      }
      if (key.length < 20) {
        validationError.value = 'Anthropic API Key 长度不正确';
        return false;
      }
      break;
    
    case 'gemini':
    case 'deepseek':
    case 'kimi':
    case 'qwen':
    case 'ernie':
    case 'spark':
    case 'chatglm':
    case 'baichuan':
    case 'minimax':
      if (key.length < 10) {
        validationError.value = `${providerInfo?.name || '该提供商'} API Key 长度不正确`;
        return false;
      }
      break;
  }

  validationError.value = '';
  return true;
}

/**
 * 从 LocalStorage 加载配置
 */
function loadConfigFromStorage(): Partial<AppConfig> | null {
  try {
    const data = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!data) {
      return null;
    }
    return JSON.parse(data);
  } catch (error) {
    console.error('加载配置失败:', error);
    return null;
  }
}

/**
 * 保存配置到 LocalStorage
 */
function saveConfigToStorage(config: AppConfig): boolean {
  try {
    const data = JSON.stringify(config);
    localStorage.setItem(CONFIG_STORAGE_KEY, data);
    return true;
  } catch (error) {
    console.error('保存配置失败:', error);
    validationError.value = '保存配置失败，请检查浏览器存储权限';
    return false;
  }
}

/**
 * 初始化表单数据
 */
function initializeForm() {
  // 优先使用传入的初始配置
  let config = props.initialConfig;
  
  // 如果没有传入配置，尝试从 LocalStorage 加载
  if (!config) {
    config = loadConfigFromStorage() || {};
  }

  // 设置表单值
  selectedProvider.value = config.llmProvider || 'deepseek';
  apiKey.value = config.llmApiKey || '';
  modelName.value = config.llmModel || (currentProvider.value?.defaultModel || 'deepseek-chat');
  customApiUrl.value = config.customApiUrl || '';
  
  // 重置验证错误
  validationError.value = '';
}

/**
 * 监听提供商变化，自动更新默认模型
 */
watch(selectedProvider, (newProvider) => {
  const provider = getLLMProviderInfo(newProvider);
  if (provider) {
    modelName.value = provider.defaultModel;
  }
  // 清除验证错误
  validationError.value = '';
});

/**
 * 监听模态框显示状态，初始化表单
 */
watch(() => props.visible, (visible) => {
  if (visible) {
    initializeForm();
  }
});

/**
 * 处理保存按钮点击
 */
async function handleSave() {
  // 验证自定义 API URL
  if (selectedProvider.value === 'custom') {
    if (!customApiUrl.value || customApiUrl.value.trim() === '') {
      validationError.value = '自定义 API URL 不能为空';
      return;
    }
    try {
      new URL(customApiUrl.value);
    } catch {
      validationError.value = '自定义 API URL 格式不正确';
      return;
    }
  }
  
  // 验证 API Key
  if (!validateApiKey(selectedProvider.value, apiKey.value)) {
    return;
  }

  // 验证模型名称
  if (!modelName.value || modelName.value.trim() === '') {
    validationError.value = '模型名称不能为空';
    return;
  }

  try {
    isSaving.value = true;
    validationError.value = '';

    // 构建配置对象
    const config: AppConfig = {
      llmProvider: selectedProvider.value,
      llmApiKey: apiKey.value.trim(),
      llmModel: modelName.value.trim(),
      customApiUrl: selectedProvider.value === 'custom' ? customApiUrl.value.trim() : undefined,
      storageConfig: {
        type: 'localStorage'
      }
    };

    // 保存到 LocalStorage（验证需求 6.4）
    if (!saveConfigToStorage(config)) {
      return;
    }

    // 触发保存事件
    emit('save', config);
  } catch (error) {
    validationError.value = `保存失败: ${error instanceof Error ? error.message : '未知错误'}`;
    console.error('保存配置失败:', error);
  } finally {
    isSaving.value = false;
  }
}

/**
 * 处理取消按钮点击
 */
function handleCancel() {
  emit('cancel');
}

/**
 * 处理模态框背景点击
 */
function handleBackdropClick(event: MouseEvent) {
  // 只有点击背景层（不是内容区域）才关闭
  if (event.target === event.currentTarget) {
    handleCancel();
  }
}

/**
 * 处理 ESC 键关闭
 */
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.visible) {
    handleCancel();
  }
}

/**
 * 切换 API Key 显示/隐藏
 */
function toggleApiKeyVisibility() {
  showApiKey.value = !showApiKey.value;
}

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
      aria-labelledby="config-modal-title"
    >
      <!-- 模态框内容 -->
      <div class="modal-container">
        <!-- 头部 -->
        <div class="modal-header">
          <h2 id="config-modal-title" class="modal-title">
            <span class="config-icon">⚙️</span>
            应用配置
          </h2>
          <button
            class="btn-close"
            @click="handleCancel"
            aria-label="关闭"
            title="关闭 (ESC)"
          >
            ✕
          </button>
        </div>

        <!-- 内容区域 -->
        <div class="modal-content">
          <!-- 配置表单 -->
          <form class="config-form" @submit.prevent="handleSave">
            <!-- LLM 提供商选择 -->
            <div class="form-group">
              <label class="form-label" for="llm-provider">
                LLM 提供商
                <span class="required">*</span>
              </label>
              
              <!-- 国内提供商 -->
              <div class="provider-section">
                <div class="provider-section-title">国内提供商</div>
                <div class="provider-options">
                  <label
                    v-for="provider in domesticProviders"
                    :key="provider.id"
                    class="provider-option"
                    :class="{ 'is-selected': selectedProvider === provider.id }"
                  >
                    <input
                      type="radio"
                      name="llm-provider"
                      :value="provider.id"
                      v-model="selectedProvider"
                      class="provider-radio"
                    />
                    <div class="provider-content">
                      <div class="provider-name">{{ provider.name }}</div>
                      <div class="provider-description">{{ provider.description }}</div>
                    </div>
                    <div class="provider-check">✓</div>
                  </label>
                </div>
              </div>

              <!-- 国际提供商 -->
              <div class="provider-section">
                <div class="provider-section-title">国际提供商</div>
                <div class="provider-options">
                  <label
                    v-for="provider in internationalProviders"
                    :key="provider.id"
                    class="provider-option"
                    :class="{ 'is-selected': selectedProvider === provider.id }"
                  >
                    <input
                      type="radio"
                      name="llm-provider"
                      :value="provider.id"
                      v-model="selectedProvider"
                      class="provider-radio"
                    />
                    <div class="provider-content">
                      <div class="provider-name">{{ provider.name }}</div>
                      <div class="provider-description">{{ provider.description }}</div>
                    </div>
                    <div class="provider-check">✓</div>
                  </label>
                </div>
              </div>

              <!-- 其他提供商 -->
              <div class="provider-section">
                <div class="provider-section-title">其他</div>
                <div class="provider-options">
                  <label
                    v-for="provider in otherProviders"
                    :key="provider.id"
                    class="provider-option"
                    :class="{ 'is-selected': selectedProvider === provider.id }"
                  >
                    <input
                      type="radio"
                      name="llm-provider"
                      :value="provider.id"
                      v-model="selectedProvider"
                      class="provider-radio"
                    />
                    <div class="provider-content">
                      <div class="provider-name">{{ provider.name }}</div>
                      <div class="provider-description">{{ provider.description }}</div>
                    </div>
                    <div class="provider-check">✓</div>
                  </label>
                </div>
              </div>

              <!-- 提供商信息 -->
              <div v-if="currentProvider && currentProvider.documentationUrl" class="provider-info">
                <a :href="currentProvider.documentationUrl" target="_blank" rel="noopener noreferrer" class="provider-doc-link">
                  📖 查看 {{ currentProvider.name }} API 文档
                </a>
              </div>
            </div>

            <!-- 自定义 API URL（仅当选择 custom 时显示） -->
            <div v-if="selectedProvider === 'custom'" class="form-group">
              <label class="form-label" for="custom-api-url">
                自定义 API URL
                <span class="required">*</span>
              </label>
              <input
                id="custom-api-url"
                type="url"
                v-model="customApiUrl"
                class="form-input"
                placeholder="https://your-api.com/v1/chat/completions"
                required
              />
              <p class="form-hint">
                请输入兼容 OpenAI 格式的 API 端点地址
              </p>
            </div>

            <!-- API Key 输入 -->
            <div class="form-group">
              <label class="form-label" for="api-key">
                API Key
                <span v-if="currentProvider?.requiresApiKey" class="required">*</span>
              </label>
              <div class="input-with-button">
                <input
                  id="api-key"
                  :type="showApiKey ? 'text' : 'password'"
                  v-model="apiKey"
                  class="form-input"
                  placeholder="输入您的 API Key"
                  autocomplete="off"
                  :required="currentProvider?.requiresApiKey"
                />
                <button
                  type="button"
                  class="btn-toggle-visibility"
                  @click="toggleApiKeyVisibility"
                  :aria-label="showApiKey ? '隐藏 API Key' : '显示 API Key'"
                  :title="showApiKey ? '隐藏' : '显示'"
                >
                  {{ showApiKey ? '👁️' : '👁️‍🗨️' }}
                </button>
              </div>
              <p class="form-hint">
                您的 API Key 将安全地存储在浏览器本地，不会上传到服务器
              </p>
            </div>

            <!-- 模型名称选择 -->
            <div class="form-group">
              <label class="form-label" for="model-name">
                模型名称
                <span class="required">*</span>
              </label>
              <select
                v-if="availableModels.length > 0"
                id="model-name"
                v-model="modelName"
                class="form-input form-select"
                required
              >
                <option v-for="model in availableModels" :key="model" :value="model">
                  {{ model }}
                </option>
              </select>
              <input
                v-else
                id="model-name"
                type="text"
                v-model="modelName"
                class="form-input"
                placeholder="输入模型名称"
                required
              />
              <p class="form-hint">
                默认模型：{{ currentProvider?.defaultModel || 'N/A' }}
              </p>
            </div>

            <!-- 验证错误提示 -->
            <div v-if="validationError" class="validation-error">
              <span class="error-icon">⚠️</span>
              <span class="error-text">{{ validationError }}</span>
            </div>
          </form>
        </div>

        <!-- 底部操作按钮 -->
        <div class="modal-footer">
          <button
            type="button"
            class="btn btn-cancel"
            @click="handleCancel"
            :disabled="isSaving"
          >
            取消
          </button>
          <button
            type="button"
            class="btn btn-save"
            @click="handleSave"
            :disabled="isSaving"
          >
            <span v-if="isSaving" class="btn-spinner"></span>
            <span>{{ isSaving ? '保存中...' : '保存配置' }}</span>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/**
 * ConfigModal 组件样式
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
  max-width: 600px;
  max-height: 90vh;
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

.config-icon {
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
  min-width: 44px;
  min-height: 44px;
}

.btn-close:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

/* 模态框内容区域 */
.modal-content {
  flex: 1;
  padding: 1.5rem;
  overflow-y: auto;
  background-color: #fafafa;
}

/* 配置表单 */
.config-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* 表单组 */
.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* 提供商分组 */
.provider-section {
  margin-bottom: 1rem;
}

.provider-section:last-of-type {
  margin-bottom: 0;
}

.provider-section-title {
  font-size: 0.875rem;
  font-weight: 600;
  color: #666666;
  margin-bottom: 0.5rem;
  padding-left: 0.25rem;
}

/* 提供商信息 */
.provider-info {
  margin-top: 0.5rem;
  padding: 0.75rem 1rem;
  background-color: #f0f2ff;
  border-radius: 8px;
  border: 1px solid #d0d5ff;
}

.provider-doc-link {
  color: #667eea;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  transition: color 0.2s;
}

.provider-doc-link:hover {
  color: #764ba2;
  text-decoration: underline;
}

/* 表单标签 */
.form-label {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #333333;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.required {
  color: #f44336;
  font-weight: bold;
}

/* 提供商选项 */
.provider-options {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.provider-option {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background-color: #ffffff;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.provider-option:hover {
  border-color: #667eea;
  background-color: #f8f9ff;
}

.provider-option.is-selected {
  border-color: #667eea;
  background-color: #f0f2ff;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.2);
}

.provider-radio {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.provider-content {
  flex: 1;
}

.provider-name {
  font-size: 1rem;
  font-weight: 600;
  color: #333333;
  margin-bottom: 0.25rem;
}

.provider-description {
  font-size: 0.875rem;
  color: #666666;
}

.provider-check {
  font-size: 1.25rem;
  color: #667eea;
  opacity: 0;
  transition: opacity 0.2s;
}

.provider-option.is-selected .provider-check {
  opacity: 1;
}

/* 表单输入 */
.form-input {
  width: 100%;
  padding: 0.75rem 1rem;
  font-size: 0.9375rem;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  background-color: #ffffff;
  color: #333333;
  transition: all 0.2s;
  font-family: inherit;
}

.form-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.form-input::placeholder {
  color: #999999;
}

/* 下拉选择框 */
.form-select {
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23333' d='M6 9L1 4h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 1rem center;
  padding-right: 2.5rem;
}

.form-select::-ms-expand {
  display: none;
}

/* 带按钮的输入框 */
.input-with-button {
  position: relative;
  display: flex;
  align-items: center;
}

.input-with-button .form-input {
  padding-right: 3rem;
}

.btn-toggle-visibility {
  position: absolute;
  right: 0.5rem;
  background: transparent;
  border: none;
  font-size: 1.25rem;
  cursor: pointer;
  padding: 0.5rem;
  border-radius: 4px;
  transition: background-color 0.2s;
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-toggle-visibility:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

/* 表单提示 */
.form-hint {
  margin: 0;
  font-size: 0.8125rem;
  color: #666666;
  line-height: 1.4;
}

/* 验证错误提示 */
.validation-error {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  background-color: #ffebee;
  border: 1px solid #f44336;
  border-radius: 8px;
  color: #c62828;
  font-size: 0.875rem;
}

.error-icon {
  font-size: 1.125rem;
  line-height: 1;
}

.error-text {
  flex: 1;
}

/* 模态框底部 */
.modal-footer {
  padding: 1rem 1.5rem;
  background-color: #ffffff;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.75rem;
}

/* 按钮 */
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  border: none;
  border-radius: 8px;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  min-width: 100px;
  min-height: 44px;
}

/* 取消按钮 */
.btn-cancel {
  background-color: #f5f5f5;
  color: #666666;
  border: 1px solid #e0e0e0;
}

.btn-cancel:hover:not(:disabled) {
  background-color: #eeeeee;
  border-color: #cccccc;
}

.btn-cancel:active:not(:disabled) {
  background-color: #e0e0e0;
}

/* 保存按钮 */
.btn-save {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
}

.btn-save:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(102, 126, 234, 0.4);
}

.btn-save:active:not(:disabled) {
  transform: translateY(0);
  box-shadow: 0 2px 4px rgba(102, 126, 234, 0.3);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none !important;
}

/* 按钮加载动画 */
.btn-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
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
@media (max-width: 768px) {
  .modal-backdrop {
    padding: 0.5rem;
  }

  .modal-container {
    max-width: 100%;
    max-height: 95vh;
    border-radius: 8px;
  }

  .modal-header {
    padding: 1rem 1.25rem;
  }

  .modal-title {
    font-size: 1.125rem;
  }

  .config-icon {
    font-size: 1.25rem;
  }

  .modal-content {
    padding: 1.25rem;
  }

  .config-form {
    gap: 1.25rem;
  }

  .provider-option {
    padding: 0.875rem;
  }

  .provider-name {
    font-size: 0.9375rem;
  }

  .provider-description {
    font-size: 0.8125rem;
  }

  .form-input {
    padding: 0.625rem 0.875rem;
    font-size: 0.875rem;
  }

  .modal-footer {
    padding: 0.875rem 1.25rem;
    flex-direction: column;
    gap: 0.5rem;
  }

  .btn {
    width: 100%;
    padding: 0.75rem 1rem;
  }
}

/* 小屏幕移动设备（375px ~ 420px）*/
@media (max-width: 420px) {
  .modal-backdrop {
    padding: 0.25rem;
  }

  .modal-container {
    border-radius: 6px;
  }

  .modal-header {
    padding: 0.875rem 1rem;
  }

  .modal-title {
    font-size: 1rem;
  }

  .config-icon {
    font-size: 1.125rem;
  }

  .btn-close {
    font-size: 1.25rem;
  }

  .modal-content {
    padding: 1rem;
  }

  .config-form {
    gap: 1rem;
  }

  .form-label {
    font-size: 0.875rem;
  }

  .provider-option {
    padding: 0.75rem;
  }

  .provider-name {
    font-size: 0.875rem;
  }

  .provider-description {
    font-size: 0.75rem;
  }

  .form-input {
    font-size: 0.8125rem;
  }

  .form-hint {
    font-size: 0.75rem;
  }

  .validation-error {
    padding: 0.625rem 0.875rem;
    font-size: 0.8125rem;
  }

  .modal-footer {
    padding: 0.75rem 1rem;
  }

  .btn {
    padding: 0.625rem 0.875rem;
    font-size: 0.875rem;
  }
}

/* 平板设备（769px ~ 1024px）*/
@media (min-width: 769px) and (max-width: 1024px) {
  .modal-container {
    max-width: 550px;
  }
}

/* 桌面端（> 1024px）*/
@media (min-width: 1025px) {
  .modal-container {
    max-width: 650px;
  }

  .modal-header {
    padding: 1.375rem 1.625rem;
  }

  .modal-title {
    font-size: 1.375rem;
  }

  .config-icon {
    font-size: 1.625rem;
  }

  .modal-content {
    padding: 1.625rem;
  }

  .form-label {
    font-size: 1rem;
  }

  .provider-name {
    font-size: 1.0625rem;
  }

  .form-input {
    padding: 0.875rem 1.125rem;
    font-size: 1rem;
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

/* 减少动画（用户偏好设置） */
@media (prefers-reduced-motion: reduce) {
  .modal-container,
  .modal-fade-enter-active,
  .modal-fade-leave-active,
  .btn,
  .provider-option {
    animation: none;
    transition: none;
  }

  .btn-spinner {
    animation: none;
  }
}
</style>
