/**
 * 笔记状态管理 Store
 * 使用 Pinia 管理笔记数据
 * 
 * 功能：
 * - 管理笔记列表
 * - 管理当前选中的笔记
 * - 提供笔记 CRUD 操作
 * - 状态持久化
 * 
 * 验证需求：12.2, 12.3, 12.4, 12.5
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Note } from '../types/note';
import { NoteService } from '../services/NoteService';
import { LocalStorageAdapter } from '../services/LocalStorageAdapter';

// 初始化服务
const storageService = new LocalStorageAdapter();
const noteService = new NoteService(storageService);

export const useNotesStore = defineStore('notes', () => {
  // 状态
  const notes = ref<Note[]>([]);
  const selectedNoteId = ref<string | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  // 计算属性
  const selectedNote = computed(() => {
    if (!selectedNoteId.value) return null;
    return notes.value.find(note => note.id === selectedNoteId.value) || null;
  });

  const sortedNotes = computed(() => {
    let filtered = notes.value;
    
    // 按分类筛选
    if (selectedCategory.value) {
      filtered = filtered.filter(note => note.category === selectedCategory.value);
    }
    
    return [...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
  });

  const notesCount = computed(() => notes.value.length);

  // 分类和标签功能
  const categories = ref<string[]>(['工作', '学习', '生活', '想法']);
  const tags = ref<string[]>([]);
  const selectedCategory = ref<string | null>(null);

  // Actions

  /**
   * 加载所有笔记
   */
  async function loadNotes(): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      notes.value = await noteService.getAllNotes();
    } catch (err) {
      error.value = err instanceof Error ? err.message : '加载笔记失败';
      console.error('加载笔记失败:', err);
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * 创建新笔记
   */
  async function createNote(title: string = '', content: string = ''): Promise<Note> {
    isLoading.value = true;
    error.value = null;

    try {
      const newNote = await noteService.createNote(title, content);
      notes.value.push(newNote);
      selectedNoteId.value = newNote.id;
      return newNote;
    } catch (err) {
      error.value = err instanceof Error ? err.message : '创建笔记失败';
      console.error('创建笔记失败:', err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * 更新笔记
   */
  async function updateNote(id: string, updates: Partial<Note>): Promise<void> {
    error.value = null;

    try {
      const updatedNote = await noteService.updateNote(id, updates);
      const index = notes.value.findIndex(note => note.id === id);
      
      if (index !== -1) {
        notes.value[index] = updatedNote;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : '更新笔记失败';
      console.error('更新笔记失败:', err);
      throw err;
    }
  }

  /**
   * 删除笔记
   */
  async function deleteNote(id: string): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      await noteService.deleteNote(id);
      notes.value = notes.value.filter(note => note.id !== id);
      
      // 如果删除的是当前选中的笔记，清除选中状态
      if (selectedNoteId.value === id) {
        selectedNoteId.value = null;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : '删除笔记失败';
      console.error('删除笔记失败:', err);
      throw err;
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * 选择笔记
   */
  function selectNote(id: string): void {
    selectedNoteId.value = id;
  }

  /**
   * 取消选择
   */
  function deselectNote(): void {
    selectedNoteId.value = null;
  }

  /**
   * 清除错误
   */
  function clearError(): void {
    error.value = null;
  }

  /**
   * 添加分类
   */
  function addCategory(category: string): void {
    if (category.trim() && !categories.value.includes(category.trim())) {
      categories.value.push(category.trim());
    }
  }

  /**
   * 删除分类
   */
  function deleteCategory(category: string): void {
    categories.value = categories.value.filter(c => c !== category);
    // 清除该分类下所有笔记的分类标记
    notes.value.forEach(note => {
      if (note.category === category) {
        note.category = undefined;
      }
    });
  }

  /**
   * 设置分类筛选
   */
  function setSelectedCategory(category: string | null): void {
    selectedCategory.value = category;
  }

  /**
   * 获取笔记统计信息
   */
  const statistics = computed(() => ({
    total: notes.value.length,
    withTitle: notes.value.filter(n => n.title.trim()).length,
    withoutTitle: notes.value.filter(n => !n.title.trim()).length,
    totalCharacters: notes.value.reduce((sum, n) => sum + n.content.length, 0),
    byCategory: categories.value.reduce((acc, cat) => {
      acc[cat] = notes.value.filter(n => n.category === cat).length;
      return acc;
    }, {} as Record<string, number>),
    uncategorized: notes.value.filter(n => !n.category).length
  }));

  return {
    // 状态
    notes,
    selectedNoteId,
    isLoading,
    error,
    categories,
    tags,
    selectedCategory,
    
    // 计算属性
    selectedNote,
    sortedNotes,
    notesCount,
    statistics,
    
    // Actions
    loadNotes,
    createNote,
    updateNote,
    deleteNote,
    selectNote,
    deselectNote,
    clearError,
    addCategory,
    deleteCategory,
    setSelectedCategory
  };
}, {
  persist: {
    key: 'ai-notes-app:notes-store',
    storage: localStorage,
    paths: ['selectedNoteId'] // 只持久化选中的笔记 ID
  }
});
