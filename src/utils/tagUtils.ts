/**
 * 标签工具函数
 */

import type { TagConfig } from '../types/note';

/**
 * 预设标签颜色映射
 */
export const TAG_COLORS: Record<string, string> = {
  '重要': '#f44336',      // 红色
  '待办': '#ff9800',      // 橙色
  '灵感': '#ffeb3b',      // 黄色
  '已完成': '#4caf50',    // 绿色
  '归档': '#9e9e9e',      // 灰色
};

/**
 * 默认标签颜色列表
 */
export const DEFAULT_TAG_COLORS = [
  '#f44336', // 红色
  '#e91e63', // 粉色
  '#9c27b0', // 紫色
  '#673ab7', // 深紫色
  '#3f51b5', // 靛蓝色
  '#2196f3', // 蓝色
  '#03a9f4', // 浅蓝色
  '#00bcd4', // 青色
  '#009688', // 蓝绿色
  '#4caf50', // 绿色
  '#8bc34a', // 浅绿色
  '#cddc39', // 黄绿色
  '#ffeb3b', // 黄色
  '#ffc107', // 琥珀色
  '#ff9800', // 橙色
  '#ff5722', // 深橙色
  '#795548', // 棕色
  '#9e9e9e', // 灰色
  '#607d8b', // 蓝灰色
];

/**
 * 获取默认标签配置
 */
export function getDefaultTags(): TagConfig[] {
  return [
    { name: '重要', color: TAG_COLORS['重要'], createdAt: Date.now() },
    { name: '待办', color: TAG_COLORS['待办'], createdAt: Date.now() },
    { name: '灵感', color: TAG_COLORS['灵感'], createdAt: Date.now() },
    { name: '已完成', color: TAG_COLORS['已完成'], createdAt: Date.now() },
    { name: '归档', color: TAG_COLORS['归档'], createdAt: Date.now() },
  ];
}

/**
 * 为新标签生成随机颜色
 */
export function getRandomTagColor(): string {
  const randomIndex = Math.floor(Math.random() * DEFAULT_TAG_COLORS.length);
  return DEFAULT_TAG_COLORS[randomIndex];
}

/**
 * 根据标签名称获取颜色
 * 如果是预设标签,返回预设颜色;否则返回随机颜色
 */
export function getTagColor(tagName: string): string {
  return TAG_COLORS[tagName] || getRandomTagColor();
}

/**
 * 从 localStorage 加载标签配置
 */
export function loadTagsFromStorage(): TagConfig[] {
  try {
    const stored = localStorage.getItem('ai-notes-app:tags');
    if (stored) {
      const tags = JSON.parse(stored) as TagConfig[];
      return tags;
    }
  } catch (error) {
    console.error('加载标签配置失败:', error);
  }
  
  // 如果没有存储的数据或加载失败,返回默认标签
  return getDefaultTags();
}

/**
 * 保存标签配置到 localStorage
 */
export function saveTagsToStorage(tags: TagConfig[]): void {
  try {
    localStorage.setItem('ai-notes-app:tags', JSON.stringify(tags));
  } catch (error) {
    console.error('保存标签配置失败:', error);
  }
}

/**
 * 创建新标签
 */
export function createTag(name: string, color?: string): TagConfig {
  return {
    name,
    color: color || getTagColor(name),
    createdAt: Date.now(),
  };
}

/**
 * 验证标签名称
 */
export function validateTagName(name: string): { valid: boolean; error?: string } {
  if (!name || !name.trim()) {
    return { valid: false, error: '标签名称不能为空' };
  }
  
  if (name.length > 20) {
    return { valid: false, error: '标签名称不能超过 20 个字符' };
  }
  
  // 检查是否包含特殊字符
  const invalidChars = /[<>:"/\\|?*]/;
  if (invalidChars.test(name)) {
    return { valid: false, error: '标签名称不能包含特殊字符' };
  }
  
  return { valid: true };
}

/**
 * 根据背景色计算文字颜色
 */
export function getTextColorForBackground(bgColor: string): string {
  // 移除 # 号
  const hex = bgColor.replace('#', '');
  
  // 转换为 RGB
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  // 计算亮度 (使用 YIQ 公式)
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  
  // 亮度大于 128 使用深色文字,否则使用浅色文字
  return brightness > 128 ? '#333333' : '#ffffff';
}
