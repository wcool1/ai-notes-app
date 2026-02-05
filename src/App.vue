<script setup lang="ts">
/**
 * App.vue - 主应用组件
 * 集成所有组件，实现核心功能
 * 
 * 功能：
 * - 集成 NoteList 和 NoteDetail 组件
 * - 实现组件间的事件通信
 * - 管理应用状态（当前选中的笔记、笔记列表）
 * - 集成 AIModal 组件
 * - 实现 AI 处理流程（触发 → 流式显示 → 接受/丢弃）
 * 
 * 验证需求：1.1, 1.2, 1.3, 1.4, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 15.2, 15.6
 */

import { ref, computed, onMounted, onUnmounted } from 'vue';
import NoteList from './components/NoteList.vue';
import NoteDetail from './components/NoteDetail.vue';
import AIModal from './components/AIModal.vue';
import ConfigModal from './components/ConfigModal.vue';
import ToastContainer from './components/ToastContainer.vue';
import CollaborationStatus from './components/CollaborationStatus.vue';
import { NoteService } from './services/NoteService';
import { AIService } from './services/AIService';
import { RemoteStorageAdapter } from './services/RemoteStorageAdapter';
import { RealtimeService } from './services/RealtimeService';
import { ToastService } from './services/ToastService';
import type { Note, TagConfig, TagFilterMode } from './types/note';
import type { AIStreamChunk } from './types/note';
import type { AppConfig } from './types/config';
import type { NoteChange, CollaborationUser } from './services/RealtimeService';
import { loadTagsFromStorage, saveTagsToStorage, createTag, validateTagName } from './utils/tagUtils';

// LocalStorage 配置键名
const CONFIG_STORAGE_KEY = 'ai-notes-app:config';
const CATEGORIES_STORAGE_KEY = 'ai-notes-app:categories';

// 初始化服务 - 使用远程存储适配器连接后端
const storageService = new RemoteStorageAdapter({
  apiUrl: 'http://localhost:3001'
});
const noteService = new NoteService(storageService);

// AI 服务将在配置加载后初始化
let aiService: AIService;

// 实时协作服务
let realtimeService: RealtimeService | null = null;

// 应用状态
const notes = ref<Note[]>([]);
const selectedNote = ref<Note | null>(null);
const isLoading = ref(true);

// 分类状态
const categories = ref<string[]>(loadCategoriesFromStorage());
const selectedCategory = ref<string | null>(null);

// 标签状态
const tags = ref<TagConfig[]>(loadTagsFromStorage());
const selectedTags = ref<string[]>([]);
const tagFilterMode = ref<TagFilterMode>('OR');

/**
 * 从 LocalStorage 加载分类列表
 */
function loadCategoriesFromStorage(): string[] {
  try {
    const data = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      // 如果有保存的分类，使用保存的；否则使用默认分类
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : ['工作', '学习', '生活', '想法'];
    }
  } catch (error) {
    console.error('加载分类列表失败:', error);
  }
  // 默认分类
  return ['工作', '学习', '生活', '想法'];
}

/**
 * 保存分类列表到 LocalStorage
 */
function saveCategoriesToStorage() {
  try {
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories.value));
  } catch (error) {
    console.error('保存分类列表失败:', error);
    ToastService.error('保存分类失败');
  }
}

// 实时协作状态
const isRealtimeConnected = ref(false);
const collaborators = ref<CollaborationUser[]>([]);
const currentUserName = ref(getUserName());
const userDismissedReconnect = ref(false); // 用户是否关闭了重连提示
let currentReconnectToastId: number | null = null; // 当前重连提示的 Toast ID

// Toast 容器引用
const toastContainerRef = ref<InstanceType<typeof ToastContainer> | null>(null);

// 配置模态框状态
const showConfigModal = ref(false);
const appConfig = ref<AppConfig | null>(null);

// AI 模态框状态
const showAIModal = ref(false);
const aiStreamContent = ref('');
const isAIStreaming = ref(false);
const selectedTextForAI = ref<string>('');
const originalNoteContent = ref<string>(''); // 保存原始笔记内容，用于验证需求 4.3

/**
 * 从 LocalStorage 加载配置
 */
function loadConfigFromStorage(): AppConfig | null {
  try {
    const data = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!data) {
      return null;
    }
    return JSON.parse(data);
  } catch (error) {
    console.error('加载配置失败:', error);
    return null;
  }
}

