/**
 * 远程存储适配器
 * 实现与后端 API 的通信
 * 
 * 功能：
 * - 与后端 API 同步笔记数据
 * - 实现双写策略（本地 + 远程）
 * - 网络不可用时降级到本地存储
 * - 冲突解决（最后写入优先）
 * 
 * 验证需求：2.1.1, 2.1.2, 2.1.3, 2.1.4, 2.1.6, 2.1.7
 */

import type { Note } from '../types/note';
import type { IStorageService } from './interfaces';
import { LocalStorageAdapter } from './LocalStorageAdapter';

export interface RemoteStorageConfig {
  apiUrl: string;
  timeout?: number;
}

export class RemoteStorageAdapter implements IStorageService {
  private apiUrl: string;
  private timeout: number;
  private localAdapter: LocalStorageAdapter;
  private isOnline: boolean = true;
  private consecutiveFailures: number = 0; // 连续失败次数
  private readonly MAX_FAILURES = 2; // 最大失败次数，超过后认为离线

  constructor(config: RemoteStorageConfig) {
    this.apiUrl = config.apiUrl;
    this.timeout = config.timeout || 10000;
    this.localAdapter = new LocalStorageAdapter();

    // 监听网络状态
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        this.consecutiveFailures = 0; // 重置失败计数
        console.log('✅ 网络已连接');
        this.syncToRemote().catch(console.error);
      });

      window.addEventListener('offline', () => {
        this.isOnline = false;
        console.log('⚠️ 网络已断开，使用本地存储');
      });

      this.isOnline = navigator.onLine;
    }
  }

  /**
   * 创建新笔记
   */
  async createNote(note: Note): Promise<void> {
    // 先保存到本地存储（确保数据不丢失）
    await this.localAdapter.createNote(note);

    // 如果在线，尝试同步到远程
    if (this.isOnline) {
      try {
        await this.createNoteToRemote(note);
      } catch (error) {
        console.error('创建到远程失败，已保存到本地:', error);
        // 不抛出错误，因为本地已保存成功
      }
    }
  }

  /**
   * 更新笔记
   */
  async updateNote(note: Note): Promise<void> {
    // 先保存到本地存储（确保数据不丢失）
    await this.localAdapter.updateNote(note);

    // 如果在线，尝试同步到远程
    if (this.isOnline) {
      try {
        await this.updateNoteToRemote(note);
      } catch (error) {
        console.error('更新到远程失败，已保存到本地:', error);
        // 不抛出错误，因为本地已保存成功
      }
    }
  }

  /**
   * 保存笔记（双写策略）
   * 兼容旧接口，内部会判断是创建还是更新
   * 验证需求：2.1.2
   */
  async saveNote(note: Note): Promise<void> {
    // 先保存到本地存储（确保数据不丢失）
    await this.localAdapter.saveNote(note);

    // 如果在线，尝试同步到远程
    if (this.isOnline) {
      try {
        await this.saveNoteToRemote(note);
      } catch (error) {
        console.error('保存到远程失败，已保存到本地:', error);
        // 不抛出错误，因为本地已保存成功
      }
    }
  }

  /**
   * 加载所有笔记
   * 验证需求：2.1.3, 2.1.4
   * 
   * 改进：合并本地和远程数据，避免丢失离线期间创建的笔记
   */
  async loadNotes(): Promise<Note[]> {
    // 先加载本地笔记
    const localNotes = await this.localAdapter.loadNotes();
    
    // 如果在线，尝试从远程加载并合并
    if (this.isOnline) {
      try {
        const remoteNotes = await this.loadNotesFromRemote();
        
        // 合并本地和远程笔记（解决冲突）
        const mergedNotes = this.resolveConflicts(localNotes, remoteNotes);
        
        // 将合并后的结果保存到本地
        // 清空本地存储，然后保存合并后的笔记
        await this.localAdapter.clearAll();
        for (const note of mergedNotes) {
          await this.localAdapter.saveNote(note);
        }
        
        // 同步本地独有的笔记到远程
        await this.syncLocalOnlyNotesToRemote(localNotes, remoteNotes);
        
        return mergedNotes;
      } catch (error) {
        console.error('从远程加载失败，使用本地存储:', error);
        // 降级到本地存储
      }
    }

    // 网络不可用或远程加载失败，使用本地存储
    return localNotes;
  }

  /**
   * 同步本地独有的笔记到远程
   */
  private async syncLocalOnlyNotesToRemote(localNotes: Note[], remoteNotes: Note[]): Promise<void> {
    const remoteNoteIds = new Set(remoteNotes.map(n => n.id));
    const localOnlyNotes = localNotes.filter(n => !remoteNoteIds.has(n.id));
    
    if (localOnlyNotes.length > 0) {
      console.log(`📤 发现 ${localOnlyNotes.length} 个本地独有的笔记，正在同步到远程...`);
      
      for (const note of localOnlyNotes) {
        try {
          await this.createNoteToRemote(note);
          console.log(`✅ 同步笔记成功: ${note.title}`);
        } catch (error) {
          console.error(`❌ 同步笔记失败: ${note.title}`, error);
        }
      }
    }
  }

  /**
   * 删除笔记
   */
  async deleteNote(id: string): Promise<void> {
    // 先从本地删除
    await this.localAdapter.deleteNote(id);

    // 如果在线，尝试从远程删除
    if (this.isOnline) {
      try {
        await this.deleteNoteFromRemote(id);
      } catch (error) {
        console.error('从远程删除失败，已从本地删除:', error);
      }
    }
  }

  /**
   * 清空所有笔记
   */
  async clearAll(): Promise<void> {
    await this.localAdapter.clearAll();

    if (this.isOnline) {
      try {
        const notes = await this.loadNotesFromRemote();
        for (const note of notes) {
          await this.deleteNoteFromRemote(note.id);
        }
      } catch (error) {
        console.error('清空远程数据失败:', error);
      }
    }
  }

  /**
   * 同步本地笔记到远程
   * 验证需求：2.1.6
   * 
   * 改进：智能识别本地新建的笔记，确保正确同步到远程
   */
  async syncToRemote(): Promise<void> {
    if (!this.isOnline) {
      console.log('网络不可用，跳过同步');
      return;
    }

    try {
      const localNotes = await this.localAdapter.loadNotes();
      const remoteNotes = await this.loadNotesFromRemote();

      // 创建远程笔记 ID 集合，用于快速查找
      const remoteNoteIds = new Set(remoteNotes.map(n => n.id));

      // 分类处理本地笔记
      const notesToCreate: Note[] = [];
      const notesToUpdate: Note[] = [];

      for (const localNote of localNotes) {
        if (!remoteNoteIds.has(localNote.id)) {
          // 本地有但远程没有，需要创建
          notesToCreate.push(localNote);
        } else {
          // 两边都有，需要比较并可能更新
          const remoteNote = remoteNotes.find(n => n.id === localNote.id);
          if (remoteNote && localNote.updatedAt > remoteNote.updatedAt) {
            notesToUpdate.push(localNote);
          }
        }
      }

      // 批量创建新笔记
      console.log(`📤 准备创建 ${notesToCreate.length} 个新笔记到远程`);
      for (const note of notesToCreate) {
        try {
          await this.createNoteToRemote(note);
          console.log(`✅ 创建笔记成功: ${note.title}`);
        } catch (error) {
          console.error(`❌ 创建笔记失败: ${note.title}`, error);
        }
      }

      // 批量更新笔记
      console.log(`📤 准备更新 ${notesToUpdate.length} 个笔记到远程`);
      for (const note of notesToUpdate) {
        try {
          await this.updateNoteToRemote(note);
          console.log(`✅ 更新笔记成功: ${note.title}`);
        } catch (error) {
          console.error(`❌ 更新笔记失败: ${note.title}`, error);
        }
      }

      // 处理远程有但本地没有的笔记（下载到本地）
      const localNoteIds = new Set(localNotes.map(n => n.id));
      const notesToDownload = remoteNotes.filter(n => !localNoteIds.has(n.id));
      
      console.log(`📥 准备下载 ${notesToDownload.length} 个笔记到本地`);
      for (const note of notesToDownload) {
        await this.localAdapter.saveNote(note);
      }

      console.log('✅ 数据同步成功');
    } catch (error) {
      console.error('数据同步失败:', error);
      throw error;
    }
  }

  /**
   * 解决冲突（最后写入优先）
   * 验证需求：2.1.7
   */
  private resolveConflicts(local: Note[], remote: Note[]): Note[] {
    const noteMap = new Map<string, Note>();

    // 先添加所有远程笔记
    for (const note of remote) {
      noteMap.set(note.id, note);
    }

    // 处理本地笔记，使用最后写入优先策略
    for (const localNote of local) {
      const remoteNote = noteMap.get(localNote.id);

      if (!remoteNote) {
        // 本地有但远程没有，添加到结果
        noteMap.set(localNote.id, localNote);
      } else {
        // 两边都有，比较 updatedAt，保留较新的
        if (localNote.updatedAt > remoteNote.updatedAt) {
          noteMap.set(localNote.id, localNote);
        }
        // 否则保留远程版本（已经在 map 中）
      }
    }

    return Array.from(noteMap.values());
  }

  /**
   * 创建新笔记到远程
   */
  private async createNoteToRemote(note: Note): Promise<void> {
    try {
      await this.fetchWithTimeout(
        `${this.apiUrl}/api/notes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(note)
        }
      );
    } catch (error) {
      console.error('创建到远程失败:', error);
      throw error;
    }
  }

  /**
   * 更新笔记到远程
   * 如果笔记不存在（404），自动转为创建操作
   */
  private async updateNoteToRemote(note: Note): Promise<void> {
    try {
      const response = await this.fetchWithTimeout(
        `${this.apiUrl}/api/notes/${note.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: note.title,
            content: note.content,
            category: note.category,
            tags: note.tags
          })
        }
      );

      // 如果返回 404，说明笔记在远程不存在，需要创建
      if (response.status === 404) {
        console.log(`笔记 ${note.id} 在远程不存在，转为创建操作`);
        await this.createNoteToRemote(note);
      } else if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('更新到远程失败:', error);
      throw error;
    }
  }

  /**
   * 从远程保存笔记（兼容旧逻辑，会先检查是否存在）
   */
  private async saveNoteToRemote(note: Note): Promise<void> {
    try {
      // 检查笔记是否已存在
      let noteExists = false;
      
      try {
        const response = await this.fetchWithTimeout(
          `${this.apiUrl}/api/notes/${note.id}`,
          { method: 'GET' }
        );
        
        // 只有当响应成功（200）时，才认为笔记存在
        noteExists = response.ok;
      } catch (error) {
        // GET 请求失败（包括 404），认为笔记不存在
        noteExists = false;
      }

      if (noteExists) {
        // 更新现有笔记
        await this.updateNoteToRemote(note);
      } else {
        // 创建新笔记
        await this.createNoteToRemote(note);
      }
    } catch (error) {
      console.error('保存到远程失败:', error);
      throw error;
    }
  }

  /**
   * 从远程加载笔记
   */
  private async loadNotesFromRemote(): Promise<Note[]> {
    try {
      const response = await this.fetchWithTimeout(
        `${this.apiUrl}/api/notes`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const notes: Note[] = await response.json();
      return notes;
    } catch (error) {
      console.error('从远程加载失败:', error);
      throw error;
    }
  }

  /**
   * 从远程删除笔记
   */
  private async deleteNoteFromRemote(id: string): Promise<void> {
    try {
      await this.fetchWithTimeout(
        `${this.apiUrl}/api/notes/${id}`,
        { method: 'DELETE' }
      );
    } catch (error) {
      console.error('从远程删除失败:', error);
      throw error;
    }
  }

  /**
   * 带超时的 fetch 请求
   * 自动检测网络状态，连续失败后标记为离线
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      // 请求成功，重置失败计数
      if (response.ok) {
        this.consecutiveFailures = 0;
        if (!this.isOnline) {
          this.isOnline = true;
          console.log('✅ 网络已恢复');
        }
      }
      
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      
      // 请求失败，增加失败计数
      this.consecutiveFailures++;
      
      // 连续失败超过阈值，标记为离线
      if (this.consecutiveFailures >= this.MAX_FAILURES && this.isOnline) {
        this.isOnline = false;
        console.log(`⚠️ 检测到网络不可用（连续失败 ${this.consecutiveFailures} 次），切换到离线模式`);
      }
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('请求超时');
      }
      throw error;
    }
  }

  /**
   * 检查网络连接状态
   */
  isNetworkAvailable(): boolean {
    return this.isOnline;
  }

  /**
   * 手动触发同步
   */
  async manualSync(): Promise<void> {
    await this.syncToRemote();
  }
}
