/**
 * NoteDetail 组件测试
 * 
 * 测试内容：
 * - 笔记内容编辑
 * - 文本选择检测
 * - AI 处理按钮
 * 
 * 验证需求：1.3, 3.1
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/vue';
import NoteDetail from './NoteDetail.vue';
import type { Note } from '../types/note';

describe('NoteDetail Component', () => {
  // 测试数据
  const mockNote: Note = {
    id: '1',
    title: '测试笔记',
    content: '这是测试内容',
    createdAt: Date.now() - 1000 * 60 * 60, // 1 小时前
    updatedAt: Date.now() - 1000 * 60 * 30  // 30 分钟前
  };

  describe('渲染测试', () => {
    it('应该渲染笔记标题输入框', () => {
      render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      expect(titleInput).toBeTruthy();
      expect(titleInput.value).toBe(mockNote.title);
    });

    it('应该渲染笔记内容编辑器', () => {
      render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      expect(contentTextarea).toBeTruthy();
      expect(contentTextarea.value).toBe(mockNote.content);
    });

    it('应该渲染 AI 处理按钮', () => {
      render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const aiButton = screen.getByLabelText('AI 处理');
      expect(aiButton).toBeTruthy();
      expect(screen.getByText('AI 处理')).toBeTruthy();
    });

    it('应该显示最后编辑时间', () => {
      render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      expect(screen.getByText(/最后编辑：/)).toBeTruthy();
    });

    it('应该正确显示空笔记', () => {
      const emptyNote: Note = {
        id: '2',
        title: '',
        content: '',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      render(NoteDetail, {
        props: {
          note: emptyNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;

      expect(titleInput.value).toBe('');
      expect(contentTextarea.value).toBe('');
    });
  });

  describe('标题编辑功能 (需求 1.3)', () => {
    it('修改标题应该触发 note-update 事件', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      
      // 修改标题
      await fireEvent.update(titleInput, '新标题');

      expect(emitted()['note-update']).toBeTruthy();
      expect(emitted()['note-update'].length).toBeGreaterThan(0);
    });

    it('修改标题应该更新笔记数据', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      const newTitle = '新标题';
      
      await fireEvent.update(titleInput, newTitle);

      const updateEvents = emitted()['note-update'];
      expect(updateEvents).toBeTruthy();
      
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.title).toBe(newTitle);
      expect(updatedNote.id).toBe(mockNote.id);
      expect(updatedNote.content).toBe(mockNote.content);
      expect(updatedNote.createdAt).toBe(mockNote.createdAt);
    });

    it('修改标题应该更新 updatedAt 时间戳', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      
      await fireEvent.update(titleInput, '新标题');

      const updateEvents = emitted()['note-update'];
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.updatedAt).toBeGreaterThan(mockNote.updatedAt);
    });

    it('应该支持输入特殊字符', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      const specialTitle = '特殊字符 <>&"\'';
      
      await fireEvent.update(titleInput, specialTitle);

      const updateEvents = emitted()['note-update'];
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.title).toBe(specialTitle);
    });
  });

  describe('内容编辑功能 (需求 1.3)', () => {
    it('修改内容应该触发 note-update 事件', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      await fireEvent.update(contentTextarea, '新内容');

      expect(emitted()['note-update']).toBeTruthy();
      expect(emitted()['note-update'].length).toBeGreaterThan(0);
    });

    it('修改内容应该更新笔记数据', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      const newContent = '这是新的内容';
      
      await fireEvent.update(contentTextarea, newContent);

      const updateEvents = emitted()['note-update'];
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.content).toBe(newContent);
      expect(updatedNote.id).toBe(mockNote.id);
      expect(updatedNote.title).toBe(mockNote.title);
      expect(updatedNote.createdAt).toBe(mockNote.createdAt);
    });

    it('修改内容应该更新 updatedAt 时间戳', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      await fireEvent.update(contentTextarea, '新内容');

      const updateEvents = emitted()['note-update'];
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.updatedAt).toBeGreaterThan(mockNote.updatedAt);
    });

    it('应该支持多行文本输入', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      const multilineContent = '第一行\n第二行\n第三行';
      
      await fireEvent.update(contentTextarea, multilineContent);

      const updateEvents = emitted()['note-update'];
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.content).toBe(multilineContent);
    });

    it('应该支持输入特殊字符', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      const specialContent = '特殊字符 <>&"\' 和 emoji 😀';
      
      await fireEvent.update(contentTextarea, specialContent);

      const updateEvents = emitted()['note-update'];
      const lastEvent = updateEvents[updateEvents.length - 1];
      const updatedNote = lastEvent[0] as Note;
      
      expect(updatedNote.content).toBe(specialContent);
    });
  });

  describe('文本选择检测功能 (需求 3.1)', () => {
    it('选中文本后应该显示选中提示', async () => {
      const { container } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      // 模拟文本选择
      contentTextarea.setSelectionRange(0, 5);
      await fireEvent.mouseUp(contentTextarea);

      // 应该显示选中提示
      const hint = container.querySelector('.selection-hint');
      expect(hint).toBeTruthy();
      expect(hint?.textContent).toContain('已选中 5 个字符');
    });

    it('未选中文本时不应该显示选中提示', () => {
      const { container } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const hint = container.querySelector('.selection-hint');
      expect(hint).toBeFalsy();
    });

    it('取消选择后应该隐藏选中提示', async () => {
      const { container } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      // 先选中文本
      contentTextarea.setSelectionRange(0, 5);
      await fireEvent.mouseUp(contentTextarea);
      
      let hint = container.querySelector('.selection-hint');
      expect(hint).toBeTruthy();

      // 取消选择（光标位置相同）
      contentTextarea.setSelectionRange(0, 0);
      await fireEvent.mouseUp(contentTextarea);

      hint = container.querySelector('.selection-hint');
      expect(hint).toBeFalsy();
    });

    it('应该正确计算选中的字符数', async () => {
      const { container } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      // 选中不同长度的文本
      contentTextarea.setSelectionRange(0, 3);
      await fireEvent.mouseUp(contentTextarea);

      let hint = container.querySelector('.selection-hint');
      expect(hint?.textContent).toContain('已选中 3 个字符');

      // 选中更长的文本
      contentTextarea.setSelectionRange(0, 7);
      await fireEvent.mouseUp(contentTextarea);

      hint = container.querySelector('.selection-hint');
      expect(hint?.textContent).toContain('已选中 7 个字符');
    });

    it('键盘操作选择文本也应该触发检测', async () => {
      const { container } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      // 模拟键盘选择
      contentTextarea.setSelectionRange(0, 4);
      await fireEvent.keyUp(contentTextarea);

      const hint = container.querySelector('.selection-hint');
      expect(hint).toBeTruthy();
      expect(hint?.textContent).toContain('已选中 4 个字符');
    });
  });

  describe('AI 处理按钮功能 (需求 3.1)', () => {
    it('点击 AI 处理按钮应该触发 ai-trigger 事件', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const aiButton = screen.getByLabelText('AI 处理');
      await fireEvent.click(aiButton);

      expect(emitted()['ai-trigger']).toBeTruthy();
      expect(emitted()['ai-trigger'].length).toBe(1);
    });

    it('未选中文本时点击 AI 按钮应该不传参数', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const aiButton = screen.getByLabelText('AI 处理');
      await fireEvent.click(aiButton);

      const aiTriggerEvents = emitted()['ai-trigger'];
      expect(aiTriggerEvents).toBeTruthy();
      
      // 第一个事件的参数应该是空数组或只有一个 undefined
      const firstEvent = aiTriggerEvents[0];
      expect(firstEvent.length === 0 || firstEvent[0] === undefined).toBe(true);
    });

    it('选中文本后点击 AI 按钮应该传递选中的文本', async () => {
      const { emitted } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      const aiButton = screen.getByLabelText('AI 处理');
      
      // 选中部分文本
      contentTextarea.setSelectionRange(0, 4);
      await fireEvent.mouseUp(contentTextarea);
      
      // 点击 AI 按钮
      await fireEvent.click(aiButton);

      const aiTriggerEvents = emitted()['ai-trigger'];
      expect(aiTriggerEvents).toBeTruthy();
      
      const lastEvent = aiTriggerEvents[aiTriggerEvents.length - 1];
      expect(lastEvent[0]).toBe('这是测试');
    });

    it('选中空白文本时应该不传参数', async () => {
      const noteWithSpaces: Note = {
        ...mockNote,
        content: '     '
      };

      const { emitted } = render(NoteDetail, {
        props: {
          note: noteWithSpaces
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      const aiButton = screen.getByLabelText('AI 处理');
      
      // 选中空白文本
      contentTextarea.setSelectionRange(0, 5);
      await fireEvent.mouseUp(contentTextarea);
      
      // 点击 AI 按钮
      await fireEvent.click(aiButton);

      const aiTriggerEvents = emitted()['ai-trigger'];
      const lastEvent = aiTriggerEvents[aiTriggerEvents.length - 1];
      
      // 空白文本应该被 trim 后判断为空，不传参数
      expect(lastEvent.length === 0 || lastEvent[0] === undefined).toBe(true);
    });

    it('AI 按钮应该显示正确的提示文本', async () => {
      const { container } = render(NoteDetail, {
        props: {
          note: mockNote
        }
      });

      const aiButton = screen.getByLabelText('AI 处理') as HTMLButtonElement;
      
      // 未选中文本时
      expect(aiButton.title).toBe('处理整篇笔记');

      // 选中文本后
      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      contentTextarea.setSelectionRange(0, 4);
      await fireEvent.mouseUp(contentTextarea);

      // 需要重新获取按钮以获取更新后的 title
      const updatedButton = screen.getByLabelText('AI 处理') as HTMLButtonElement;
      expect(updatedButton.title).toBe('处理选中文本');
    });
  });

  describe('笔记切换功能', () => {
    it('切换到不同笔记时应该更新显示内容', async () => {
      const note1: Note = {
        id: '1',
        title: '笔记 1',
        content: '内容 1',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const note2: Note = {
        id: '2',
        title: '笔记 2',
        content: '内容 2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const { rerender } = render(NoteDetail, {
        props: {
          note: note1
        }
      });

      let titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      let contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;

      expect(titleInput.value).toBe('笔记 1');
      expect(contentTextarea.value).toBe('内容 1');

      // 切换到笔记 2
      await rerender({
        note: note2
      });

      titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;

      expect(titleInput.value).toBe('笔记 2');
      expect(contentTextarea.value).toBe('内容 2');
    });

    it('切换笔记时应该清除选中文本状态', async () => {
      const note1: Note = {
        id: '1',
        title: '笔记 1',
        content: '内容 1',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const note2: Note = {
        id: '2',
        title: '笔记 2',
        content: '内容 2',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };

      const { rerender, container } = render(NoteDetail, {
        props: {
          note: note1
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      
      // 选中文本
      contentTextarea.setSelectionRange(0, 3);
      await fireEvent.mouseUp(contentTextarea);

      let hint = container.querySelector('.selection-hint');
      expect(hint).toBeTruthy();

      // 切换笔记
      await rerender({
        note: note2
      });

      hint = container.querySelector('.selection-hint');
      expect(hint).toBeFalsy();
    });
  });

  describe('边缘情况', () => {
    it('应该处理空标题', async () => {
      const emptyTitleNote: Note = {
        ...mockNote,
        title: ''
      };

      render(NoteDetail, {
        props: {
          note: emptyTitleNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      expect(titleInput.value).toBe('');
      expect(titleInput.placeholder).toBe('笔记标题...');
    });

    it('应该处理空内容', async () => {
      const emptyContentNote: Note = {
        ...mockNote,
        content: ''
      };

      render(NoteDetail, {
        props: {
          note: emptyContentNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      expect(contentTextarea.value).toBe('');
      expect(contentTextarea.placeholder).toBe('开始写笔记...');
    });

    it('应该处理超长标题', async () => {
      const longTitle = 'a'.repeat(1000);
      const longTitleNote: Note = {
        ...mockNote,
        title: longTitle
      };

      render(NoteDetail, {
        props: {
          note: longTitleNote
        }
      });

      const titleInput = screen.getByLabelText('笔记标题') as HTMLInputElement;
      expect(titleInput.value).toBe(longTitle);
    });

    it('应该处理超长内容', async () => {
      const longContent = 'a'.repeat(10000);
      const longContentNote: Note = {
        ...mockNote,
        content: longContent
      };

      render(NoteDetail, {
        props: {
          note: longContentNote
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      expect(contentTextarea.value).toBe(longContent);
    });

    it('应该处理包含换行符的内容', async () => {
      const contentWithNewlines = '第一行\n\n第二行\n\n\n第三行';
      const note: Note = {
        ...mockNote,
        content: contentWithNewlines
      };

      render(NoteDetail, {
        props: {
          note: note
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      expect(contentTextarea.value).toBe(contentWithNewlines);
    });

    it('应该处理 Unicode 字符', async () => {
      const unicodeContent = '中文 🎉 العربية ελληνικά';
      const note: Note = {
        ...mockNote,
        content: unicodeContent
      };

      render(NoteDetail, {
        props: {
          note: note
        }
      });

      const contentTextarea = screen.getByLabelText('笔记内容') as HTMLTextAreaElement;
      expect(contentTextarea.value).toBe(unicodeContent);
    });
  });

  describe('日期格式化', () => {
    it('应该正确格式化日期时间', () => {
      const specificDate = new Date('2024-01-15 14:30:00').getTime();
      const note: Note = {
        ...mockNote,
        updatedAt: specificDate
      };

      render(NoteDetail, {
        props: {
          note: note
        }
      });

      // 检查是否显示了日期时间（格式可能因地区而异）
      expect(screen.getByText(/最后编辑：/)).toBeTruthy();
      expect(screen.getByText(/2024/)).toBeTruthy();
    });
  });
});