/**
 * 初始化 AI 服务
 */
function initializeAIService(config: AppConfig) {
  aiService = new AIService({
    provider: config.llmProvider,
    apiKey: config.llmApiKey,
    model: config.llmModel,
    customApiUrl: config.customApiUrl
  });
}

/**
 * 生成用户 ID
 */
function generateUserId(): string {
  const stored = localStorage.getItem('ai-notes-app:userId');
  if (stored) return stored;
  
  const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  localStorage.setItem('ai-notes-app:userId', userId);
  return userId;
}

/**
 * 获取用户名
 */
function getUserName(): string {
  const stored = localStorage.getItem('ai-notes-app:userName');
  if (stored) return stored;
  
  const userName = `用户${Math.floor(Math.random() * 1000)}`;
  localStorage.setItem('ai-notes-app:userName', userName);
  return userName;
}

/**
 * 初始化实时协作服务
 */
function initializeRealtimeService() {
  try {
    const userId = generateUserId();
    const userName = getUserName();
    
    realtimeService = new RealtimeService({
      wsUrl: 'ws://localhost:3001/ws',
      userId: userId,
      userName: userName
    });

    // 监听连接状态变化
    realtimeService.onConnectionChange((connected, reconnectInfo) => {
      isRealtimeConnected.value = connected;
      
      if (connected) {
        // 连接成功
        ToastService.success('实时协作已连接');
        userDismissedReconnect.value = false; // 重置关闭状态
        
        // 移除之前的重连提示
        if (currentReconnectToastId !== null) {
          ToastService.remove(currentReconnectToastId);
          currentReconnectToastId = null;
        }
      } else {
        // 连接断开
        // 如果用户已经关闭了提示，就不再显示
        if (userDismissedReconnect.value) {
          return;
        }
        
        // 移除之前的重连提示
        if (currentReconnectToastId !== null) {
          ToastService.remove(currentReconnectToastId);
        }
        
        if (reconnectInfo) {
          // 显示重连进度
          const message = `实时协作已断开，正在重连 ${reconnectInfo.attempt}/${reconnectInfo.max}...`;
          currentReconnectToastId = ToastService.warning(message, 0, () => {
            // 用户点击关闭按钮时的回调
            userDismissedReconnect.value = true;
            currentReconnectToastId = null;
          });
        } else {
          // 达到最大重连次数或首次断开
          const message = '实时协作已断开';
          currentReconnectToastId = ToastService.warning(message, 5000, () => {
            userDismissedReconnect.value = true;
            currentReconnectToastId = null;
          });
        }
      }
    });

    // 监听笔记变更
    realtimeService.onNoteChange((change: NoteChange) => {
      handleRemoteNoteChange(change);
    });

    // 监听用户列表更新
    realtimeService.onUsersUpdate((users: CollaborationUser[]) => {
      const currentUserId = generateUserId();
      const newCollaborators = users.filter(u => u.id !== currentUserId);
      
      // 使用新数组替换，确保 Vue 响应式更新
      collaborators.value = [...newCollaborators];
    });

    // 连接到服务器
    realtimeService.connect();
  } catch (error) {
    console.error('初始化实时协作服务失败:', error);
    ToastService.error('实时协作服务初始化失败');
  }
}

/**
 * 处理远程笔记变更
 */
async function handleRemoteNoteChange(change: NoteChange) {
  try {
    switch (change.type) {
      case 'create':
        // 远程创建了新笔记
        if (change.data && change.data.id) {
          const existingNote = notes.value.find(n => n.id === change.data.id);
          if (!existingNote) {
            // 重新加载笔记列表
            await loadNotes();
            ToastService.info(`${change.userId} 创建了新笔记`);
          }
        }
        break;

      case 'update':
        // 远程更新了笔记
        const noteIndex = notes.value.findIndex(n => n.id === change.noteId);
        if (noteIndex !== -1 && change.data) {
          const currentNote = notes.value[noteIndex];
          if (currentNote) {
            // 更新笔记列表中的笔记
            notes.value[noteIndex] = {
              id: currentNote.id,
              title: change.data.title ?? currentNote.title,
              content: change.data.content ?? currentNote.content,
              createdAt: currentNote.createdAt,
              updatedAt: change.timestamp,
              category: change.data.category ?? currentNote.category,
              syncStatus: currentNote.syncStatus
            };

            // 如果是当前选中的笔记，也更新选中状态
            if (selectedNote.value?.id === change.noteId) {
              selectedNote.value = notes.value[noteIndex];
            }
          }
        }
        break;

      case 'delete':
        // 远程删除了笔记
        const deleteIndex = notes.value.findIndex(n => n.id === change.noteId);
        if (deleteIndex !== -1) {
          notes.value.splice(deleteIndex, 1);

          // 如果删除的是当前选中的笔记，切换到第一个笔记
          if (selectedNote.value?.id === change.noteId) {
            selectedNote.value = notes.value.length > 0 ? (notes.value[0] ?? null) : null;
          }

          ToastService.info(`${change.userId} 删除了笔记`);
        }
        break;
    }
  } catch (error) {
    console.error('处理远程笔记变更失败:', error);
  }
}

