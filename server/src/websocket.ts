/**
 * WebSocket 服务器
 * 实现实时协作功能
 */

import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';

interface Client {
  ws: WebSocket;
  userId: string;
  userName: string;
  color: string;
  currentNoteId?: string;
  cursorPosition?: number;
}

const clients = new Map<string, Client>();
const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F'];
let colorIndex = 0;

export function setupWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws: WebSocket) => {
    console.log('新的 WebSocket 连接');

    let clientId: string | null = null;

    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        handleMessage(ws, message, clientId);
        
        if (message.type === 'user:join') {
          clientId = message.data.userId;
        }
      } catch (error) {
        console.error('处理消息失败:', error);
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '无效的消息格式' }
        }));
      }
    });

    ws.on('close', () => {
      if (clientId) {
        console.log(`用户 ${clientId} 断开连接`);
        clients.delete(clientId);
        broadcastUsersList();
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket 错误:', error);
    });
  });

  console.log('✅ WebSocket 服务器已启动');
}

function handleMessage(ws: WebSocket, message: any, clientId: string | null): void {
  switch (message.type) {
    case 'user:join':
      handleUserJoin(ws, message.data);
      break;

    case 'note:change':
      handleNoteChange(message.data, clientId);
      break;

    case 'cursor:update':
      handleCursorUpdate(message.data, clientId);
      break;

    case 'note:focus':
      handleNoteFocus(message.data, clientId);
      break;

    case 'sync:offline':
      handleOfflineSync(ws, message.data);
      break;

    default:
      console.warn('未知消息类型:', message.type);
  }
}

function handleUserJoin(ws: WebSocket, data: any): void {
  const { userId, userName } = data;
  
  // 检查用户是否已存在（重连情况）
  const existingClient = clients.get(userId);
  let color: string;
  
  if (existingClient) {
    // 重连：保留原来的颜色
    color = existingClient.color;
    console.log(`用户 ${userName} (${userId}) 重新连接`);
  } else {
    // 新用户：分配新颜色
    color = colors[colorIndex % colors.length];
    colorIndex++;
    console.log(`新用户 ${userName} (${userId}) 加入`);
  }

  // 保存/更新客户端信息
  clients.set(userId, {
    ws,
    userId,
    userName,
    color,
    currentNoteId: existingClient?.currentNoteId,
    cursorPosition: existingClient?.cursorPosition
  });

  // 立即广播用户列表更新
  broadcastUsersList();
}

function handleNoteChange(change: any, senderId: string | null): void {
  // 广播笔记变更给其他用户
  const message = JSON.stringify({
    type: 'note:change',
    data: change
  });

  clients.forEach((client, userId) => {
    // 不发送给发起变更的用户
    if (userId !== senderId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  });

  console.log(`笔记变更已广播: ${change.type} - ${change.noteId}`);
}

function handleCursorUpdate(data: any, senderId: string | null): void {
  const { noteId, position } = data;

  // 更新发送者的光标位置
  if (senderId) {
    const client = clients.get(senderId);
    if (client) {
      client.currentNoteId = noteId;
      client.cursorPosition = position;
    }
  }

  // 立即广播用户列表更新（包含最新的光标位置）
  broadcastUsersList();
}

function handleNoteFocus(data: any, senderId: string | null): void {
  const { noteId } = data;

  // 更新发送者当前编辑的笔记
  if (senderId) {
    const client = clients.get(senderId);
    if (client) {
      client.currentNoteId = noteId;
      // 切换笔记时清除光标位置
      if (!noteId) {
        client.cursorPosition = undefined;
      }
    }
  }

  // 广播用户列表更新
  broadcastUsersList();
}

function handleOfflineSync(ws: WebSocket, data: any): void {
  const { changes, userId } = data;

  console.log(`处理用户 ${userId} 的离线同步，共 ${changes.length} 条变更`);

  // 处理每个离线变更
  changes.forEach((change: any) => {
    handleNoteChange(change, userId);
  });

  // 发送同步完成消息
  ws.send(JSON.stringify({
    type: 'sync:complete',
    data: { count: changes.length }
  }));
}

function broadcastUsersList(): void {
  const usersList = Array.from(clients.values()).map(client => ({
    id: client.userId,
    name: client.userName,
    color: client.color,
    cursorPosition: client.cursorPosition,
    currentNoteId: client.currentNoteId
  }));

  const message = JSON.stringify({
    type: 'users:update',
    data: { users: usersList }
  });

  clients.forEach(client => {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(message);
    }
  });
}
