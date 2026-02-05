/**
 * 笔记数据类型定义
 * 与前端保持一致
 */

export interface Note {
  id: string;
  title: string;
  content: string;
  category?: string; // 笔记分类
  tags?: string[]; // 笔记标签
  createdAt: number;
  updatedAt: number;
  userId?: string; // 可选，用于多用户支持
}

export interface CreateNoteDto {
  title: string;
  content: string;
  category?: string;
  tags?: string[];
}

export interface UpdateNoteDto {
  title?: string;
  content?: string;
  category?: string;
  tags?: string[];
}

export interface NoteDocument extends Note {
  _id?: string;
}