/**
 * 检查并显示配置界面
 * 验证需求：6.2 - 应用首次启动时提供 API Key 配置界面
 */
function checkAndShowConfig() {
  const config = loadConfigFromStorage();
  
  if (!config || !config.llmApiKey) {
    // 首次启动或没有配置，显示配置界面
    showConfigModal.value = true;
  } else {
    // 已有配置，初始化 AI 服务
    appConfig.value = config;
    initializeAIService(config);
  }
}

/**
 * 处理配置保存
 */
function handleConfigSave(config: AppConfig) {
  appConfig.value = config;
  initializeAIService(config);
  showConfigModal.value = false;
  
  // 显示成功提示（验证需求：10.5 - 用户操作响应时间 < 100ms）
  ToastService.success('配置已保存');
}

/**
 * 处理配置取消
 */
function handleConfigCancel() {
  // 如果没有配置，不允许取消（首次启动必须配置）
  if (!appConfig.value) {
    ToastService.warning('请先完成配置才能使用应用');
    return;
  }
  
  showConfigModal.value = false;
}

/**
 * 打开设置界面
 */
function openSettings() {
  showConfigModal.value = true;
}

/**
 * 计算属性：每个标签的笔记数量
 */
const tagCount = computed(() => {
  const counts: Record<string, number> = {};
  tags.value.forEach(tag => {
    counts[tag.name] = notes.value.filter(note => 
      note.tags?.includes(tag.name)
    ).length;
  });
  return counts;
});

/**
 * 计算属性：按分类和标签筛选的笔记列表
 */
const filteredNotes = computed(() => {
  let result = notes.value;
  
  // 先按分类筛选
  if (selectedCategory.value) {
    // 空字符串表示未分类
    if (selectedCategory.value === '') {
      result = result.filter(note => !note.category);
    } else {
      result = result.filter(note => note.category === selectedCategory.value);
    }
  }
  
  // 再按标签筛选
  if (selectedTags.value.length > 0) {
    result = result.filter(note => {
      if (!note.tags || note.tags.length === 0) return false;
      
      if (tagFilterMode.value === 'AND') {
        // AND 模式: 笔记必须包含所有选中的标签
        return selectedTags.value.every(tag => note.tags!.includes(tag));
      } else {
        // OR 模式: 笔记包含任一选中的标签
        return selectedTags.value.some(tag => note.tags!.includes(tag));
      }
    });
  }
  
  return result;
});

/**
 * 计算属性：每个分类的笔记数量
 */
const categoryCount = computed(() => {
  const count: Record<string, number> = {};
  categories.value.forEach(cat => {
    count[cat] = notes.value.filter(n => n.category === cat).length;
  });
  return count;
});

/**
 * 计算属性：未分类笔记数量
 */
const uncategorizedCount = computed(() => {
  return notes.value.filter(n => !n.category).length;
});

/**
 * 加载所有笔记
 * 验证需求：10.1 - 应用启动时间 < 3 秒
 */
