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
 * 支持国际和国内主流 LLM 服务
 */
export type LLMProvider = 
  // 国际提供商
  | 'openai'      // OpenAI (GPT-3.5, GPT-4)
  | 'anthropic'   // Anthropic (Claude)
  | 'gemini'      // Google (Gemini)
  // 国内提供商
  | 'deepseek'    // DeepSeek (深度求索)
  | 'kimi'        // 月之暗面 (Kimi)
  | 'qwen'        // 阿里云 (通义千问)
  | 'ernie'       // 百度 (文心一言)
  | 'spark'       // 讯飞 (星火)
  | 'chatglm'     // 智谱 (ChatGLM)
  | 'baichuan'    // 百川智能
  | 'minimax'     // MiniMax
  | 'custom';     // 自定义 API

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
  
  /** 自定义 API 端点（当 provider 为 'custom' 时使用） */
  customApiUrl?: string;
  
  /** 存储配置 */
  storageConfig: StorageConfig;
}

/**
 * 默认应用配置
 */
export const DEFAULT_APP_CONFIG: Partial<AppConfig> = {
  llmProvider: 'deepseek',
  llmModel: 'deepseek-chat',
  storageConfig: {
    type: 'localStorage'
  }
};

/**
 * LLM 提供商信息
 */
export interface LLMProviderInfo {
  id: LLMProvider;
  name: string;
  description: string;
  apiUrl: string;
  defaultModel: string;
  models: string[];
  requiresApiKey: boolean;
  documentationUrl: string;
}

/**
 * 支持的 LLM 提供商列表
 */
export const LLM_PROVIDERS: LLMProviderInfo[] = [
  // 国内提供商
  {
    id: 'deepseek',
    name: 'DeepSeek (深度求索)',
    description: '高性能大语言模型',
    apiUrl: 'https://api.deepseek.com/v1/chat/completions',
    defaultModel: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner', 'deepseek-coder'],
    requiresApiKey: true,
    documentationUrl: 'https://platform.deepseek.com/api-docs'
  },
  {
    id: 'kimi',
    name: 'Kimi (月之暗面)',
    description: '支持超长上下文的智能助手',
    apiUrl: 'https://api.moonshot.cn/v1/chat/completions',
    defaultModel: 'kimi-k2',
    models: ['kimi-k2', 'kimi-k2.5', 'moonshot-v1-8k', 'moonshot-v1-32k', 'moonshot-v1-128k'],
    requiresApiKey: true,
    documentationUrl: 'https://platform.moonshot.cn/docs'
  },
  {
    id: 'qwen',
    name: '通义千问 (阿里云)',
    description: '阿里云大语言模型',
    apiUrl: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
    defaultModel: 'qwen-max',
    models: ['qwen-max', 'qwen-plus', 'qwen-turbo', 'qwen2.5-72b', 'qwen2.5-coder', 'qwen3-235b'],
    requiresApiKey: true,
    documentationUrl: 'https://help.aliyun.com/zh/dashscope'
  },
  {
    id: 'chatglm',
    name: 'ChatGLM (智谱AI)',
    description: '智谱 AI 大语言模型',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    defaultModel: 'glm-4.5',
    models: ['glm-4.5', 'glm-4.5-air', 'glm-4.5-flash', 'glm-4', 'glm-4-air', 'glm-4-flash'],
    requiresApiKey: true,
    documentationUrl: 'https://open.bigmodel.cn/dev/api'
  },
  {
    id: 'ernie',
    name: '文心一言 (百度)',
    description: '百度大语言模型',
    apiUrl: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat',
    defaultModel: 'ernie-bot-turbo',
    models: ['ernie-bot', 'ernie-bot-turbo', 'ernie-bot-4', 'ernie-bot-8k'],
    requiresApiKey: true,
    documentationUrl: 'https://cloud.baidu.com/doc/WENXINWORKSHOP'
  },
  {
    id: 'baichuan',
    name: '百川智能',
    description: '百川大语言模型',
    apiUrl: 'https://api.baichuan-ai.com/v1/chat/completions',
    defaultModel: 'Baichuan2-Turbo',
    models: ['Baichuan2-Turbo', 'Baichuan2-Turbo-192k', 'Baichuan3-Turbo', 'Baichuan3-Turbo-128k'],
    requiresApiKey: true,
    documentationUrl: 'https://platform.baichuan-ai.com/docs'
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    description: 'MiniMax 大语言模型',
    apiUrl: 'https://api.minimax.chat/v1/text/chatcompletion_v2',
    defaultModel: 'abab6-chat',
    models: ['abab5.5-chat', 'abab5.5s-chat', 'abab6-chat'],
    requiresApiKey: true,
    documentationUrl: 'https://www.minimaxi.com/document'
  },
  {
    id: 'spark',
    name: '讯飞星火',
    description: '科大讯飞大语言模型',
    apiUrl: 'wss://spark-api.xf-yun.com/v3.5/chat',
    defaultModel: 'spark-v3.5',
    models: ['spark-v1.5', 'spark-v2.0', 'spark-v3.0', 'spark-v3.5'],
    requiresApiKey: true,
    documentationUrl: 'https://www.xfyun.cn/doc/spark/Web.html'
  },
  
  // 国际提供商
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT系列模型',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4.1-mini',
    models: ['gpt-4.1', 'gpt-4.1-mini', 'gpt-4.1-nano', 'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    requiresApiKey: true,
    documentationUrl: 'https://platform.openai.com/docs'
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    description: 'Claude 系列模型',
    apiUrl: 'https://api.anthropic.com/v1/messages',
    defaultModel: 'claude-sonnet-4.5',
    models: ['claude-opus-4.5', 'claude-sonnet-4.5', 'claude-haiku-4.5', 'claude-opus-4', 'claude-sonnet-4', 'claude-3-5-sonnet-20241022', 'claude-3-opus-20240229'],
    requiresApiKey: true,
    documentationUrl: 'https://docs.anthropic.com'
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Gemini 系列模型',
    apiUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash'],
    requiresApiKey: true,
    documentationUrl: 'https://ai.google.dev/docs'
  },
  {
    id: 'custom',
    name: '自定义 API',
    description: '兼容 OpenAI 格式的自定义 API',
    apiUrl: '',
    defaultModel: 'custom-model',
    models: [],
    requiresApiKey: false,
    documentationUrl: ''
  }
];

/**
 * 根据提供商 ID 获取提供商信息
 */
export function getLLMProviderInfo(providerId: LLMProvider): LLMProviderInfo | undefined {
  return LLM_PROVIDERS.find(p => p.id === providerId);
}

/**
 * 获取提供商的默认模型
 */
export function getDefaultModel(providerId: LLMProvider): string {
  const provider = getLLMProviderInfo(providerId);
  return provider?.defaultModel || 'gpt-3.5-turbo';
}
