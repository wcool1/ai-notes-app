/**
 * AIService 测试
 * 包含单元测试
 * 
 * 测试框架：Vitest
 * 
 * 验证需求：6.3, 10.2
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AIService } from './AIService';
import type { AIRequest, AIStreamChunk } from '../types/note';

/**
 * 创建模拟的 ReadableStream
 * 用于模拟 SSE 流式响应
 */
function createMockStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let index = 0;

  return new ReadableStream({
    async pull(controller) {
      if (index < chunks.length) {
        controller.enqueue(encoder.encode(chunks[index]));
        index++;
      } else {
        controller.close();
      }
    }
  });
}

/**
 * 创建模拟的 fetch 响应
 */
function createMockResponse(
  body: ReadableStream<Uint8Array> | null,
  status = 200,
  statusText = 'OK'
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    body,
    json: async () => ({}),
    headers: new Headers()
  } as Response;
}

// ============================================================================
// 单元测试
// ============================================================================

describe('AIService - 单元测试', () => {
  let service: AIService;
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    // 保存原始 fetch
    originalFetch = global.fetch;
    
    // 创建 AIService 实例
    service = new AIService({
      provider: 'openai',
      apiKey: 'test-api-key',
      model: 'gpt-3.5-turbo',
      maxRetries: 2,
      retryDelay: 100
    });
  });

  afterEach(() => {
    // 恢复原始 fetch
    global.fetch = originalFetch;
    
    // 取消所有进行中的请求
    service.cancelStream();
  });

  describe('配置管理', () => {
    it('应该正确初始化配置', () => {
      const config = {
        provider: 'anthropic' as const,
        apiKey: 'test-key',
        model: 'claude-3-sonnet'
      };
      
      const newService = new AIService(config);
      expect(newService).toBeDefined();
    });

    it('应该支持更新配置', () => {
      service.updateConfig({
        apiKey: 'new-api-key',
        model: 'gpt-4'
      });
      
      // 配置已更新（通过后续请求验证）
      expect(service).toBeDefined();
    });
  });

  describe('流式响应处理 - OpenAI', () => {
    it('应该正确处理 OpenAI 流式响应', async () => {
      // 模拟 OpenAI SSE 响应
      const mockChunks = [
        'data: {"choices":[{"delta":{"content":"你好"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"世界"}}]}\n\n',
        'data: [DONE]\n\n'
      ];

      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试内容'
      };

      const chunks: AIStreamChunk[] = [];
      const onChunk = (chunk: AIStreamChunk) => {
        chunks.push(chunk);
      };

      const errors: Error[] = [];
      const onError = (error: Error) => {
        errors.push(error);
      };

      await service.processTextStream(request, onChunk, onError);

      // 验证：应该收到两个内容块和一个完成信号
      expect(chunks.length).toBeGreaterThanOrEqual(2);
      expect(chunks.some(c => c.delta === '你好')).toBe(true);
      expect(chunks.some(c => c.delta === '世界')).toBe(true);
      expect(chunks[chunks.length - 1].done).toBe(true);
      expect(errors.length).toBe(0);
    });

    it('应该正确构建 OpenAI 请求', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'expand',
        content: '测试内容',
        context: '上下文信息'
      };

      await service.processTextStream(request, () => {}, () => {});

      // 验证：fetch 被调用
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-api-key'
          })
        })
      );

      // 验证：请求体包含正确的参数
      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.model).toBe('gpt-3.5-turbo');
      expect(body.stream).toBe(true);
      expect(body.messages[0].content).toContain('测试内容');
      expect(body.messages[0].content).toContain('上下文信息');
    });
  });

  describe('流式响应处理 - Anthropic', () => {
    it('应该正确处理 Anthropic 流式响应', async () => {
      service.updateConfig({ provider: 'anthropic' });

      // 模拟 Anthropic SSE 响应
      const mockChunks = [
        'data: {"type":"content_block_delta","delta":{"text":"Hello"}}\n\n',
        'data: {"type":"content_block_delta","delta":{"text":" World"}}\n\n',
        'data: [DONE]\n\n'
      ];

      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'summarize',
        content: 'Test content'
      };

      const chunks: AIStreamChunk[] = [];
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        () => {}
      );

      // 验证：应该收到内容块
      expect(chunks.some(c => c.delta === 'Hello')).toBe(true);
      expect(chunks.some(c => c.delta === ' World')).toBe(true);
      expect(chunks[chunks.length - 1].done).toBe(true);
    });

    it('应该正确构建 Anthropic 请求', async () => {
      service.updateConfig({ provider: 'anthropic', model: 'claude-3-sonnet' });

      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: 'Test'
      };

      await service.processTextStream(request, () => {}, () => {});

      // 验证：使用正确的 API 端点和头部
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.anthropic.com/v1/messages',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'x-api-key': 'test-api-key',
            'anthropic-version': '2023-06-01'
          })
        })
      );
    });
  });

  describe('流式响应处理 - Gemini', () => {
    it('应该正确处理 Gemini 流式响应', async () => {
      service.updateConfig({ provider: 'gemini', model: 'gemini-pro' });

      // 模拟 Gemini 响应
      const mockChunks = [
        'data: {"candidates":[{"content":{"parts":[{"text":"测试"}]}}]}\n\n',
        'data: {"candidates":[{"content":{"parts":[{"text":"响应"}]}}]}\n\n'
      ];

      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'expand',
        content: '内容'
      };

      const chunks: AIStreamChunk[] = [];
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        () => {}
      );

      // 验证：应该收到内容块
      expect(chunks.some(c => c.delta === '测试')).toBe(true);
      expect(chunks.some(c => c.delta === '响应')).toBe(true);
    });

    it('应该正确构建 Gemini 请求', async () => {
      service.updateConfig({ provider: 'gemini', model: 'gemini-pro' });

      const mockChunks = [];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'summarize',
        content: 'Test'
      };

      await service.processTextStream(request, () => {}, () => {});

      // 验证：使用正确的 API 端点（包含 API key）
      const callArgs = (global.fetch as any).mock.calls[0];
      expect(callArgs[0]).toContain('generativelanguage.googleapis.com');
      expect(callArgs[0]).toContain('key=test-api-key');
    });
  });

  describe('错误处理 - API Key 验证', () => {
    it('应该拒绝空的 API Key', async () => {
      const invalidService = new AIService({
        provider: 'openai',
        apiKey: '',
        model: 'gpt-3.5-turbo'
      });

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await invalidService.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('API Key');
    });

    it('应该拒绝只包含空格的 API Key', async () => {
      const invalidService = new AIService({
        provider: 'openai',
        apiKey: '   ',
        model: 'gpt-3.5-turbo'
      });

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await invalidService.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('API Key');
    });
  });

  describe('错误处理 - HTTP 错误', () => {
    it('应该处理 401 未授权错误', async () => {
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(null, 401, 'Unauthorized')
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await service.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('401');
    });

    it('应该处理 429 速率限制错误', async () => {
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(null, 429, 'Too Many Requests')
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await service.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('429');
    });

    it('应该处理 500 服务器错误并重试', async () => {
      let callCount = 0;
      global.fetch = vi.fn().mockImplementation(() => {
        callCount++;
        if (callCount <= 2) {
          // 前两次返回 500 错误
          return Promise.resolve(createMockResponse(null, 500, 'Internal Server Error'));
        } else {
          // 第三次成功
          const mockChunks = ['data: [DONE]\n\n'];
          return Promise.resolve(createMockResponse(createMockStream(mockChunks)));
        }
      });

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该重试并最终成功
      expect(callCount).toBe(3);
      expect(errors.length).toBe(0);
      expect(chunks[chunks.length - 1].done).toBe(true);
    });

    it('应该在重试次数用尽后返回错误', async () => {
      // 所有请求都返回 500 错误
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(null, 500, 'Internal Server Error')
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await service.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误（重试 2 次后失败）
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('500');
    });
  });

  describe('错误处理 - 网络错误', () => {
    it('应该处理网络连接失败', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await service.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('网络请求失败');
    });

    it('应该在网络错误时重试', async () => {
      let callCount = 0;
      global.fetch = vi.fn().mockImplementation(() => {
        callCount++;
        if (callCount <= 1) {
          return Promise.reject(new Error('Network error'));
        } else {
          const mockChunks = ['data: [DONE]\n\n'];
          return Promise.resolve(createMockResponse(createMockStream(mockChunks)));
        }
      });

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该重试并成功
      expect(callCount).toBe(2);
      expect(errors.length).toBe(0);
    });
  });

  describe('错误处理 - 流处理错误', () => {
    it('应该处理无效的 JSON 数据', async () => {
      const mockChunks = [
        'data: invalid json\n\n',
        'data: [DONE]\n\n'
      ];

      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该忽略无效数据并继续处理
      // 最后应该收到完成信号
      expect(chunks[chunks.length - 1].done).toBe(true);
      expect(errors.length).toBe(0);
    });

    it('应该处理空的响应体', async () => {
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(null)
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await service.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('无法读取响应流');
    });
  });

  describe('取消请求功能', () => {
    it('应该能够取消进行中的请求', async () => {
      // 创建一个永不结束的流
      const neverEndingStream = new ReadableStream({
        start(controller) {
          // 不关闭流，模拟长时间运行的请求
        }
      });

      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(neverEndingStream)
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];

      // 启动请求（不等待完成）
      const promise = service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 立即取消
      service.cancelStream();

      // 等待请求处理完成
      await promise;

      // 验证：不应该有错误（取消是正常操作）
      expect(errors.length).toBe(0);
    });

    it('应该在新请求开始时自动取消旧请求', async () => {
      let firstRequestCancelled = false;

      // 第一个请求
      const stream1 = new ReadableStream({
        start(controller) {
          // 永不结束
        },
        cancel() {
          firstRequestCancelled = true;
        }
      });

      global.fetch = vi.fn()
        .mockResolvedValueOnce(createMockResponse(stream1))
        .mockResolvedValueOnce(
          createMockResponse(createMockStream(['data: [DONE]\n\n']))
        );

      const request1: AIRequest = {
        operation: 'polish',
        content: '第一个请求'
      };

      // 启动第一个请求（不等待）
      const promise1 = service.processTextStream(request1, () => {}, () => {});

      // 立即启动第二个请求
      const request2: AIRequest = {
        operation: 'polish',
        content: '第二个请求'
      };

      await service.processTextStream(request2, () => {}, () => {});

      // 等待第一个请求完成
      await promise1;

      // 验证：第一个请求应该被取消
      expect(firstRequestCancelled).toBe(true);
    });

    it('多次调用 cancelStream 应该是安全的', () => {
      // 不应该抛出错误
      expect(() => {
        service.cancelStream();
        service.cancelStream();
        service.cancelStream();
      }).not.toThrow();
    });
  });

  describe('提示词构建', () => {
    it('应该为 polish 操作构建正确的提示词', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '原始文本'
      };

      await service.processTextStream(request, () => {}, () => {});

      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      const prompt = body.messages[0].content;

      expect(prompt).toContain('润色');
      expect(prompt).toContain('原始文本');
    });

    it('应该为 expand 操作构建正确的提示词', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'expand',
        content: '简短文本'
      };

      await service.processTextStream(request, () => {}, () => {});

      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      const prompt = body.messages[0].content;

      expect(prompt).toContain('扩展');
      expect(prompt).toContain('简短文本');
    });

    it('应该为 summarize 操作构建正确的提示词', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'summarize',
        content: '长文本内容'
      };

      await service.processTextStream(request, () => {}, () => {});

      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      const prompt = body.messages[0].content;

      expect(prompt).toContain('总结');
      expect(prompt).toContain('长文本内容');
    });

    it('应该在提示词中包含上下文信息', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '文本内容',
        context: '这是上下文'
      };

      await service.processTextStream(request, () => {}, () => {});

      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      const prompt = body.messages[0].content;

      expect(prompt).toContain('上下文');
      expect(prompt).toContain('这是上下文');
      expect(prompt).toContain('文本内容');
    });
  });

  describe('不支持的提供商', () => {
    it('应该拒绝不支持的 LLM 提供商', async () => {
      // @ts-expect-error - 测试无效的提供商
      const invalidService = new AIService({
        provider: 'invalid-provider',
        apiKey: 'test-key',
        model: 'test-model'
      });

      const request: AIRequest = {
        operation: 'polish',
        content: '测试'
      };

      const errors: Error[] = [];
      await invalidService.processTextStream(
        request,
        () => {},
        (error) => errors.push(error)
      );

      // 验证：应该收到错误
      expect(errors.length).toBe(1);
      expect(errors[0].message).toContain('不支持的 LLM 提供商');
    });
  });

  describe('边缘情况', () => {
    it('应该处理空内容', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: ''
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该正常处理
      expect(errors.length).toBe(0);
      expect(chunks[chunks.length - 1].done).toBe(true);
    });

    it('应该处理超长内容', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const longContent = 'A'.repeat(100000);
      const request: AIRequest = {
        operation: 'summarize',
        content: longContent
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该正常处理
      expect(errors.length).toBe(0);
      
      // 验证：请求体包含完整内容
      const callArgs = (global.fetch as any).mock.calls[0];
      const body = JSON.parse(callArgs[1].body);
      expect(body.messages[0].content).toContain(longContent);
    });

    it('应该处理特殊字符', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const specialContent = '特殊字符 <>&"\' \n\t\r 😀 🎉';
      const request: AIRequest = {
        operation: 'polish',
        content: specialContent
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该正常处理
      expect(errors.length).toBe(0);
    });

    it('应该处理只包含空格的内容', async () => {
      const mockChunks = ['data: [DONE]\n\n'];
      global.fetch = vi.fn().mockResolvedValue(
        createMockResponse(createMockStream(mockChunks))
      );

      const request: AIRequest = {
        operation: 'polish',
        content: '   \n\t  '
      };

      const chunks: AIStreamChunk[] = [];
      const errors: Error[] = [];
      
      await service.processTextStream(
        request,
        (chunk) => chunks.push(chunk),
        (error) => errors.push(error)
      );

      // 验证：应该正常处理
      expect(errors.length).toBe(0);
    });
  });
});