async function loadNotes() {
  try {
    isLoading.value = true;
    notes.value = await noteService.getAllNotes();
    
    // 如果有笔记且没有选中的笔记，自动选中第一个
    if (notes.value.length > 0 && !selectedNote.value) {
      selectedNote.value = notes.value[0] ?? null;
    }
  } catch (error) {
    const message = `加载笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    ToastService.error(message);
    console.error('加载笔记失败:', error);
  } finally {
    isLoading.value = false;
  }
}

/**
 * 处理笔记选择
 * 验证需求：1.2
 */
function handleNoteSelect(noteId: string) {
  const note = notes.value.find(n => n.id === noteId);
  if (note) {
    selectedNote.value = note;
    
    // 通知实时服务当前编辑的笔记
    if (realtimeService && isRealtimeConnected.value) {
      realtimeService.setCurrentNote(noteId);
    }
  }
}

/**
 * 处理光标位置更新
 */
function handleCursorUpdate(position: number) {
  if (selectedNote.value && realtimeService && isRealtimeConnected.value) {
    realtimeService.updateCursorPosition(selectedNote.value.id, position);
  }
}

/**
 * 处理创建笔记
 * 验证需求：1.1, 10.5 - 用户操作响应时间 < 100ms
 */
async function handleNoteCreate() {
  try {
    const newNote = await noteService.createNote('', '');
    notes.value = await noteService.getAllNotes();
    selectedNote.value = newNote;
    
    // 显示成功提示
    ToastService.success('笔记创建成功');

    // 推送创建事件到实时协作服务
    if (realtimeService && isRealtimeConnected.value) {
      realtimeService.pushChange({
        noteId: newNote.id,
        userId: generateUserId(),
        type: 'create',
        data: newNote,
        timestamp: newNote.createdAt
      });
    }
  } catch (error) {
    const message = `创建笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    ToastService.error(message);
    console.error('创建笔记失败:', error);
  }
}

/**
 * 处理笔记更新
 * 验证需求：1.3
 */
async function handleNoteUpdate(updatedNote: Note) {
  try {
    // 传递完整的笔记对象给 updateNote
    await noteService.updateNote(updatedNote.id, updatedNote);
    
    // 更新本地状态
    const index = notes.value.findIndex((n: Note) => n.id === updatedNote.id);
    if (index !== -1) {
      notes.value[index] = updatedNote;
    }
    
    // 更新选中的笔记
    if (selectedNote.value?.id === updatedNote.id) {
      selectedNote.value = updatedNote;
    }

    // 推送变更到实时协作服务
    if (realtimeService && isRealtimeConnected.value) {
      realtimeService.pushChange({
        noteId: updatedNote.id,
        userId: generateUserId(),
        type: 'update',
        data: {
          title: updatedNote.title,
          content: updatedNote.content
        },
        timestamp: updatedNote.updatedAt
      });
    }
  } catch (error) {
    console.error('更新笔记失败:', error);
  }
}

/**
 * 处理删除笔记
 * 验证需求：1.4, 10.5 - 用户操作响应时间 < 100ms
 */
async function handleNoteDelete(noteId: string) {
  try {
    await noteService.deleteNote(noteId);
    notes.value = await noteService.getAllNotes();
    
    // 如果删除的是当前选中的笔记，选中第一个笔记或清空选择
    if (selectedNote.value?.id === noteId) {
      selectedNote.value = notes.value.length > 0 ? (notes.value[0] ?? null) : null;
    }
    
    // 显示成功提示
    ToastService.success('笔记已删除');

    // 推送删除事件到实时协作服务
    if (realtimeService && isRealtimeConnected.value) {
      realtimeService.pushChange({
        noteId,
        userId: generateUserId(),
        type: 'delete',
        data: {},
        timestamp: Date.now()
      });
    }
  } catch (error) {
    const message = `删除笔记失败: ${error instanceof Error ? error.message : '未知错误'}`;
    ToastService.error(message);
    console.error('删除笔记失败:', error);
  }
}

/**
 * 处理 AI 处理触发
 * 验证需求：3.1, 3.2, 3.3, 4.1, 4.3, 10.3 - 网络请求失败的重试功能
 */
