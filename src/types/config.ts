/**
 * 存储类型
 */
export type StorageType = 'localStorage' | 'indexedDB' | 'remote';

/**
 * 存储配置
 * 定义数据存储的配置选项
 */
export interface StorageConfig {
  /** 存储类型 */
  type: StorageType;
  
  /** 远程 API 地址（当 type 为 'remote' 时必需） */
  remoteUrl?: string;
  
  /** API 密钥（用于远程存储认证，可选） */
  apiKey?: string;
}

/**
 * LLM 提供商类型
 */
export type LLMProvider = 'openai' | 'anthropic' | 'gemini';

/**
 * 应用配置
 * 定义应用的全局配置
 */
export interface AppConfig {
  /** LLM 提供商 */
  llmProvider: LLMProvider;
  
  /** LLM API 密钥 */
  llmApiKey: string;
  
  /** LLM 模型名称，如 'gpt-3.5-turbo', 'claude-3-sonnet', 'gemini-pro' */
  llmModel: string;
  
  /** 存储配置 */
  storageConfig: StorageConfig;
}

/**
 * 默认应用配置
 */
export const DEFAULT_APP_CONFIG: Partial<AppConfig> = {
  llmProvider: 'openai',
  llmModel: 'gpt-3.5-turbo',
  storageConfig: {
    type: 'localStorage'
  }
};
