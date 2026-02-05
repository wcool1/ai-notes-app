/**
 * 笔记 API 路由
 * 实现 CRUD 操作
 */

import { Router, Request, Response } from 'express';
import { getDatabase } from '../config/database.js';
import type { Note, CreateNoteDto, UpdateNoteDto } from '../types/note.js';
import { randomUUID } from 'crypto';

const router = Router();

/**
 * GET /api/notes
 * 获取所有笔记
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const pool = getDatabase();
    
    // 按更新时间倒序排列
    const result = await pool.query(
      'SELECT id, title, content, category, tags, user_id as "userId", created_at as "createdAt", updated_at as "updatedAt" FROM notes ORDER BY updated_at DESC'
    );
    
    // 转换时间戳为数字
    const notes = result.rows.map(row => ({
      ...row,
      createdAt: new Date(row.createdAt).getTime(),
      updatedAt: new Date(row.updatedAt).getTime()
    }));
    
    res.json(notes);
  } catch (error) {
    console.error('获取笔记列表失败:', error);
    res.status(500).json({ error: '获取笔记列表失败' });
  }
});

/**
 * GET /api/notes/:id
 * 获取单个笔记
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const pool = getDatabase();
    
    const result = await pool.query(
      'SELECT id, title, content, category, tags, user_id as "userId", created_at as "createdAt", updated_at as "updatedAt" FROM notes WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: '笔记不存在' });
    }
    
    const note = {
      ...result.rows[0],
      createdAt: new Date(result.rows[0].createdAt).getTime(),
      updatedAt: new Date(result.rows[0].updatedAt).getTime()
    };
    
    res.json(note);
  } catch (error) {
    console.error('获取笔记失败:', error);
    res.status(500).json({ error: '获取笔记失败' });
  }
});

/**
 * POST /api/notes
 * 创建新笔记
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { id, title, content, category, tags } = req.body;
    
    // 验证输入
    if (title === undefined || content === undefined) {
      return res.status(400).json({ error: '标题和内容不能为空' });
    }
    
    // 使用前端传来的 ID，如果没有则生成新的
    const noteId = id || randomUUID();
    const pool = getDatabase();
    
    const result = await pool.query(
      'INSERT INTO notes (id, title, content, category, tags) VALUES ($1, $2, $3, $4, $5) RETURNING id, title, content, category, tags, user_id as "userId", created_at as "createdAt", updated_at as "updatedAt"',
      [noteId, title, content, category || null, tags || null]
    );
    
    const note = {
      ...result.rows[0],
      createdAt: new Date(result.rows[0].createdAt).getTime(),
      updatedAt: new Date(result.rows[0].updatedAt).getTime()
    };
    
    res.status(201).json(note);
  } catch (error) {
    console.error('创建笔记失败:', error);
    res.status(500).json({ error: '创建笔记失败' });
  }
});

/**
 * PUT /api/notes/:id
 * 更新笔记
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates: UpdateNoteDto = req.body;
    
    // 验证至少有一个字段需要更新
    if (!updates.title && !updates.content && !updates.category && !updates.tags &&
        updates.title !== '' && updates.content !== '' && updates.category !== undefined) {
      return res.status(400).json({ error: '没有需要更新的字段' });
    }
    
    const pool = getDatabase();
    
    // 检查笔记是否存在
    const checkResult = await pool.query('SELECT id FROM notes WHERE id = $1', [id]);
    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: '笔记不存在' });
    }
    
    // 构建更新查询
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;
    
    if (updates.title !== undefined) {
      updateFields.push(`title = $${paramIndex++}`);
      values.push(updates.title);
    }
    
    if (updates.content !== undefined) {
      updateFields.push(`content = $${paramIndex++}`);
      values.push(updates.content);
    }
    
    if (updates.category !== undefined) {
      updateFields.push(`category = $${paramIndex++}`);
      values.push(updates.category || null);
    }
    
    if (updates.tags !== undefined) {
      updateFields.push(`tags = $${paramIndex++}`);
      values.push(updates.tags || null);
    }
    
    // 总是更新 updated_at
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);
    
    const query = `
      UPDATE notes 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, title, content, category, tags, user_id as "userId", created_at as "createdAt", updated_at as "updatedAt"
    `;
    
    const result = await pool.query(query, values);
    
    const note = {
      ...result.rows[0],
      createdAt: new Date(result.rows[0].createdAt).getTime(),
      updatedAt: new Date(result.rows[0].updatedAt).getTime()
    };
    
    res.json(note);
  } catch (error) {
    console.error('更新笔记失败:', error);
    res.status(500).json({ error: '更新笔记失败' });
  }
});

/**
 * DELETE /api/notes/:id
 * 删除笔记
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const pool = getDatabase();
    
    const result = await pool.query('DELETE FROM notes WHERE id = $1', [id]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: '笔记不存在' });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('删除笔记失败:', error);
    res.status(500).json({ error: '删除笔记失败' });
  }
});

export default router;