async function handleAITrigger(selectedText?: string) {
  if (!selectedNote.value) {
    return;
  }

  // 检查是否已配置 AI 服务
  if (!aiService || !appConfig.value) {
    ToastService.warning('请先配置 AI 服务');
    showConfigModal.value = true;
    return;
  }

  try {
    
    // 保存原始笔记内容（验证需求 4.3：AI 响应期间原笔记不变）
    originalNoteContent.value = selectedNote.value.content;
    
    // 确定要处理的内容
    let contentToProcess: string;
    let operationType: 'polish' | 'expand' | 'summarize' | 'custom' = 'polish';
    
    if (selectedText && selectedText.trim()) {
      // 如果传入的文本包含提示词（扩展、润色、总结），使用 custom 操作类型
      // 检查是否是完整的提示词（包含"请扩展"、"请润色"、"请总结"等关键词）
      if (selectedText.includes('请扩展') || selectedText.includes('请润色') || selectedText.includes('请总结')) {
        contentToProcess = selectedText;
        operationType = 'custom';
        
        // 从提示词中提取原始文本用于替换
        // 提示词格式：请XXX以下内容...\n\n原始文本
        const parts = selectedText.split('\n\n');
        if (parts.length > 1) {
          // 提取原始文本（去掉提示词部分）
          selectedTextForAI.value = parts.slice(1).join('\n\n');
        } else {
          selectedTextForAI.value = selectedText;
        }
      } else {
        // 否则作为选中文本处理（验证需求 3.2：AI 仅处理选中文本）
        contentToProcess = selectedText;
        operationType = 'polish';
        selectedTextForAI.value = selectedText;
      }
    } else {
      // 验证需求 3.3：未选中文本时处理整篇笔记
      // 将标题和内容一起发送
      const title = selectedNote.value.title.trim();
      const content = selectedNote.value.content.trim();
      
      if (title) {
        contentToProcess = `# ${title}\n\n${content}`;
      } else {
        contentToProcess = content;
      }
      
      selectedTextForAI.value = '';
      operationType = 'polish';
    }

    // 如果内容为空，提示用户
    if (!contentToProcess.trim()) {
      ToastService.warning('笔记内容为空，无法进行 AI 处理');
      return;
    }

    // 显示 AI 模态框（验证需求 4.1）
    showAIModal.value = true;
    aiStreamContent.value = '';
    isAIStreaming.value = true;

    // 调用 AI 服务进行流式处理（验证需求 4.2）
    await aiService.processTextStream(
      {
        content: contentToProcess,
        operation: operationType
      },
      (chunk: AIStreamChunk) => {
        // 流式显示内容
        if (!chunk.done) {
          aiStreamContent.value += chunk.delta;
        } else {
          isAIStreaming.value = false;
        }
      },
      (error: Error) => {
        // 错误处理（验证需求 10.3：显示重试选项）
        isAIStreaming.value = false;
        const message = `AI 处理失败: ${error.message}`;
        ToastService.error(message, 0); // 不自动关闭，让用户看到重试提示
        console.error('AI 处理失败:', error);
      }
    );
  } catch (error) {
    isAIStreaming.value = false;
    const message = `AI 处理失败: ${error instanceof Error ? error.message : '未知错误'}`;
    ToastService.error(message, 0); // 不自动关闭
    console.error('AI 处理失败:', error);
  }
}

/**
 * 处理接受 AI 建议
 * 验证需求：5.1, 10.5 - 用户操作响应时间 < 100ms
 */
async function handleAIAccept() {
  if (!selectedNote.value || !aiStreamContent.value) {
    return;
  }

  try {
    
    let newContent: string;
    
    // 如果有选中文本，只替换选中部分
    if (selectedTextForAI.value) {
      newContent = selectedNote.value.content.replace(
        selectedTextForAI.value,
        aiStreamContent.value
      );
    } else {
      // 否则替换整篇内容
      newContent = aiStreamContent.value;
    }

    // 更新笔记内容
    const updatedNote: Note = {
      ...selectedNote.value,
      content: newContent,
      updatedAt: Date.now()
    };

    await handleNoteUpdate(updatedNote);
    
    // 关闭模态框
    showAIModal.value = false;
    aiStreamContent.value = '';
    selectedTextForAI.value = '';
    
    // 显示成功提示
    ToastService.success('AI 建议已应用');
  } catch (error) {
    const message = `接受 AI 建议失败: ${error instanceof Error ? error.message : '未知错误'}`;
    ToastService.error(message);
    console.error('接受 AI 建议失败:', error);
  }
}

/**
 * 处理丢弃 AI 建议
 * 验证需求：5.2
 */
function handleAIReject() {
  // 关闭模态框，保持原笔记内容不变
  showAIModal.value = false;
  aiStreamContent.value = '';
  selectedTextForAI.value = '';
  
  // 验证需求 5.2：丢弃 AI 建议保持笔记不变
  // 原笔记内容已经保持不变，无需额外操作
}

/**
 * 处理标签切换
 */
