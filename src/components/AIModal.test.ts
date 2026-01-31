/**
 * AIModal 组件测试
 * 包含属性测试和单元测试
 * 
 * 测试框架：Vitest + Vue Testing Library + fast-check
 * 
 * 验证需求：4.1, 4.2, 4.4
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/vue';
import * as fc from 'fast-check';
import AIModal from './AIModal.vue';

// ============================================================================
// 属性测试
// ============================================================================

describe('AIModal - 属性测试', () => {
  /**
   * 属性 12：流式渲染逐步显示内容
   * 验证需求：4.2
   * 
   * Feature: ai-notes-app, Property 12: 流式渲染逐步显示内容
   * 
   * 对于任意 AI 响应流，流式渲染器应该逐步显示内容，
   * 每次接收到新的文本块时，显示的内容应该增加。
   */
  it('Property 12: 流式渲染逐步显示内容', async () => {
    await fc.assert(
      fc.asyncProperty(
        // 生成一个字符串数组，模拟流式响应的文本块
        fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 }),
        async (chunks) => {
          let accumulatedContent = '';
          const { rerender, container } = render(AIModal, {
            props: {
              visible: true,
              streamContent: '',
              isStreaming: true
            }
          });

          // 模拟流式接收文本块
          for (const chunk of chunks) {
            accumulatedContent += chunk;
            
            await rerender({
              visible: true,
              streamContent: accumulatedContent,
              isStreaming: true
            });

            // 验证：显示的内容应该包含累积的内容
            const contentElement = container.querySelector('.stream-content');
            if (contentElement) {
              const displayedContent = contentElement.textContent || '';
              // 移除光标字符进行比较
              const cleanContent = displayedContent.replace('|', '').trim();
              
              // 验证内容逐步增加
              if (cleanContent.length > 0) {
                expect(accumulatedContent).toContain(cleanContent.substring(0, Math.min(cleanContent.length, accumulatedContent.length)));
              }
            }
          }

          // 验证：最终内容应该等于所有块的累积
          const finalContent = container.querySelector('.stream-content');
          if (finalContent) {
            const displayedText = finalContent.textContent?.replace('|', '').trim() || '';
            expect(displayedText).toBe(accumulatedContent);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ============================================================================
// 单元测试
// ============================================================================

describe('AIModal - 单元测试', () => {
  describe('渲染测试 (需求 4.1)', () => {
    it('visible 为 false 时不应该渲染模态框', () => {
      const { container } = render(AIModal, {
        props: {
          visible: false,
          streamContent: '',
          isStreaming: false
        }
      });

      expect(container.querySelector('.modal-backdrop')).toBeFalsy();
    });

    it('visible 为 true 时应该渲染模态框', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.getByText('AI 处理结果')).toBeTruthy();
    });

    it('应该渲染模态框标题和图标', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      expect(screen.getByText('✨')).toBeTruthy();
      expect(screen.getByText('AI 处理结果')).toBeTruthy();
    });

    it('非流式传输时应该显示关闭按钮', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      const closeButton = screen.getByLabelText('关闭');
      expect(closeButton).toBeTruthy();
    });

    it('流式传输时不应该显示关闭按钮', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: true
        }
      });

      expect(screen.queryByLabelText('关闭')).toBeFalsy();
    });
  });

  describe('加载状态指示器 (需求 10.4)', () => {
    it('流式传输且无内容时应该显示加载指示器', () => {
      const { container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: true
        }
      });

      expect(container.querySelector('.loading-indicator')).toBeTruthy();
      expect(screen.getByText('AI 正在思考中...')).toBeTruthy();
    });

    it('有内容时不应该显示加载指示器', () => {
      const { container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: true
        }
      });

      expect(container.querySelector('.loading-indicator')).toBeFalsy();
    });

    it('加载指示器应该包含旋转动画', () => {
      const { container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: true
        }
      });

      const spinner = container.querySelector('.loading-spinner');
      expect(spinner).toBeTruthy();
    });
  });

  describe('流式内容显示 (需求 4.2)', () => {
    it('应该显示流式内容', () => {
      const content = '这是 AI 生成的内容';
      render(AIModal, {
        props: {
          visible: true,
          streamContent: content,
          isStreaming: true
        }
      });

      expect(screen.getByText(content, { exact: false })).toBeTruthy();
    });

    it('流式传输时应该显示打字光标', () => {
      const { container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试',
          isStreaming: true
        }
      });

      const cursor = container.querySelector('.typing-cursor');
      expect(cursor).toBeTruthy();
      expect(cursor?.textContent).toBe('|');
    });

    it('流式传输完成后不应该显示打字光标', () => {
      const { container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试',
          isStreaming: false
        }
      });

      const cursor = container.querySelector('.typing-cursor');
      expect(cursor).toBeFalsy();
    });

    it('应该正确显示多行内容', () => {
      const multilineContent = '第一行\n第二行\n第三行';
      render(AIModal, {
        props: {
          visible: true,
          streamContent: multilineContent,
          isStreaming: false
        }
      });

      expect(screen.getByText(multilineContent)).toBeTruthy();
    });

    it('应该正确显示特殊字符', () => {
      const specialContent = '特殊字符 <>&"\' 😀';
      render(AIModal, {
        props: {
          visible: true,
          streamContent: specialContent,
          isStreaming: false
        }
      });

      expect(screen.getByText(specialContent)).toBeTruthy();
    });
  });

  describe('操作按钮 (需求 4.4)', () => {
    it('流式传输时应该显示流式传输提示', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试',
          isStreaming: true
        }
      });

      expect(screen.getByText('正在生成中...')).toBeTruthy();
    });

    it('流式传输时不应该显示操作按钮', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试',
          isStreaming: true
        }
      });

      expect(screen.queryByLabelText('接受 AI 建议')).toBeFalsy();
      expect(screen.queryByLabelText('丢弃 AI 建议')).toBeFalsy();
    });

    it('流式传输完成后应该显示接受和丢弃按钮', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: false
        }
      });

      expect(screen.getByLabelText('接受 AI 建议')).toBeTruthy();
      expect(screen.getByLabelText('丢弃 AI 建议')).toBeTruthy();
    });

    it('点击接受按钮应该触发 accept 事件', async () => {
      const { emitted } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: false
        }
      });

      const acceptButton = screen.getByLabelText('接受 AI 建议');
      await fireEvent.click(acceptButton);

      expect(emitted().accept).toBeTruthy();
      expect(emitted().accept.length).toBe(1);
    });

    it('点击丢弃按钮应该触发 reject 事件', async () => {
      const { emitted } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: false
        }
      });

      const rejectButton = screen.getByLabelText('丢弃 AI 建议');
      await fireEvent.click(rejectButton);

      expect(emitted().reject).toBeTruthy();
      expect(emitted().reject.length).toBe(1);
    });

    it('无内容时接受按钮应该被禁用', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      const acceptButton = screen.getByLabelText('接受 AI 建议') as HTMLButtonElement;
      expect(acceptButton.disabled).toBe(true);
    });

    it('有内容时接受按钮应该可用', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: false
        }
      });

      const acceptButton = screen.getByLabelText('接受 AI 建议') as HTMLButtonElement;
      expect(acceptButton.disabled).toBe(false);
    });
  });

  describe('关闭功能', () => {
    it('点击关闭按钮应该触发 reject 事件', async () => {
      const { emitted } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      const closeButton = screen.getByLabelText('关闭');
      await fireEvent.click(closeButton);

      expect(emitted().reject).toBeTruthy();
    });

    it('点击背景层应该触发 reject 事件', async () => {
      const { emitted, container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      const backdrop = container.querySelector('.modal-backdrop');
      expect(backdrop).toBeTruthy();
      
      await fireEvent.click(backdrop!);

      expect(emitted().reject).toBeTruthy();
    });

    it('流式传输时点击背景层不应该关闭模态框', async () => {
      const { emitted, container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试',
          isStreaming: true
        }
      });

      const backdrop = container.querySelector('.modal-backdrop');
      await fireEvent.click(backdrop!);

      expect(emitted().reject).toBeFalsy();
    });

    it('点击模态框内容区域不应该关闭模态框', async () => {
      const { emitted, container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试',
          isStreaming: false
        }
      });

      const modalContainer = container.querySelector('.modal-container');
      await fireEvent.click(modalContainer!);

      expect(emitted().reject).toBeFalsy();
    });
  });

  describe('空状态', () => {
    it('无内容且非流式传输时应该显示空状态', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      expect(screen.getByText('暂无内容')).toBeTruthy();
    });

    it('有内容时不应该显示空状态', () => {
      render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: false
        }
      });

      expect(screen.queryByText('暂无内容')).toBeFalsy();
    });
  });

  describe('边缘情况', () => {
    it('应该处理超长内容', () => {
      const longContent = 'A'.repeat(10000);
      render(AIModal, {
        props: {
          visible: true,
          streamContent: longContent,
          isStreaming: false
        }
      });

      expect(screen.getByText(longContent)).toBeTruthy();
    });

    it('应该处理空字符串内容', () => {
      const { container } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '',
          isStreaming: false
        }
      });

      const streamContent = container.querySelector('.stream-content');
      expect(streamContent).toBeFalsy();
    });

    it('应该处理只包含空格的内容', () => {
      const whitespaceContent = '   \n\t  ';
      render(AIModal, {
        props: {
          visible: true,
          streamContent: whitespaceContent,
          isStreaming: false
        }
      });

      expect(screen.getByText(whitespaceContent)).toBeTruthy();
    });

    it('应该处理 Unicode 字符', () => {
      const unicodeContent = '中文 🎉 العربية ελληνικά';
      render(AIModal, {
        props: {
          visible: true,
          streamContent: unicodeContent,
          isStreaming: false
        }
      });

      expect(screen.getByText(unicodeContent)).toBeTruthy();
    });
  });

  describe('状态切换', () => {
    it('从流式传输切换到完成状态应该正确更新 UI', async () => {
      const { rerender } = render(AIModal, {
        props: {
          visible: true,
          streamContent: '测试内容',
          isStreaming: true
        }
      });

      // 验证流式传输状态
      expect(screen.getByText('正在生成中...')).toBeTruthy();
      expect(screen.queryByLabelText('接受 AI 建议')).toBeFalsy();

      // 切换到完成状态
      await rerender({
        visible: true,
        streamContent: '测试内容',
        isStreaming: false
      });

      // 验证完成状态
      expect(screen.queryByText('正在生成中...')).toBeFalsy();
      expect(screen.getByLabelText('接受 AI 建议')).toBeTruthy();
      expect(screen.getByLabelText('丢弃 AI 建议')).toBeTruthy();
    });

    it('从隐藏切换到显示应该正确渲染', async () => {
      const { rerender, container } = render(AIModal, {
        props: {
          visible: false,
          streamContent: '',
          isStreaming: false
        }
      });

      expect(container.querySelector('.modal-backdrop')).toBeFalsy();

      await rerender({
        visible: true,
        streamContent: '测试',
        isStreaming: false
      });

      expect(container.querySelector('.modal-backdrop')).toBeTruthy();
      expect(screen.getByText('测试')).toBeTruthy();
    });
  });
});
