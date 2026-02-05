/**
 * LocalStorageAdapter
 * 实现基于浏览器 LocalStorage 的数据持久化
 * 
 * 功能：
 * - 保存笔记到 LocalStorage
 * - 从 LocalStorage 加载笔记
 * - 删除指定笔记
 * - 清空所有笔记
 * - 处理 JSON 序列化/反序列化
 * - 错误处理（配额超限、访问被拒绝等）
 */

import type { Note } from '../types/note';
import type { IStorageService } from './interfaces';

/**
 * LocalStorage 存储键名
 */
const STORAGE_KEY = 'ai-notes-app:notes';

/**
 * 存储错误类型
 */
export class StorageError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'StorageError';
  }
}

/**
 * LocalStorage 适配器
 * 实现 IStorageService 接口
 */
export class LocalStorageAdapter implements IStorageService {
  /**
   * 检查 LocalStorage 是否可用
   * @returns 是否可用
   */
  private isLocalStorageAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * 从 LocalStorage 读取所有笔记数据
   * @returns 笔记数组
   * @throws StorageError 当读取或解析失败时
   */
  private readNotesFromStorage(): Note[] {
    try {
      // 检查 LocalStorage 是否可用
      if (!this.isLocalStorageAvailable()) {
        throw new StorageError(
          'LocalStorage 不可用，可能被浏览器禁用或在隐私模式下',
          'STORAGE_UNAVAILABLE'
        );
      }

      const data = localStorage.getItem(STORAGE_KEY);
      
      // 如果没有数据，返回空数组
      if (!data) {
        return [];
      }

      // 解析 JSON 数据
      const notes = JSON.parse(data);
      
      // 验证数据格式
      if (!Array.isArray(notes)) {
        throw new StorageError(
          '存储的数据格式不正确，期望数组类型',
          'INVALID_DATA_FORMAT'
        );
      }

      return notes;
    } catch (error) {
      // 如果是 StorageError，直接抛出
      if (error instanceof StorageError) {
        throw error;
      }

      // JSON 解析错误
      if (error instanceof SyntaxError) {
        throw new StorageError(
          '无法解析存储的数据，数据可能已损坏',
          'PARSE_ERROR'
        );
      }

      // 其他错误
      throw new StorageError(
        `读取数据失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'READ_ERROR'
      );
    }
  }

  /**
   * 将笔记数据写入 LocalStorage
   * @param notes 笔记数组
   * @throws StorageError 当写入失败时
   */
  private writeNotesToStorage(notes: Note[]): void {
    try {
      // 检查 LocalStorage 是否可用
      if (!this.isLocalStorageAvailable()) {
        throw new StorageError(
          'LocalStorage 不可用，可能被浏览器禁用或在隐私模式下',
          'STORAGE_UNAVAILABLE'
        );
      }

      // 序列化为 JSON
      const data = JSON.stringify(notes);
      
      // 写入 LocalStorage
      localStorage.setItem(STORAGE_KEY, data);
    } catch (error) {
      // 如果是 StorageError，直接抛出
      if (error instanceof StorageError) {
        throw error;
      }

      // 配额超限错误
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new StorageError(
          'LocalStorage 存储空间已满，请删除一些笔记或清理浏览器数据',
          'QUOTA_EXCEEDED'
        );
      }

      // 其他 DOMException 错误
      if (error instanceof DOMException) {
        throw new StorageError(
          `存储访问被拒绝: ${error.message}`,
          'ACCESS_DENIED'
        );
      }

      // 其他错误
      throw new StorageError(
        `写入数据失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'WRITE_ERROR'
      );
    }
  }