function handleTagToggle(tag: string) {
  const index = selectedTags.value.indexOf(tag);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
  } else {
    selectedTags.value.push(tag);
  }
}

/**
 * 处理标签筛选模式切换
 */
function handleTagModeToggle() {
  tagFilterMode.value = tagFilterMode.value === 'AND' ? 'OR' : 'AND';
}

/**
 * 处理添加标签
 */
function handleTagAdd() {
  const tagName = prompt('请输入标签名称:');
  if (!tagName) return;
  
  const validation = validateTagName(tagName);
  if (!validation.valid) {
    ToastService.error(validation.error || '标签名称无效');
    return;
  }
  
  // 检查标签是否已存在
  if (tags.value.some(t => t.name === tagName)) {
    ToastService.warning('标签已存在');
    return;
  }
  
  // 创建新标签
  const newTag = createTag(tagName);
  tags.value.push(newTag);
  saveTagsToStorage(tags.value);
  ToastService.success(`标签"${tagName}"已添加`);
}

/**
 * 处理删除标签
 */
function handleTagDelete(tagName: string) {
  // 从标签列表中删除
  tags.value = tags.value.filter(t => t.name !== tagName);
  saveTagsToStorage(tags.value);
  
  // 从所有笔记中移除该标签
  notes.value.forEach(note => {
    if (note.tags?.includes(tagName)) {
      note.tags = note.tags.filter(t => t !== tagName);
      noteService.updateNote(note.id, note);
    }
  });
  
  // 从选中标签中移除
  const index = selectedTags.value.indexOf(tagName);
  if (index > -1) {
    selectedTags.value.splice(index, 1);
  }
  
  ToastService.success(`标签"${tagName}"已删除`);
}

/**
 * 处理笔记标签变更
 */
function handleNoteTagsChange(noteId: string, newTags: string[]) {
  console.log('App - handleNoteTagsChange:', { noteId, newTags });
  const note = notes.value.find(n => n.id === noteId);
  if (note) {
    console.log('App - 找到笔记，更新标签:', note.title);
    note.tags = newTags;
    handleNoteUpdate(note);
  } else {
    console.error('App - 未找到笔记:', noteId);
  }
}

/**
 * 处理创建新标签（从 TagSelector 组件）
 */
function handleTagCreate(tagName: string) {
  const validation = validateTagName(tagName);
  if (!validation.valid) {
    ToastService.error(validation.error || '标签名称无效');
    return;
  }
  
  // 检查标签是否已存在
  if (tags.value.some(t => t.name === tagName)) {
    return; // 标签已存在,不需要创建
  }
  
  // 创建新标签
  const newTag = createTag(tagName);
  tags.value.push(newTag);
  saveTagsToStorage(tags.value);
  ToastService.success(`标签"${tagName}"已创建`);
}

/**
 * 处理分类选择
 */
function handleCategorySelect(category: string | null) {
  selectedCategory.value = category;
}

/**
 * 处理添加分类
 */
function handleCategoryAdd() {
  const categoryName = prompt('请输入新分类名称：');
  if (categoryName && categoryName.trim()) {
    const trimmedName = categoryName.trim();
    if (!categories.value.includes(trimmedName)) {
      categories.value.push(trimmedName);
      saveCategoriesToStorage(); // 保存到 localStorage
      ToastService.success(`分类"${trimmedName}"已添加`);
    } else {
      ToastService.warning('该分类已存在');
    }
  }
}

/**
 * 处理删除分类
 */
function handleCategoryDelete(category: string) {
  categories.value = categories.value.filter(c => c !== category);
  
  // 清除该分类下所有笔记的分类标记
  notes.value.forEach(note => {
    if (note.category === category) {
      note.category = undefined;
      // 更新笔记到后端
      handleNoteUpdate(note);
    }
  });
  
  // 如果当前筛选的是被删除的分类，切换到全部笔记
  if (selectedCategory.value === category) {
    selectedCategory.value = null;
  }
  
  saveCategoriesToStorage(); // 保存到 localStorage
  ToastService.success(`分类"${category}"已删除`);
}

/**
 * 组件挂载时加载笔记和检查配置
 * 验证需求：10.1 - 应用启动时间 < 3 秒
 */
