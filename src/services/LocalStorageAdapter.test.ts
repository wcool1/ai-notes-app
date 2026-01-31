/**
 * LocalStorageAdapter 测试
 * 包含单元测试和属性测试
 * 
 * 测试框架：Vitest
 * 属性测试库：fast-check
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { LocalStorageAdapter, StorageError } from './LocalStorageAdapter';
import type { Note } from '../types/note';

/**
 * 模拟 LocalStorage
 * 用于测试环境
 */
class MockLocalStorage {
  private store: Map<string, string> = new Map();
  private quotaExceeded = false;
  private accessDenied = false;

  getItem(key: string): string | null {
    if (this.accessDenied) {
      throw new DOMException('Access denied', 'SecurityError');
    }
    return this.store.get(key) || null;
  }

  setItem(key: string, value: string): void {
    if (this.accessDenied) {
      throw new DOMException('Access denied', 'SecurityError');
    }
    // 允许测试键通过，只在实际数据键上抛出配额错误
    if (this.quotaExceeded && key !== '__storage_test__') {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    }
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    if (this.accessDenied) {
      throw new DOMException('Access denied', 'SecurityError');
    }
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  // 测试辅助方法
  setQuotaExceeded(value: boolean): void {
    this.quotaExceeded = value;
  }

  setAccessDenied(value: boolean): void {
    this.accessDenied = value;
  }
}

// 全局 mock localStorage
let mockLocalStorage: MockLocalStorage;

beforeEach(() => {
  mockLocalStorage = new MockLocalStorage();
  global.localStorage = mockLocalStorage as any;
});

afterEach(() => {
  mockLocalStorage.clear();
});

// ============================================================================
// 单元测试
// ============================================================================

describe('LocalStorageAdapter - 单元测试', () => {
  let adapter: LocalStorageAdapter;

  beforeEach(() => {
    adapter = new LocalStorageAdapter();
  });

  describe('保存和加载笔记', () => {
    it('应该保存单个笔记', async () => {
      const note: Note = {
        id: 'test-id-1',
        title: '测试标题',
        content: '测试内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes).toHaveLength(1);
      expect(notes[0]).toEqual(note);
    });

    it('应该保存多个笔记', async () => {
      const note1: Note = {
        id: 'test-id-1',
        title: '笔记1',
        content: '内容1',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const note2: Note = {
        id: 'test-id-2',
        title: '笔记2',
        content: '内容2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note1);
      await adapter.saveNote(note2);
      const notes = await adapter.loadNotes();

      expect(notes).toHaveLength(2);
      expect(notes.find(n => n.id === note1.id)).toEqual(note1);
      expect(notes.find(n => n.id === note2.id)).toEqual(note2);
    });

    it('应该更新已存在的笔记', async () => {
      const note: Note = {
        id: 'test-id-1',
        title: '原标题',
        content: '原内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);

      const updatedNote: Note = {
        ...note,
        title: '新标题',
        content: '新内容',
        updatedAt: Date.now()
      };

      await adapter.saveNote(updatedNote);
      const notes = await adapter.loadNotes();

      expect(notes).toHaveLength(1);
      expect(notes[0].title).toBe('新标题');
      expect(notes[0].content).toBe('新内容');
    });

    it('应该返回空数组当没有笔记时', async () => {
      const notes = await adapter.loadNotes();
      expect(notes).toEqual([]);
    });
  });

  describe('特殊字符处理', () => {
    it('应该正确处理特殊字符', async () => {
      const specialChars = '特殊字符 <>&"\' \n\t\r 😀 🎉';
      const note: Note = {
        id: 'test-id-1',
        title: '特殊字符测试',
        content: specialChars,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].content).toBe(specialChars);
    });

    it('应该正确处理 Unicode 字符', async () => {
      const unicodeContent = '中文 日本語 한국어 العربية עברית';
      const note: Note = {
        id: 'test-id-1',
        title: 'Unicode 测试',
        content: unicodeContent,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].content).toBe(unicodeContent);
    });

    it('应该正确处理 JSON 特殊字符', async () => {
      const jsonSpecialChars = '{"key": "value", "array": [1, 2, 3]}';
      const note: Note = {
        id: 'test-id-1',
        title: 'JSON 测试',
        content: jsonSpecialChars,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].content).toBe(jsonSpecialChars);
    });

    it('应该正确处理空字符串', async () => {
      const note: Note = {
        id: 'test-id-1',
        title: '',
        content: '',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].title).toBe('');
      expect(notes[0].content).toBe('');
    });

    it('应该正确处理超长文本', async () => {
      const longContent = 'A'.repeat(10000);
      const note: Note = {
        id: 'test-id-1',
        title: '超长文本测试',
        content: longContent,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].content).toBe(longContent);
      expect(notes[0].content.length).toBe(10000);
    });
  });

  describe('删除笔记', () => {
    it('应该删除指定的笔记', async () => {
      const note1: Note = {
        id: 'test-id-1',
        title: '笔记1',
        content: '内容1',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const note2: Note = {
        id: 'test-id-2',
        title: '笔记2',
        content: '内容2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note1);
      await adapter.saveNote(note2);
      await adapter.deleteNote(note1.id);

      const notes = await adapter.loadNotes();
      expect(notes).toHaveLength(1);
      expect(notes[0].id).toBe(note2.id);
    });

    it('应该不抛出错误当删除不存在的笔记时', async () => {
      await expect(
        adapter.deleteNote('non-existent-id')
      ).resolves.not.toThrow();
    });

    it('应该能够删除所有笔记', async () => {
      const note1: Note = {
        id: 'test-id-1',
        title: '笔记1',
        content: '内容1',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const note2: Note = {
        id: 'test-id-2',
        title: '笔记2',
        content: '内容2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note1);
      await adapter.saveNote(note2);
      await adapter.deleteNote(note1.id);
      await adapter.deleteNote(note2.id);

      const notes = await adapter.loadNotes();
      expect(notes).toEqual([]);
    });
  });

  describe('清空所有笔记', () => {
    it('应该清空所有笔记', async () => {
      const note1: Note = {
        id: 'test-id-1',
        title: '笔记1',
        content: '内容1',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const note2: Note = {
        id: 'test-id-2',
        title: '笔记2',
        content: '内容2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note1);
      await adapter.saveNote(note2);
      await adapter.clearAll();

      const notes = await adapter.loadNotes();
      expect(notes).toEqual([]);
    });

    it('应该不抛出错误当清空空列表时', async () => {
      await expect(adapter.clearAll()).resolves.not.toThrow();
    });
  });

  describe('存储失败场景', () => {
    it('应该抛出 StorageError 当配额超限时', async () => {
      // 先保存一个笔记，然后再设置配额超限
      const note: Note = {
        id: 'test-id-1',
        title: '测试',
        content: '内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // 第一次保存成功
      await adapter.saveNote(note);
      
      // 设置配额超限
      mockLocalStorage.setQuotaExceeded(true);

      // 第二次保存应该失败
      const note2: Note = {
        id: 'test-id-2',
        title: '测试2',
        content: '内容2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await expect(adapter.saveNote(note2)).rejects.toThrow(StorageError);
      await expect(adapter.saveNote(note2)).rejects.toThrow('存储空间已满');
    });

    it('应该抛出 StorageError 当访问被拒绝时', async () => {
      mockLocalStorage.setAccessDenied(true);

      const note: Note = {
        id: 'test-id-1',
        title: '测试',
        content: '内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await expect(adapter.saveNote(note)).rejects.toThrow(StorageError);
    });

    it('应该抛出 StorageError 当数据格式不正确时', async () => {
      // 手动设置无效的数据格式
      localStorage.setItem('ai-notes-app:notes', 'invalid json');

      await expect(adapter.loadNotes()).rejects.toThrow(StorageError);
      await expect(adapter.loadNotes()).rejects.toThrow('无法解析存储的数据');
    });

    it('应该抛出 StorageError 当数据不是数组时', async () => {
      // 手动设置非数组数据
      localStorage.setItem('ai-notes-app:notes', '{"key": "value"}');

      await expect(adapter.loadNotes()).rejects.toThrow(StorageError);
      await expect(adapter.loadNotes()).rejects.toThrow('数据格式不正确');
    });

    it('StorageError 应该包含错误代码', async () => {
      // 先保存一个笔记，然后再设置配额超限
      const note: Note = {
        id: 'test-id-1',
        title: '测试',
        content: '内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      // 第一次保存成功
      await adapter.saveNote(note);
      
      // 设置配额超限
      mockLocalStorage.setQuotaExceeded(true);

      // 第二次保存应该失败
      const note2: Note = {
        id: 'test-id-2',
        title: '测试2',
        content: '内容2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      try {
        await adapter.saveNote(note2);
        expect.fail('应该抛出错误');
      } catch (error) {
        expect(error).toBeInstanceOf(StorageError);
        expect((error as StorageError).code).toBe('QUOTA_EXCEEDED');
      }
    });
  });

  describe('边缘情况', () => {
    it('应该处理时间戳为 0 的情况', async () => {
      const note: Note = {
        id: 'test-id-1',
        title: '测试',
        content: '内容',
        createdAt: 0,
        updatedAt: 0
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].createdAt).toBe(0);
      expect(notes[0].updatedAt).toBe(0);
    });

    it('应该处理包含 syncStatus 的笔记', async () => {
      const note: Note = {
        id: 'test-id-1',
        title: '测试',
        content: '内容',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        syncStatus: 'synced'
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].syncStatus).toBe('synced');
    });

    it('应该处理非常大的 ID', async () => {
      const longId = 'a'.repeat(1000);
      const note: Note = {
        id: longId,
        title: '测试',
        content: '内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      await adapter.saveNote(note);
      const notes = await adapter.loadNotes();

      expect(notes[0].id).toBe(longId);
    });
  });
});

// ============================================================================
// 属性测试
// ============================================================================

describe('LocalStorageAdapter - 属性测试', () => {
  let adapter: LocalStorageAdapter;

  beforeEach(() => {
    adapter = new LocalStorageAdapter();
    mockLocalStorage.clear();
  });

  /**
   * 属性 5：本地存储往返一致性
   * **Validates: Requirements 2.1, 2.2, 5.3**
   * 
   * 对于任意笔记，保存到本地存储后再加载，应该得到相同的笔记数据
   * （id、title、content、createdAt、updatedAt 都相同）。
   */
  it('属性 5：本地存储往返一致性', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成任意笔记
        fc.record({
          id: fc.string({ minLength: 1 }),
          title: fc.string(),
          content: fc.string(),
          createdAt: fc.integer({ min: 0, max: Date.now() }),
          updatedAt: fc.integer({ min: 0, max: Date.now() }),
          syncStatus: fc.option(
            fc.constantFrom('synced' as const, 'pending' as const, 'conflict' as const),
            { nil: undefined }
          )
        }),
        async (note) => {
          // 清空存储
          mockLocalStorage.clear();
          
          // 保存笔记
          await adapter.saveNote(note);
          
          // 加载笔记
          const loaded = await adapter.loadNotes();
          const loadedNote = loaded.find(n => n.id === note.id);
          
          // 验证：笔记存在
          if (!loadedNote) {
            return false;
          }
          
          // 验证：所有字段都相同
          const idMatches = loadedNote.id === note.id;
          const titleMatches = loadedNote.title === note.title;
          const contentMatches = loadedNote.content === note.content;
          const createdAtMatches = loadedNote.createdAt === note.createdAt;
          const updatedAtMatches = loadedNote.updatedAt === note.updatedAt;
          const syncStatusMatches = loadedNote.syncStatus === note.syncStatus;
          
          return idMatches && 
                 titleMatches && 
                 contentMatches && 
                 createdAtMatches && 
                 updatedAtMatches && 
                 syncStatusMatches;
        }
      ),
      { numRuns: 100 } // 运行 100 次迭代
    );
  });

  /**
   * 属性测试：多个笔记的往返一致性
   * 
   * 对于任意笔记列表，保存所有笔记后再加载，
   * 应该得到相同的笔记列表（顺序可能不同）。
   */
  it('属性测试：多个笔记的往返一致性', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成任意笔记列表（确保 ID 唯一）
        fc.uniqueArray(
          fc.record({
            id: fc.string({ minLength: 1 }),
            title: fc.string(),
            content: fc.string(),
            createdAt: fc.integer({ min: 0, max: Date.now() }),
            updatedAt: fc.integer({ min: 0, max: Date.now() })
          }),
          {
            selector: (note) => note.id,
            maxLength: 20
          }
        ),
        async (notes) => {
          // 清空存储
          mockLocalStorage.clear();
          
          // 保存所有笔记
          for (const note of notes) {
            await adapter.saveNote(note);
          }
          
          // 加载笔记
          const loaded = await adapter.loadNotes();
          
          // 验证：数量相同
          if (loaded.length !== notes.length) {
            return false;
          }
          
          // 验证：每个笔记都存在且数据相同
          for (const note of notes) {
            const loadedNote = loaded.find(n => n.id === note.id);
            if (!loadedNote) {
              return false;
            }
            
            if (loadedNote.title !== note.title ||
                loadedNote.content !== note.content ||
                loadedNote.createdAt !== note.createdAt ||
                loadedNote.updatedAt !== note.updatedAt) {
              return false;
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * 属性测试：更新笔记的往返一致性
   * 
   * 对于任意笔记，先保存，再更新，再加载，
   * 应该得到更新后的笔记数据。
   */
  it('属性测试：更新笔记的往返一致性', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成原始笔记
        fc.record({
          id: fc.string({ minLength: 1 }),
          title: fc.string(),
          content: fc.string(),
          createdAt: fc.integer({ min: 0, max: Date.now() }),
          updatedAt: fc.integer({ min: 0, max: Date.now() })
        }),
        // 生成更新后的笔记（相同 ID）
        fc.record({
          title: fc.string(),
          content: fc.string(),
          updatedAt: fc.integer({ min: 0, max: Date.now() })
        }),
        async (originalNote, updates) => {
          // 清空存储
          mockLocalStorage.clear();
          
          // 保存原始笔记
          await adapter.saveNote(originalNote);
          
          // 创建更新后的笔记
          const updatedNote: Note = {
            ...originalNote,
            ...updates
          };
          
          // 保存更新后的笔记
          await adapter.saveNote(updatedNote);
          
          // 加载笔记
          const loaded = await adapter.loadNotes();
          const loadedNote = loaded.find(n => n.id === originalNote.id);
          
          // 验证：笔记存在
          if (!loadedNote) {
            return false;
          }
          
          // 验证：只有一个笔记（没有重复）
          const count = loaded.filter(n => n.id === originalNote.id).length;
          if (count !== 1) {
            return false;
          }
          
          // 验证：数据是更新后的数据
          return loadedNote.title === updatedNote.title &&
                 loadedNote.content === updatedNote.content &&
                 loadedNote.updatedAt === updatedNote.updatedAt &&
                 loadedNote.id === updatedNote.id &&
                 loadedNote.createdAt === updatedNote.createdAt;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * 属性测试：删除笔记后不应该再加载到
   * 
   * 对于任意笔记列表和其中的任意笔记，
   * 删除该笔记后，加载的列表中不应该包含该笔记。
   */
  it('属性测试：删除笔记后不应该再加载到', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成至少包含一个笔记的列表
        fc.uniqueArray(
          fc.record({
            id: fc.string({ minLength: 1 }),
            title: fc.string(),
            content: fc.string(),
            createdAt: fc.integer({ min: 0, max: Date.now() }),
            updatedAt: fc.integer({ min: 0, max: Date.now() })
          }),
          {
            selector: (note) => note.id,
            minLength: 1,
            maxLength: 20
          }
        ),
        async (notes) => {
          // 清空存储
          mockLocalStorage.clear();
          
          // 保存所有笔记
          for (const note of notes) {
            await adapter.saveNote(note);
          }
          
          // 随机选择一个笔记删除
          const noteToDelete = notes[Math.floor(Math.random() * notes.length)];
          
          // 删除笔记
          await adapter.deleteNote(noteToDelete.id);
          
          // 加载笔记
          const loaded = await adapter.loadNotes();
          
          // 验证：数量减少 1
          if (loaded.length !== notes.length - 1) {
            return false;
          }
          
          // 验证：被删除的笔记不在列表中
          const deletedNoteExists = loaded.some(n => n.id === noteToDelete.id);
          if (deletedNoteExists) {
            return false;
          }
          
          // 验证：其他笔记都还在
          for (const note of notes) {
            if (note.id === noteToDelete.id) {
              continue;
            }
            
            const loadedNote = loaded.find(n => n.id === note.id);
            if (!loadedNote) {
              return false;
            }
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * 属性测试：清空后应该返回空列表
   * 
   * 对于任意笔记列表，保存后清空，
   * 再加载应该得到空列表。
   */
  it('属性测试：清空后应该返回空列表', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成任意笔记列表
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1 }),
            title: fc.string(),
            content: fc.string(),
            createdAt: fc.integer({ min: 0, max: Date.now() }),
            updatedAt: fc.integer({ min: 0, max: Date.now() })
          }),
          { maxLength: 20 }
        ),
        async (notes) => {
          // 清空存储
          mockLocalStorage.clear();
          
          // 保存所有笔记
          for (const note of notes) {
            await adapter.saveNote(note);
          }
          
          // 清空
          await adapter.clearAll();
          
          // 加载笔记
          const loaded = await adapter.loadNotes();
          
          // 验证：返回空列表
          return loaded.length === 0;
        }
      ),
      { numRuns: 100 }
    );
  });
});
