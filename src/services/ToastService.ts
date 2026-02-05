/**
 * Toast 服务
 * 提供全局 Toast 通知功能
 * 
 * 功能：
 * - 显示错误、成功、警告和信息提示
 * - 支持自定义显示时长
 * - 与 ToastContainer 组件配合使用
 * 
 * 验证需求：10.2 - 显示友好的错误提示
 */

export type ToastType = 'error' | 'success' | 'warning' | 'info';

export interface ToastOptions {
  /** 消息内容 */
  message: string;
  /** Toast 类型 */
  type?: ToastType;
  /** 显示时长（毫秒），0 表示不自动关闭 */
  duration?: number;
  /** 关闭回调 */
  onClose?: () => void;
}

/**
 * Toast 服务类
 */
class ToastServiceClass {
  private containerRef: any = null;

  /**
   * 设置 ToastContainer 引用
   */
  setContainer(container: any) {
    this.containerRef = container;
  }

  /**
   * 显示 Toast
   */
  show(options: ToastOptions): number | null {
    if (!this.containerRef) {
      console.warn('ToastContainer 未初始化');
      return null;
    }

    const { message, type = 'info', duration = 3000, onClose } = options;
    return this.containerRef.addToast(message, type, duration, onClose);
  }

  /**
   * 显示错误提示
   */
  error(message: string, duration = 5000, onClose?: () => void): number | null {
    return this.show({ message, type: 'error', duration, onClose });
  }

  /**
   * 显示成功提示
   */
  success(message: string, duration = 3000, onClose?: () => void): number | null {
    return this.show({ message, type: 'success', duration, onClose });
  }

  /**
   * 显示警告提示
   */
  warning(message: string, duration = 4000, onClose?: () => void): number | null {
    return this.show({ message, type: 'warning', duration, onClose });
  }

  /**
   * 显示信息提示
   */
  info(message: string, duration = 3000, onClose?: () => void): number | null {
    return this.show({ message, type: 'info', duration, onClose });
  }

  /**
   * 移除 Toast
   */
  remove(id: number): void {
    if (this.containerRef) {
      this.containerRef.removeToast(id);
    }
  }
}

// 导出单例
export const ToastService = new ToastServiceClass();
