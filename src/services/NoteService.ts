/**
 * NoteService
 * 实现笔记的 CRUD 操作
 * 
 * 功能：
 * - 创建笔记（生成 UUID、时间戳）
 * - 获取所有笔记
 * - 根据 ID 获取单个笔记
 * - 更新笔记（自动更新 updatedAt）
 * - 删除笔记
 * - 集成 StorageService 进行数据持久化
 */

import type { Note } from '../types/note';
import type { INoteService, IStorageService } from './interfaces';

/**
 * 生成 UUID v4
 * @returns UUID 字符串
 */
function generateUUID(): string {
  // 使用 crypto.randomUUID() 如果可用（现代浏览器）
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // 降级方案：使用传统的 UUID v4 生成算法
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * 笔记服务错误类型
 */
export class NoteServiceError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'NoteServiceError';
  }
}

/**
 * 笔记服务实现
 * 实现 INoteService 接口
 */
export class NoteService implements INoteService {
  private storageService: IStorageService;

  /**
   * 构造函数
   * @param storageService 存储服务实例
   */
  constructor(storageService: IStorageService) {
    this.storageService = storageService;
  }

  /**
   * 创建新笔记
   * @param title 笔记标题
   * @param content 笔记内容
   * @returns 创建的笔记对象
   */
  async createNote(title: string, content: string): Promise<Note> {
    try {
      // 生成当前时间戳
      const now = Date.now();
      
      // 创建笔记对象
      const note: Note = {
        id: generateUUID(),
        title,
        content,
        createdAt: now,
        updatedAt: now
      };
      
      // 使用 createNote 方法保存到存储
      await this.storageService.createNote(note);
      
      return note;
    } catch (error) {
      throw new NoteServiceError(
        `创建笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'CREATE_ERROR'
      );
    }
  }

  /**
   * 获取所有笔记
   * @returns 笔记列表，按更新时间降序排列
   */
  async getAllNotes(): Promise<Note[]> {
    try {
      const notes = await this.storageService.loadNotes();
      
      // 按更新时间降序排列（最新的在前面）
      return notes.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (error) {
      throw new NoteServiceError(
        `获取笔记列表失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'GET_ALL_ERROR'
      );
    }
  }

  /**
   * 根据 ID 获取单个笔记
   * @param id 笔记 ID
   * @returns 笔记对象，如果不存在则返回 null
   */
  async getNoteById(id: string): Promise<Note | null> {
    try {
      const notes = await this.storageService.loadNotes();
      const note = notes.find(n => n.id === id);
      
      return note || null;
    } catch (error) {
      throw new NoteServiceError(
        `获取笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'GET_BY_ID_ERROR'
      );
    }
  }

  /**
   * 更新笔记
   * @param id 笔记 ID
   * @param updates 要更新的字段（部分更新）
   * @returns 更新后的笔记对象
   * @throws NoteServiceError 当笔记不存在时
   */
  async updateNote(id: string, updates: Partial<Note>): Promise<Note> {
    try {
      // 构建更新后的笔记对象
      // 注意：这里假设调用方已经提供了必要的字段
      const updatedNote: Note = {
        id,
        title: updates.title || '',
        content: updates.content || '',
        createdAt: updates.createdAt || Date.now(),
        updatedAt: Date.now(), // 自动更新修改时间
        ...updates
      };
      
      // 使用 updateNote 方法保存到存储
      await this.storageService.updateNote(updatedNote);
      
      return updatedNote;
    } catch (error) {
      // 如果是 NoteServiceError，直接抛出
      if (error instanceof NoteServiceError) {
        throw error;
      }
      
      throw new NoteServiceError(
        `更新笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'UPDATE_ERROR'
      );
    }
  }

  /**
   * 删除笔记
   * @param id 笔记 ID
   */
  async deleteNote(id: string): Promise<void> {
    try {
      await this.storageService.deleteNote(id);
    } catch (error) {
      throw new NoteServiceError(
        `删除笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'DELETE_ERROR'
      );
    }
  }
}
