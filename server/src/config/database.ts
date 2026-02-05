/**
 * PostgreSQL 数据库配置和连接
 */

import { Pool, PoolClient } from 'pg';

let pool: Pool | null = null;

/**
 * 连接到 PostgreSQL 数据库
 */
export async function connectDatabase(): Promise<Pool> {
  if (pool) {
    return pool;
  }

  const connectionString = process.env.DATABASE_URL || 
    'postgresql://postgres:postgres@localhost:5432/ai_notes';
  
  try {
    pool = new Pool({
      connectionString,
      max: 20, // 最大连接数
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // 测试连接
    const client = await pool.connect();
    console.log('✅ PostgreSQL 连接成功');
    client.release();
    
    // 创建表和索引
    await createTables();
    
    return pool;
  } catch (error) {
    console.error('❌ PostgreSQL 连接失败:', error);
    throw error;
  }
}

/**
 * 创建数据表和索引
 */
async function createTables(): Promise<void> {
  if (!pool) return;

  const client = await pool.connect();
  
  try {
    // 创建 notes 表
    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id VARCHAR(255) PRIMARY KEY,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        category VARCHAR(100),
        tags TEXT[] DEFAULT '{}',
        user_id VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 为已存在的表添加 category 字段（如果不存在）
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'notes' AND column_name = 'category'
        ) THEN
          ALTER TABLE notes ADD COLUMN category VARCHAR(100);
        END IF;
      END $$;
    `);

    // 创建索引
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_notes_updated_at 
      ON notes(updated_at DESC)
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_notes_user_updated 
      ON notes(user_id, updated_at DESC)
    `);

    // 为 category 创建索引以提高筛选性能
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_notes_category 
      ON notes(category)
    `);

    console.log('✅ 数据库表和索引创建成功');
  } catch (error) {
    console.error('❌ 创建表失败:', error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * 获取数据库连接池
 */
export function getDatabase(): Pool {
  if (!pool) {
    throw new Error('数据库未连接，请先调用 connectDatabase()');
  }
  return pool;
}

/**
 * 关闭数据库连接
 */
export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('✅ PostgreSQL 连接已关闭');
  }
}