  /**
   * 创建新笔记
   * @param note 要创建的笔记对象
   */
  async createNote(note: Note): Promise<void> {
    try {
      // 读取现有笔记
      const notes = this.readNotesFromStorage();
      
      // 检查是否已存在相同 ID 的笔记
      const existingIndex = notes.findIndex(n => n.id === note.id);
      
      if (existingIndex >= 0) {
        throw new StorageError(
          `笔记 ID 已存在: ${note.id}`,
          'DUPLICATE_ID'
        );
      }
      
      // 添加新笔记
      notes.push(note);
      
      // 写入存储
      this.writeNotesToStorage(notes);
    } catch (error) {
      // 重新抛出 StorageError
      if (error instanceof StorageError) {
        throw error;
      }
      
      // 包装其他错误
      throw new StorageError(
        `创建笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'CREATE_ERROR'
      );
    }
  }

  /**
   * 更新笔记
   * @param note 要更新的笔记对象
   */
  async updateNote(note: Note): Promise<void> {
    try {
      // 读取现有笔记
      const notes = this.readNotesFromStorage();
      
      // 查找要更新的笔记
      const existingIndex = notes.findIndex(n => n.id === note.id);
      
      if (existingIndex < 0) {
        throw new StorageError(
          `笔记不存在: ${note.id}`,
          'NOTE_NOT_FOUND'
        );
      }
      
      // 更新笔记
      notes[existingIndex] = note;
      
      // 写入存储
      this.writeNotesToStorage(notes);
    } catch (error) {
      // 重新抛出 StorageError
      if (error instanceof StorageError) {
        throw error;
      }
      
      // 包装其他错误
      throw new StorageError(
        `更新笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'UPDATE_ERROR'
      );
    }
  }

  /**
   * 保存笔记
   * 如果笔记已存在（相同 ID），则更新；否则添加新笔记
   * @param note 要保存的笔记对象
   */
  async saveNote(note: Note): Promise<void> {
    try {
      // 读取现有笔记
      const notes = this.readNotesFromStorage();
      
      // 查找是否已存在相同 ID 的笔记
      const existingIndex = notes.findIndex(n => n.id === note.id);
      
      if (existingIndex >= 0) {
        // 更新现有笔记
        notes[existingIndex] = note;
      } else {
        // 添加新笔记
        notes.push(note);
      }
      
      // 写入存储
      this.writeNotesToStorage(notes);
    } catch (error) {
      // 重新抛出 StorageError
      if (error instanceof StorageError) {
        throw error;
      }
      
      // 包装其他错误
      throw new StorageError(
        `保存笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'SAVE_ERROR'
      );
    }
  }

  /**
   * 加载所有笔记
   * @returns 笔记列表
   */
  async loadNotes(): Promise<Note[]> {
    try {
      return this.readNotesFromStorage();
    } catch (error) {
      // 重新抛出 StorageError
      if (error instanceof StorageError) {
        throw error;
      }
      
      // 包装其他错误
      throw new StorageError(
        `加载笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'LOAD_ERROR'
      );
    }
  }

  /**
   * 删除笔记
   * @param id 笔记 ID
   */
  async deleteNote(id: string): Promise<void> {
    try {
      // 读取现有笔记
      const notes = this.readNotesFromStorage();
      
      // 过滤掉要删除的笔记
      const filteredNotes = notes.filter(n => n.id !== id);
      
      // 写入存储
      this.writeNotesToStorage(filteredNotes);
    } catch (error) {
      // 重新抛出 StorageError
      if (error instanceof StorageError) {
        throw error;
      }
      
      // 包装其他错误
      throw new StorageError(
        `删除笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'DELETE_ERROR'
      );
    }
  }

  /**
   * 清空所有笔记
   */
  async clearAll(): Promise<void> {
    try {
      // 检查 LocalStorage 是否可用
      if (!this.isLocalStorageAvailable()) {
        throw new StorageError(
          'LocalStorage 不可用，可能被浏览器禁用或在隐私模式下',
          'STORAGE_UNAVAILABLE'
        );
      }

      // 删除存储键
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // 重新抛出 StorageError
      if (error instanceof StorageError) {
        throw error;
      }
      
      // 包装其他错误
      throw new StorageError(
        `清空笔记失败: ${error instanceof Error ? error.message : '未知错误'}`,
        'CLEAR_ERROR'
      );
    }
  }
}
