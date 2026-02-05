<script setup lang="ts">
/**
 * CollaborationStatus 组件
 * 显示实时协作连接状态和在线用户
 */

import { computed } from 'vue';
import type { CollaborationUser } from '../services/RealtimeService';

interface Props {
  /** 是否已连接 */
  connected: boolean;
  /** 协作用户列表 */
  collaborators: CollaborationUser[];
  /** 当前用户名 */
  currentUserName: string;
}

const props = defineProps<Props>();

// 计算在线总人数（包括自己）
const totalUsers = computed(() => {
  return props.collaborators.length + 1;
});
</script>

<template>
  <div class="collaboration-status">
    <!-- 当前用户名（只读） -->
    <div class="current-user">
      <span class="user-name">{{ props.currentUserName }}</span>
    </div>

    <!-- 连接状态指示器 -->
    <div class="connection-indicator" :class="{ connected: props.connected }">
      <span class="status-dot"></span>
      <span class="status-text">
        {{ props.connected ? '在线' : '离线' }}
      </span>
    </div>

    <!-- 在线用户总数 -->
    <div v-if="props.connected" class="online-count">
      <span class="count-icon">👥</span>
      <span class="count-text">{{ totalUsers }}</span>
    </div>

    <!-- 在线用户列表 -->
    <div v-if="props.connected && props.collaborators.length > 0" class="collaborators">
      <div class="collaborators-list">
        <div
          v-for="user in props.collaborators"
          :key="user.id"
          class="user-avatar"
          :style="{ backgroundColor: user.color }"
          :title="user.name"
        >
          {{ user.name.charAt(0).toUpperCase() }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.collaboration-status {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 1rem;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
}

/* 当前用户名 */
.current-user {
  display: flex;
  align-items: center;
}

.user-name {
  font-size: 0.875rem;
  color: white;
  font-weight: 600;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  background-color: rgba(255, 255, 255, 0.1);
}

.connection-indicator {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #999999;
  animation: pulse-offline 2s ease-in-out infinite;
}

.connection-indicator.connected .status-dot {
  background-color: #4caf50;
  animation: pulse-online 2s ease-in-out infinite;
}

.status-text {
  font-size: 0.875rem;
  color: white;
  font-weight: 500;
}

/* 在线人数 */
.online-count {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem 0.625rem;
  background-color: rgba(255, 255, 255, 0.15);
  border-radius: 12px;
}

.count-icon {
  font-size: 1rem;
  line-height: 1;
}

.count-text {
  font-size: 0.875rem;
  color: white;
  font-weight: 600;
  min-width: 1.25rem;
  text-align: center;
}

.collaborators {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.collaborators-list {
  display: flex;
  gap: 0.25rem;
}

.user-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 600;
  color: white;
  border: 2px solid white;
  cursor: pointer;
  transition: transform 0.2s;
}

.user-avatar:hover {
  transform: scale(1.1);
}

@keyframes pulse-online {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.6;
  }
}

@keyframes pulse-offline {
  0%, 100% {
    opacity: 0.5;
  }
  50% {
    opacity: 0.2;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .collaboration-status {
    padding: 0.375rem 0.75rem;
    gap: 0.75rem;
  }

  .user-name {
    font-size: 0.8125rem;
  }

  .status-text {
    font-size: 0.8125rem;
  }

  .count-icon {
    font-size: 0.875rem;
  }

  .count-text {
    font-size: 0.8125rem;
  }

  .user-avatar {
    width: 24px;
    height: 24px;
    font-size: 0.6875rem;
  }
}

@media (max-width: 420px) {
  .collaboration-status {
    padding: 0.25rem 0.5rem;
    gap: 0.5rem;
  }

  .user-name {
    font-size: 0.75rem;
    max-width: 80px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status-text {
    display: none; /* 小屏幕只显示状态点 */
  }

  .count-icon {
    font-size: 0.8125rem;
  }

  .count-text {
    font-size: 0.75rem;
  }
}
</style>
