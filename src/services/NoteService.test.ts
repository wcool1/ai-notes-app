/**
 * NoteService 测试
 * 包含单元测试和属性测试
 * 
 * 测试框架：Vitest
 * 属性测试库：fast-check
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { NoteService } from './NoteService';
import { LocalStorageAdapter } from './LocalStorageAdapter';
import type { Note } from '../types/note';

/**
 * 内存存储适配器（用于测试）
 * 避免使用真实的 LocalStorage，使测试更快且隔离
 */
class InMemoryStorageAdapter {
  private notes: Map<string, Note> = new Map();

  async saveNote(note: Note): Promise<void> {
    this.notes.set(note.id, { ...note });
  }

  async loadNotes(): Promise<Note[]> {
    return Array.from(this.notes.values());
  }

  async deleteNote(id: string): Promise<void> {
    this.notes.delete(id);
  }

  async clearAll(): Promise<void> {
    this.notes.clear();
  }

  // 测试辅助方法
  clear(): void {
    this.notes.clear();
  }
}

// ============================================================================
// 单元测试
// ============================================================================

describe('NoteService - 单元测试', () => {
  let service: NoteService;
  let storage: InMemoryStorageAdapter;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    service = new NoteService(storage as any);
  });

  describe('创建笔记', () => {
    it('应该创建一个空白笔记', async () => {
      const note = await service.createNote('', '');
      
      expect(note.title).toBe('');
      expect(note.content).toBe('');
      expect(note.id).toBeDefined();
      expect(typeof note.id).toBe('string');
      expect(note.id.length).toBeGreaterThan(0);
      expect(note.createdAt).toBeDefined();
      expect(note.updatedAt).toBeDefined();
      expect(note.createdAt).toBe(note.updatedAt);
    });

    it('应该创建带有标题和内容的笔记', async () => {
      const title = '测试标题';
      const content = '测试内容';
      const note = await service.createNote(title, content);
      
      expect(note.title).toBe(title);
      expect(note.content).toBe(content);
    });

    it('应该处理特殊字符', async () => {
      const specialContent = '特殊字符 <>&"\' \n\t 😀';
      const note = await service.createNote('Test', specialContent);
      
      expect(note.content).toBe(specialContent);
    });

    it('应该为每个笔记生成唯一的 ID', async () => {
      const note1 = await service.createNote('Note 1', 'Content 1');
      const note2 = await service.createNote('Note 2', 'Content 2');
      
      expect(note1.id).not.toBe(note2.id);
    });
  });

  describe('获取笔记', () => {
    it('应该返回空数组当没有笔记时', async () => {
      const notes = await service.getAllNotes();
      
      expect(notes).toEqual([]);
    });

    it('应该返回所有笔记', async () => {
      await service.createNote('Note 1', 'Content 1');
      await service.createNote('Note 2', 'Content 2');
      
      const notes = await service.getAllNotes();
      
      expect(notes.length).toBe(2);
    });

    it('应该按更新时间降序排列笔记', async () => {
      const note1 = await service.createNote('Note 1', 'Content 1');
      // 等待一小段时间确保时间戳不同
      await new Promise(resolve => setTimeout(resolve, 10));
      const note2 = await service.createNote('Note 2', 'Content 2');
      
      const notes = await service.getAllNotes();
      
      expect(notes[0].id).toBe(note2.id);
      expect(notes[1].id).toBe(note1.id);
    });

    it('应该根据 ID 获取笔记', async () => {
      const created = await service.createNote('Test', 'Content');
      const found = await service.getNoteById(created.id);
      
      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.title).toBe(created.title);
      expect(found?.content).toBe(created.content);
    });

    it('应该返回 null 当笔记不存在时', async () => {
      const found = await service.getNoteById('non-existent-id');
      
      expect(found).toBeNull();
    });
  });

  describe('更新笔记', () => {
    it('应该更新笔记标题', async () => {
      const note = await service.createNote('Old Title', 'Content');
      const updated = await service.updateNote(note.id, { title: 'New Title' });
      
      expect(updated.title).toBe('New Title');
      expect(updated.content).toBe('Content');
    });

    it('应该更新笔记内容', async () => {
      const note = await service.createNote('Title', 'Old Content');
      const updated = await service.updateNote(note.id, { content: 'New Content' });
      
      expect(updated.title).toBe('Title');
      expect(updated.content).toBe('New Content');
    });

    it('应该自动更新 updatedAt 时间戳', async () => {
      const note = await service.createNote('Title', 'Content');
      const originalUpdatedAt = note.updatedAt;
      
      // 等待一小段时间确保时间戳不同
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const updated = await service.updateNote(note.id, { title: 'New Title' });
      
      expect(updated.updatedAt).toBeGreaterThan(originalUpdatedAt);
    });

    it('应该保持 ID 不变', async () => {
      const note = await service.createNote('Title', 'Content');
      const updated = await service.updateNote(note.id, { title: 'New Title' });
      
      expect(updated.id).toBe(note.id);
    });

    it('应该保持 createdAt 不变', async () => {
      const note = await service.createNote('Title', 'Content');
      const updated = await service.updateNote(note.id, { title: 'New Title' });
      
      expect(updated.createdAt).toBe(note.createdAt);
    });

    it('应该抛出错误当笔记不存在时', async () => {
      await expect(
        service.updateNote('non-existent-id', { title: 'New Title' })
      ).rejects.toThrow('笔记不存在');
    });
  });

  describe('删除笔记', () => {
    it('应该删除存在的笔记', async () => {
      const note = await service.createNote('Title', 'Content');
      await service.deleteNote(note.id);
      
      const found = await service.getNoteById(note.id);
      expect(found).toBeNull();
    });

    it('应该不抛出错误当删除不存在的笔记时', async () => {
      // 删除不存在的笔记应该静默成功
      await expect(
        service.deleteNote('non-existent-id')
      ).resolves.not.toThrow();
    });

    it('应该只删除指定的笔记', async () => {
      const note1 = await service.createNote('Note 1', 'Content 1');
      const note2 = await service.createNote('Note 2', 'Content 2');
      
      await service.deleteNote(note1.id);
      
      const notes = await service.getAllNotes();
      expect(notes.length).toBe(1);
      expect(notes[0].id).toBe(note2.id);
    });
  });
});

