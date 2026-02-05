/**
 * 笔记数据模型
 * 定义笔记的核心数据结构
 */
export interface Note {
  /** 唯一标识符 (UUID) */
  id: string;
  
  /** 笔记标题 */
  title: string;
  
  /** 笔记内容 (Markdown 或纯文本) */
  content: string;
  
  /** 创建时间戳 (毫秒) */
  createdAt: number;
  
  /** 更新时间戳 (毫秒) */
  updatedAt: number;
  
  /** 分类（可选，单选） */
  category?: string;
  
  /** 标签（可选，多选） */
  tags?: string[];
  
  /** 同步状态（可选，用于云端同步） */
  syncStatus?: 'synced' | 'pending' | 'conflict';
}

/**
 * 标签配置
 */
export interface TagConfig {
  /** 标签名称 */
  name: string;
  
  /** 标签颜色 (hex) */
  color: string;
  
  /** 创建时间戳 */
  createdAt: number;
}

/**
 * 标签筛选模式
 */
export type TagFilterMode = 'AND' | 'OR';

/**
 * AI 处理操作类型
 */
export type AIOperationType = 'polish' | 'expand' | 'summarize' | 'custom';

/**
 * AI 处理请求
 * 定义发送给 AI 服务的请求数据
 */
export interface AIRequest {
  /** 要处理的文本内容 */
  content: string;
  
  /** 操作类型：润色、扩展或总结 */
  operation: AIOperationType;
  
  /** 上下文信息（可选） */
  context?: string;
}

/**
 * AI 响应流数据块
 * 用于流式显示 AI 响应
 */
export interface AIStreamChunk {
  /** 增量文本内容 */
  delta: string;
  
  /** 是否完成 */
  done: boolean;
}

/**
 * AI 响应完整数据
 */
export interface AIResponse {
  /** 完整的响应文本 */
  content: string;
  
  /** 是否成功 */
  success: boolean;
  
  /** 错误信息（如果失败） */
  error?: string;
}