onMounted(() => {
  // 初始化 Toast 服务
  if (toastContainerRef.value) {
    ToastService.setContainer(toastContainerRef.value);
  }
  
  // 先检查配置
  checkAndShowConfig();
  
  // 加载笔记（异步，不阻塞界面显示）
  loadNotes();

  // 初始化实时协作服务
  initializeRealtimeService();
});

/**
 * 组件卸载时清理资源
 */
onUnmounted(() => {
  // 断开实时协作连接
  if (realtimeService) {
    realtimeService.disconnect();
  }
});
</script>

<template>
  <div class="app">
    <!-- Toast 容器 -->
    <ToastContainer ref="toastContainerRef" />
    
    <!-- 应用头部 -->
    <header class="app-header">
      <div class="header-content">
        <h1 class="app-title">
          <span class="title-icon">📝</span>
          AI 笔记应用
        </h1>
        <div class="header-right">
          <!-- 协作状态 -->
          <CollaborationStatus
            :connected="isRealtimeConnected"
            :collaborators="collaborators"
            :current-user-name="currentUserName"
          />
          <button
            class="btn-settings"
            @click="openSettings"
            aria-label="打开设置"
            title="设置"
          >
            <span class="settings-icon">⚙️</span>
            <span class="settings-text">设置</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 主内容区域 -->
    <div class="app-container">
      <!-- 左侧：笔记列表 -->
      <aside class="app-sidebar">
        <NoteList
          :notes="filteredNotes"
          :selected-note-id="selectedNote?.id"
          :categories="categories"
          :selected-category="selectedCategory"
          :category-count="categoryCount"
          :uncategorized-count="uncategorizedCount"
          :total-count="notes.length"
          :tags="tags"
          :selected-tags="selectedTags"
          :tag-filter-mode="tagFilterMode"
          :tag-count="tagCount"
          @note-select="handleNoteSelect"
          @note-create="handleNoteCreate"
          @note-delete="handleNoteDelete"
          @category-select="handleCategorySelect"
          @category-add="handleCategoryAdd"
          @category-delete="handleCategoryDelete"
          @tag-toggle="handleTagToggle"
          @tag-mode-toggle="handleTagModeToggle"
          @tag-add="handleTagAdd"
          @tag-delete="handleTagDelete"
        />
      </aside>

      <!-- 右侧：笔记详情 -->
      <main class="app-main">
        <!-- 加载状态 -->
        <div v-if="isLoading" class="loading-state">
          <div class="loading-spinner"></div>
          <p class="loading-text">加载中...</p>
        </div>

        <!-- 空状态：没有笔记 -->
        <div v-else-if="!selectedNote" class="empty-state">
          <div class="empty-icon">📝</div>
          <h2 class="empty-title">欢迎使用 AI 笔记应用</h2>
          <p class="empty-description">点击左侧的"新建笔记"按钮开始创建您的第一条笔记</p>
        </div>

        <!-- 笔记详情 -->
        <NoteDetail
          v-else
          :note="selectedNote"
          :collaborators="collaborators"
          :categories="categories"
          :tags="tags"
          @note-update="handleNoteUpdate"
          @ai-trigger="handleAITrigger"
          @cursor-update="handleCursorUpdate"
          @tags-change="(newTags) => selectedNote && handleNoteTagsChange(selectedNote.id, newTags)"
          @tag-create="handleTagCreate"
        />
      </main>
    </div>

    <!-- AI 模态框 -->
    <AIModal
      :visible="showAIModal"
      :stream-content="aiStreamContent"
      :is-streaming="isAIStreaming"
      @accept="handleAIAccept"
      @reject="handleAIReject"
    />

    <!-- 配置模态框 -->
    <ConfigModal
      :visible="showConfigModal"
      :initial-config="appConfig || undefined"
      @save="handleConfigSave"
      @cancel="handleConfigCancel"
    />
  </div>
</template>

<style scoped>
/**
 * App 主应用样式
 * 使用 Scoped CSS 确保样式隔离
 */

/* 全局重置 */
* {
  box-sizing: border-box;
}

/* 应用容器 */
.app {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #f5f5f5;
}

/* 应用头部 */
.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.875rem 1.5rem;
  max-width: 100%;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.app-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: white;
}

.title-icon {
  font-size: 1.5rem;
  line-height: 1;
}

.btn-settings {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background-color: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  color: white;
  font-size: 0.9375rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 44px;
}

