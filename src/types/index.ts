/**
 * 类型定义统一导出
 */

// 笔记相关类型
export type {
  Note,
  AIOperationType,
  AIRequest,
  AIStreamChunk,
  AIResponse
} from './note';

// 配置相关类型
export type {
  StorageType,
  StorageConfig,
  LLMProvider,
  AppConfig
} from './config';

export { DEFAULT_APP_CONFIG } from './config';

// 服务接口
export type {
  INoteService,
  IAIService,
  IStorageService,
  ISyncService
} from '../services/interfaces';
