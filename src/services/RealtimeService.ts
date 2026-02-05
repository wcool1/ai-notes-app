/**
 * 实时同步服务
 * 使用 WebSocket 实现实时协作编辑
 * 
 * 功能：
 * - 实时推送笔记变更
 * - 接收其他用户的编辑
 * - 显示协作用户列表
 * - 冲突解决
 * 
 * 验证需求：11.1, 11.2, 11.3, 11.4, 11.5, 11.6
 */

import type { Note } from '../types/note';

export interface CollaborationUser {
  id: string;
  name: string;
  color: string;
  cursorPosition?: number;
  currentNoteId?: string; // 当前正在编辑的笔记 ID
}

export interface NoteChange {
  noteId: string;
  userId: string;
  type: 'update' | 'delete' | 'create';
  data: Partial<Note>;
  timestamp: number;
}

export interface RealtimeConfig {
  wsUrl: string;
  userId: string;
  userName: string;
}

export class RealtimeService {
  private ws: WebSocket | null = null;
  private config: RealtimeConfig;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private isConnected = false;
  private messageQueue: any[] = [];
  
  // 回调函数
  private onChangeCallback: ((change: NoteChange) => void) | null = null;
  private onUsersUpdateCallback: ((users: CollaborationUser[]) => void) | null = null;
  private onConnectionChangeCallback: ((connected: boolean, reconnectInfo?: { attempt: number, max: number }) => void) | null = null;

  constructor(config: RealtimeConfig) {
    this.config = config;
  }

  /**
   * 连接到 WebSocket 服务器
   * 验证需求：11.1
   */
  connect(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log('已经连接到实时服务');
      return;
    }

    try {
      this.ws = new WebSocket(this.config.wsUrl);

      this.ws.onopen = () => {
        console.log('✅ 实时服务连接成功');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // 发送用户信息
        this.send({
          type: 'user:join',
          data: {
            userId: this.config.userId,
            userName: this.config.userName
          }
        });

        // 发送队列中的消息
        this.flushMessageQueue();

        if (this.onConnectionChangeCallback) {
          this.onConnectionChangeCallback(true);
        }
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket 错误:', error);
      };

      this.ws.onclose = () => {
        console.log('WebSocket 连接关闭');
        this.isConnected = false;

        // 尝试重连
        this.attemptReconnect();
      };
    } catch (error) {
      console.error('连接实时服务失败:', error);
      this.attemptReconnect();
    }
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.isConnected = false;
    }
  }

  /**
   * 推送笔记变更
   * 验证需求：11.2, 11.3
   */
  pushChange(change: NoteChange): void {
    this.send({
      type: 'note:change',
      data: change
    });
  }

  /**
   * 更新光标位置
   * 验证需求：11.4
   */
  updateCursorPosition(noteId: string, position: number): void {
    this.send({
      type: 'cursor:update',
      data: {
        noteId,
        userId: this.config.userId,
        position
      }
    });
  }

  /**
   * 设置当前编辑的笔记
   */
  setCurrentNote(noteId: string | null): void {
    this.send({
      type: 'note:focus',
      data: {
        noteId,
        userId: this.config.userId
      }
    });
  }

  /**
   * 处理离线编辑
   * 验证需求：11.6
   */
  syncOfflineChanges(changes: NoteChange[]): void {
    this.send({
      type: 'sync:offline',
      data: {
        changes,
        userId: this.config.userId
      }
    });
  }

  /**
   * 设置变更回调
   */
  onNoteChange(callback: (change: NoteChange) => void): void {
    this.onChangeCallback = callback;
  }

  /**
   * 设置用户列表更新回调
   */
  onUsersUpdate(callback: (users: CollaborationUser[]) => void): void {
    this.onUsersUpdateCallback = callback;
  }

  /**
   * 设置连接状态变化回调
   */
  onConnectionChange(callback: (connected: boolean, reconnectInfo?: { attempt: number, max: number }) => void): void {
    this.onConnectionChangeCallback = callback;
  }

  /**
   * 发送消息
   */
  private send(message: any): void {
    if (this.isConnected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      // 离线时加入队列
      this.messageQueue.push(message);
    }
  }

  /**
   * 处理接收到的消息
   */
  private handleMessage(data: string): void {
    try {
      const message = JSON.parse(data);

      switch (message.type) {
        case 'note:change':
          // 接收其他用户的笔记变更
          if (this.onChangeCallback) {
            this.onChangeCallback(message.data);
          }
          break;

        case 'users:update':
          // 更新协作用户列表
          if (this.onUsersUpdateCallback) {
            this.onUsersUpdateCallback(message.data.users);
          }
          break;

        case 'cursor:update':
          // 光标更新会通过 users:update 消息处理
          break;

        case 'sync:complete':
          // 离线同步完成
          break;

        case 'error':
          console.error('服务器错误:', message.data);
          break;

        default:
          console.warn('未知消息类型:', message.type);
      }
    } catch (error) {
      console.error('解析消息失败:', error);
    }
  }

  /**
   * 尝试重连
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('达到最大重连次数，停止重连');
      if (this.onConnectionChangeCallback) {
        this.onConnectionChangeCallback(false);
      }
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`${delay}ms 后尝试第 ${this.reconnectAttempts} 次重连...`);

    // 通知重连状态
    if (this.onConnectionChangeCallback) {
      this.onConnectionChangeCallback(false, {
        attempt: this.reconnectAttempts,
        max: this.maxReconnectAttempts
      });
    }

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  /**
   * 发送队列中的消息
   */
  private flushMessageQueue(): void {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.send(message);
    }
  }

  /**
   * 检查连接状态
   */
  isConnectedToServer(): boolean {
    return this.isConnected;
  }
}