.btn-settings:hover {
  background-color: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.5);
  transform: translateY(-1px);
}

.btn-settings:active {
  transform: translateY(0);
}

.settings-icon {
  font-size: 1.125rem;
  line-height: 1;
}

.settings-text {
  line-height: 1;
}

/* 主内容容器 */
.app-container {
  flex: 1;
  display: flex;
  overflow: hidden;
}

/* 侧边栏（笔记列表） */
.app-sidebar {
  width: 320px;
  flex-shrink: 0;
  overflow: hidden;
  background-color: #ffffff;
  border-right: 1px solid #e0e0e0;
}

/* 主内容区域（笔记详情） */
.app-main {
  flex: 1;
  overflow: hidden;
  background-color: #ffffff;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 1rem;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e0e0e0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  margin: 0;
  color: #666666;
  font-size: 1rem;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2rem;
  text-align: center;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

.empty-title {
  margin: 0 0 0.75rem 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: #333333;
}

.empty-description {
  margin: 0;
  font-size: 1rem;
  color: #666666;
  max-width: 400px;
}

/* 动画定义 */

/* 错误横幅滑入动画 */
@keyframes slide-down {
  from {
    transform: translateY(-100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

/* 加载旋转动画 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 响应式设计 - 移动端（375px ~ 768px）*/
/* 验证需求：7.2, 7.3, 7.4 */
@media (max-width: 768px) {
  .header-content {
    padding: 0.75rem 1rem;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .header-right {
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .app-title {
    font-size: 1.125rem;
  }

  .title-icon {
    font-size: 1.25rem;
  }

  .btn-settings {
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
  }

  .settings-text {
    display: none; /* 移动端只显示图标 */
  }

  .app-container {
    flex-direction: column;
  }

  .app-sidebar {
    width: 100%;
    height: 40%;
    border-right: none;
    border-bottom: 1px solid #e0e0e0;
  }

  .app-main {
    height: 60%;
  }

  .empty-icon {
    font-size: 3rem;
  }

  .empty-title {
    font-size: 1.25rem;
  }

  .empty-description {
    font-size: 0.9375rem;
  }
}

/* 小屏幕移动设备（375px ~ 420px）*/
/* 验证需求：7.2 */
@media (max-width: 420px) {
  .header-content {
    padding: 0.625rem 0.875rem;
  }

  .app-title {
    font-size: 1rem;
  }

  .title-icon {
    font-size: 1.125rem;
  }

  .btn-settings {
    padding: 0.5rem;
    min-width: 44px;
  }

  .empty-icon {
    font-size: 2.5rem;
  }

  .empty-title {
    font-size: 1.125rem;
  }

  .empty-description {
    font-size: 0.875rem;
    padding: 0 1rem;
  }

  .loading-spinner {
    width: 40px;
    height: 40px;
  }

  .loading-text {
    font-size: 0.9375rem;
  }
}

/* 平板设备（769px ~ 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 769px) and (max-width: 1024px) {
  .header-content {
    padding: 0.875rem 1.25rem;
  }

  .app-sidebar {
    width: 280px;
  }
}

/* 桌面端（> 1024px）*/
/* 验证需求：7.1, 7.3 */
@media (min-width: 1025px) {
  .header-content {
    padding: 1rem 1.75rem;
  }

  .app-title {
    font-size: 1.375rem;
  }

  .title-icon {
    font-size: 1.625rem;
  }

  .btn-settings {
    padding: 0.625rem 1.125rem;
    font-size: 1rem;
  }

  .app-sidebar {
    width: 360px;
  }
}

/* 大屏幕桌面端（> 1440px）*/
/* 验证需求：7.1 */
@media (min-width: 1441px) {
  .header-content {
    padding: 1.125rem 2rem;
  }

  .app-title {
    font-size: 1.5rem;
  }

  .title-icon {
    font-size: 1.75rem;
  }

  .btn-settings {
    padding: 0.75rem 1.25rem;
    font-size: 1.0625rem;
  }

  .app-sidebar {
    width: 400px;
  }

  .empty-icon {
    font-size: 5rem;
  }

  .empty-title {
    font-size: 1.75rem;
  }

  .empty-description {
    font-size: 1.125rem;
  }
}

/* 减少动画（用户偏好设置） */
@media (prefers-reduced-motion: reduce) {
  .loading-spinner {
    animation: none;
  }
}
</style>
