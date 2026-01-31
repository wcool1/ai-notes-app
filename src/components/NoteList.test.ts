/**
 * NoteList 组件测试
 * 
 * 测试内容：
 * - 组件渲染
 * - 创建和删除按钮交互
 * - 笔记选择功能
 * 
 * 验证需求：1.1, 1.4
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/vue';
import NoteList from './NoteList.vue';
import type { Note } from '../types/note';

describe('NoteList Component', () => {
  // 测试数据
  const mockNotes: Note[] = [
    {
      id: '1',
      title: '测试笔记 1',
      content: '这是测试内容 1',
      createdAt: Date.now() - 1000 * 60 * 60, // 1 小时前
      updatedAt: Date.now() - 1000 * 60 * 60
    },
    {
      id: '2',
      title: '测试笔记 2',
      content: '这是测试内容 2',
      createdAt: Date.now() - 1000 * 60 * 60 * 24, // 1 天前
      updatedAt: Date.now() - 1000 * 60 * 60 * 24
    },
    {
      id: '3',
      title: '',
      content: '没有标题的笔记',
      createdAt: Date.now() - 1000 * 60, // 1 分钟前
      updatedAt: Date.now() - 1000 * 60
    }
  ];

  describe('渲染测试', () => {
    it('应该渲染笔记列表标题', () => {
      render(NoteList, {
        props: {
          notes: []
        }
      });

      expect(screen.getByText('我的笔记')).toBeTruthy();
    });

    it('应该渲染创建笔记按钮', () => {
      render(NoteList, {
        props: {
          notes: []
        }
      });

      const createButton = screen.getByLabelText('创建新笔记');
      expect(createButton).toBeTruthy();
    });

    it('当笔记列表为空时应该显示空状态', () => {
      render(NoteList, {
        props: {
          notes: []
        }
      });

      expect(screen.getByText('还没有笔记')).toBeTruthy();
      expect(screen.getByText('点击"新建笔记"开始创建')).toBeTruthy();
    });

    it('应该渲染所有笔记项', () => {
      render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      expect(screen.getByText('测试笔记 1')).toBeTruthy();
      expect(screen.getByText('测试笔记 2')).toBeTruthy();
      // 没有标题的笔记应该显示内容预览
      expect(screen.getByText('没有标题的笔记')).toBeTruthy();
    });

    it('应该为每个笔记渲染删除按钮', () => {
      render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const deleteButtons = screen.getAllByLabelText('删除笔记');
      expect(deleteButtons.length).toBe(mockNotes.length);
    });

    it('应该高亮显示选中的笔记', () => {
      const { container } = render(NoteList, {
        props: {
          notes: mockNotes,
          selectedNoteId: '1'
        }
      });

      const selectedNote = container.querySelector('.note-item-selected');
      expect(selectedNote).toBeTruthy();
    });
  });

  describe('创建笔记功能', () => {
    it('点击创建按钮应该触发 note-create 事件', async () => {
      const { emitted } = render(NoteList, {
        props: {
          notes: []
        }
      });

      const createButton = screen.getByLabelText('创建新笔记');
      await fireEvent.click(createButton);

      expect(emitted()['note-create']).toBeTruthy();
      expect(emitted()['note-create'].length).toBe(1);
    });
  });

  describe('选择笔记功能', () => {
    it('点击笔记项应该触发 note-select 事件', async () => {
      const { emitted } = render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const firstNote = screen.getByText('测试笔记 1').closest('.note-item');
      expect(firstNote).toBeTruthy();
      
      await fireEvent.click(firstNote!);

      expect(emitted()['note-select']).toBeTruthy();
      expect(emitted()['note-select'][0]).toEqual(['1']);
    });

    it('点击不同的笔记应该触发不同的 note-select 事件', async () => {
      const { emitted } = render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const firstNote = screen.getByText('测试笔记 1').closest('.note-item');
      const secondNote = screen.getByText('测试笔记 2').closest('.note-item');

      await fireEvent.click(firstNote!);
      await fireEvent.click(secondNote!);

      expect(emitted()['note-select'].length).toBe(2);
      expect(emitted()['note-select'][0]).toEqual(['1']);
      expect(emitted()['note-select'][1]).toEqual(['2']);
    });
  });

  describe('删除笔记功能', () => {
    it('点击删除按钮应该显示确认对话框', async () => {
      // Mock window.confirm
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const deleteButtons = screen.getAllByLabelText('删除笔记');
      await fireEvent.click(deleteButtons[0]);

      expect(confirmSpy).toHaveBeenCalledWith('确定要删除这条笔记吗？');
      
      confirmSpy.mockRestore();
    });

    it('确认删除应该触发 note-delete 事件', async () => {
      // Mock window.confirm 返回 true
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

      const { emitted } = render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const deleteButtons = screen.getAllByLabelText('删除笔记');
      await fireEvent.click(deleteButtons[0]);

      expect(emitted()['note-delete']).toBeTruthy();
      expect(emitted()['note-delete'][0]).toEqual(['1']);
      
      confirmSpy.mockRestore();
    });

    it('取消删除不应该触发 note-delete 事件', async () => {
      // Mock window.confirm 返回 false
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);

      const { emitted } = render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const deleteButtons = screen.getAllByLabelText('删除笔记');
      await fireEvent.click(deleteButtons[0]);

      expect(emitted()['note-delete']).toBeFalsy();
      
      confirmSpy.mockRestore();
    });

    it('点击删除按钮不应该触发笔记选择', async () => {
      // Mock window.confirm 返回 true
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

      const { emitted } = render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      const deleteButtons = screen.getAllByLabelText('删除笔记');
      await fireEvent.click(deleteButtons[0]);

      // 应该只触发 note-delete，不触发 note-select
      expect(emitted()['note-delete']).toBeTruthy();
      expect(emitted()['note-select']).toBeFalsy();
      
      confirmSpy.mockRestore();
    });
  });

  describe('日期格式化', () => {
    it('应该正确格式化不同时间的笔记', () => {
      const now = Date.now();
      const notesWithDifferentDates: Note[] = [
        {
          id: '1',
          title: '刚刚创建',
          content: '',
          createdAt: now - 30 * 1000, // 30 秒前
          updatedAt: now - 30 * 1000
        },
        {
          id: '2',
          title: '几分钟前',
          content: '',
          createdAt: now - 5 * 60 * 1000, // 5 分钟前
          updatedAt: now - 5 * 60 * 1000
        },
        {
          id: '3',
          title: '几小时前',
          content: '',
          createdAt: now - 3 * 60 * 60 * 1000, // 3 小时前
          updatedAt: now - 3 * 60 * 60 * 1000
        }
      ];

      render(NoteList, {
        props: {
          notes: notesWithDifferentDates
        }
      });

      expect(screen.getByText('刚刚')).toBeTruthy();
      expect(screen.getByText(/\d+ 分钟前/)).toBeTruthy();
      expect(screen.getByText(/\d+ 小时前/)).toBeTruthy();
    });
  });

  describe('笔记预览', () => {
    it('有标题的笔记应该显示标题', () => {
      const notes: Note[] = [{
        id: '1',
        title: '我的标题',
        content: '我的内容',
        createdAt: Date.now(),
        updatedAt: Date.now()
      }];

      render(NoteList, {
        props: { notes }
      });

      expect(screen.getByText('我的标题')).toBeTruthy();
    });

    it('没有标题但有内容的笔记应该显示内容预览', () => {
      const notes: Note[] = [{
        id: '1',
        title: '',
        content: '这是一段很长的内容，应该被截断显示',
        createdAt: Date.now(),
        updatedAt: Date.now()
      }];

      render(NoteList, {
        props: { notes }
      });

      expect(screen.getByText(/这是一段很长的内容/)).toBeTruthy();
    });

    it('标题和内容都为空的笔记应该显示"空白笔记"', () => {
      const notes: Note[] = [{
        id: '1',
        title: '',
        content: '',
        createdAt: Date.now(),
        updatedAt: Date.now()
      }];

      render(NoteList, {
        props: { notes }
      });

      expect(screen.getByText('空白笔记')).toBeTruthy();
    });

    it('超长内容应该被截断并添加省略号', () => {
      const longContent = 'a'.repeat(100);
      const notes: Note[] = [{
        id: '1',
        title: '',
        content: longContent,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }];

      render(NoteList, {
        props: { notes }
      });

      const preview = screen.getByText(/a+\.\.\./);
      expect(preview).toBeTruthy();
    });
  });

  describe('边缘情况', () => {
    it('应该处理空笔记列表', () => {
      const { container } = render(NoteList, {
        props: {
          notes: []
        }
      });

      expect(container.querySelector('.note-item')).toBeFalsy();
      expect(screen.getByText('还没有笔记')).toBeTruthy();
    });

    it('应该处理未选中任何笔记的情况', () => {
      const { container } = render(NoteList, {
        props: {
          notes: mockNotes
        }
      });

      expect(container.querySelector('.note-item-selected')).toBeFalsy();
    });

    it('应该处理选中不存在的笔记 ID', () => {
      const { container } = render(NoteList, {
        props: {
          notes: mockNotes,
          selectedNoteId: 'non-existent-id'
        }
      });

      expect(container.querySelector('.note-item-selected')).toBeFalsy();
    });
  });
});
