/**
 * 服务接口定义
 * 定义应用中各个服务层的接口规范
 */

import type { Note } from '../types/note';
import type { AIRequest, AIStreamChunk } from '../types/note';

/**
 * 笔记服务接口
 * 负责笔记的 CRUD 操作
 */
export interface INoteService {
  /**
   * 创建新笔记
   * @param title 笔记标题
   * @param content 笔记内容
   * @returns 创建的笔记对象
   */
  createNote(title: string, content: string): Promise<Note>;
  
  /**
   * 获取所有笔记
   * @returns 笔记列表
   */
  getAllNotes(): Promise<Note[]>;
  
  /**
   * 根据 ID 获取单个笔记
   * @param id 笔记 ID
   * @returns 笔记对象，如果不存在则返回 null
   */
  getNoteById(id: string): Promise<Note | null>;
  
  /**
   * 更新笔记
   * @param id 笔记 ID
   * @param updates 要更新的字段（部分更新）
   * @returns 更新后的笔记对象
   */
  updateNote(id: string, updates: Partial<Note>): Promise<Note>;
  
  /**
   * 删除笔记
   * @param id 笔记 ID
   */
  deleteNote(id: string): Promise<void>;
}

/**
 * AI 服务接口
 * 负责与 LLM API 交互
 */
export interface IAIService {
  /**
   * 流式处理文本
   * @param request AI 处理请求
   * @param onChunk 接收到文本块时的回调函数
   * @param onError 发生错误时的回调函数
   */
  processTextStream(
    request: AIRequest,
    onChunk: (chunk: AIStreamChunk) => void,
    onError: (error: Error) => void
  ): Promise<void>;
  
  /**
   * 取消当前的流式请求
   */
  cancelStream(): void;
}

/**
 * 存储服务接口
 * 负责数据的持久化存储
 */
export interface IStorageService {
  /**
   * 创建新笔记
   * @param note 要创建的笔记对象
   */
  createNote(note: Note): Promise<void>;
  
  /**
   * 更新笔记
   * @param note 要更新的笔记对象
   */
  updateNote(note: Note): Promise<void>;
  
  /**
   * 保存笔记（兼容旧接口，内部会判断创建或更新）
   * @param note 要保存的笔记对象
   */
  saveNote(note: Note): Promise<void>;
  
  /**
   * 加载所有笔记
   * @returns 笔记列表
   */
  loadNotes(): Promise<Note[]>;
  
  /**
   * 删除笔记
   * @param id 笔记 ID
   */
  deleteNote(id: string): Promise<void>;
  
  /**
   * 清空所有笔记
   */
  clearAll(): Promise<void>;
}

/**
 * 同步服务接口（可选）
 * 负责本地和远程数据的同步
 */
export interface ISyncService {
  /**
   * 同步本地笔记到远程
   * @param notes 要同步的笔记列表
   */
  syncToRemote(notes: Note[]): Promise<void>;
  
  /**
   * 从远程拉取笔记
   * @returns 远程笔记列表
   */
  syncFromRemote(): Promise<Note[]>;
  
  /**
   * 解决冲突（使用最后写入优先策略）
   * @param local 本地笔记列表
   * @param remote 远程笔记列表
   * @returns 解决冲突后的笔记列表
   */
  resolveConflicts(local: Note[], remote: Note[]): Note[];
}