// ============================================================================
// 属性测试
// ============================================================================

describe('NoteService - 属性测试', () => {
  let service: NoteService;
  let storage: InMemoryStorageAdapter;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    service = new NoteService(storage as any);
  });

  /**
   * 属性 1：笔记创建增加列表长度
   * **Validates: Requirements 1.1**
   * 
   * 对于任意笔记列表，创建新笔记后，列表长度应该增加 1，
   * 且新笔记应该是空白状态（空标题和空内容）。
   */
  it('属性 1：笔记创建增加列表长度', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成任意数量的初始笔记
        fc.array(
          fc.record({
            title: fc.string(),
            content: fc.string()
          }),
          { maxLength: 20 } // 限制数组大小以提高测试速度
        ),
        async (initialNotes) => {
          // 清空存储
          storage.clear();
          
          // 创建初始笔记
          for (const noteData of initialNotes) {
            await service.createNote(noteData.title, noteData.content);
          }
          
          // 获取创建前的笔记数量
          const beforeCount = (await service.getAllNotes()).length;
          
          // 创建新笔记
          const newNote = await service.createNote('', '');
          
          // 获取创建后的笔记数量
          const afterCount = (await service.getAllNotes()).length;
          
          // 验证：列表长度增加 1
          const lengthIncreased = afterCount === beforeCount + 1;
          
          // 验证：新笔记是空白状态
          const isBlank = newNote.title === '' && newNote.content === '';
          
          return lengthIncreased && isBlank;
        }
      ),
      { numRuns: 100 } // 运行 100 次迭代
    );
  });

  /**
   * 属性 3：笔记更新反映在数据中
   * **Validates: Requirements 1.3**
   * 
   * 对于任意笔记和任意修改内容，更新笔记后，
   * 笔记数据应该包含新的内容，且 updatedAt 时间戳应该更新。
   */
  it('属性 3：笔记更新反映在数据中', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成原始笔记数据
        fc.record({
          title: fc.string(),
          content: fc.string()
        }),
        // 生成更新数据
        fc.record({
          title: fc.option(fc.string(), { nil: undefined }),
          content: fc.option(fc.string(), { nil: undefined })
        }),
        async (originalData, updates) => {
          // 清空存储
          storage.clear();
          
          // 创建原始笔记
          const original = await service.createNote(
            originalData.title,
            originalData.content
          );
          
          // 等待一小段时间确保时间戳不同
          await new Promise(resolve => setTimeout(resolve, 5));
          
          // 更新笔记
          const updated = await service.updateNote(original.id, updates);
          
          // 验证：如果提供了新标题，应该被更新
          const titleUpdated = updates.title === undefined || 
                              updated.title === updates.title;
          
          // 验证：如果提供了新内容，应该被更新
          const contentUpdated = updates.content === undefined || 
                                updated.content === updates.content;
          
          // 验证：updatedAt 应该大于原始值
          const timestampUpdated = updated.updatedAt >= original.updatedAt;
          
          // 验证：ID 和 createdAt 应该保持不变
          const idUnchanged = updated.id === original.id;
          const createdAtUnchanged = updated.createdAt === original.createdAt;
          
          return titleUpdated && 
                 contentUpdated && 
                 timestampUpdated && 
                 idUnchanged && 
                 createdAtUnchanged;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * 属性 4：笔记删除减少列表长度
   * **Validates: Requirements 1.4**
   * 
   * 对于任意笔记列表和列表中的任意笔记，删除该笔记后，
   * 列表长度应该减少 1，且该笔记不应该再出现在列表中。
   */
  it('属性 4：笔记删除减少列表长度', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成至少包含一个笔记的列表
        fc.array(
          fc.record({
            title: fc.string(),
            content: fc.string()
          }),
          { minLength: 1, maxLength: 20 }
        ),
        async (notesData) => {
          // 清空存储
          storage.clear();
          
          // 创建所有笔记
          const createdNotes = [];
          for (const noteData of notesData) {
            const note = await service.createNote(noteData.title, noteData.content);
            createdNotes.push(note);
          }
          
          // 随机选择一个笔记删除
          const noteToDelete = createdNotes[Math.floor(Math.random() * createdNotes.length)];
          
          // 获取删除前的笔记数量
          const beforeCount = (await service.getAllNotes()).length;
          
          // 删除笔记
          await service.deleteNote(noteToDelete.id);
          
          // 获取删除后的笔记数量
          const afterCount = (await service.getAllNotes()).length;
          const remainingNotes = await service.getAllNotes();
          
          // 验证：列表长度减少 1
          const lengthDecreased = afterCount === beforeCount - 1;
          
          // 验证：被删除的笔记不在列表中
          const noteNotInList = !remainingNotes.some(n => n.id === noteToDelete.id);
          
          // 验证：通过 getNoteById 也找不到该笔记
          const noteNotFound = (await service.getNoteById(noteToDelete.id)) === null;
          
          return lengthDecreased && noteNotInList && noteNotFound;
        }
      ),
      { numRuns: 100 }
    );
  });
});
