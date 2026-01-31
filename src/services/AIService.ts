/**
 * AI 服务实现
 * 负责与 LLM API 交互，支持流式响应
 */

import type { IAIService } from './interfaces';
import type { AIRequest, AIStreamChunk } from '../types/note';
import type { LLMProvider } from '../types/config';

/**
 * AI 服务配置
 */
export interface AIServiceConfig {
  /** LLM 提供商 */
  provider: LLMProvider;
  /** API 密钥 */
  apiKey: string;
  /** 模型名称 */
  model: string;
  /** 最大重试次数 */
  maxRetries?: number;
  /** 重试延迟（毫秒） */
  retryDelay?: number;
}

/**
 * AI 服务实现类
 * 支持多个 LLM 提供商（OpenAI、Anthropic、Gemini）
 */
export class AIService implements IAIService {
  private config: AIServiceConfig;
  private abortController: AbortController | null = null;
  private readonly defaultMaxRetries = 3;
  private readonly defaultRetryDelay = 1000;

  constructor(config: AIServiceConfig) {
    this.config = {
      maxRetries: this.defaultMaxRetries,
      retryDelay: this.defaultRetryDelay,
      ...config
    };
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<AIServiceConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 流式处理文本
   */
  async processTextStream(
    request: AIRequest,
    onChunk: (chunk: AIStreamChunk) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    // 取消之前的请求
    this.cancelStream();

    // 创建新的 AbortController
    this.abortController = new AbortController();

    try {
      // 验证 API Key
      if (!this.config.apiKey || this.config.apiKey.trim() === '') {
        throw new Error('API Key 未配置或无效');
      }

      // 根据提供商调用相应的 API
      switch (this.config.provider) {
        case 'openai':
          await this.processOpenAIStream(request, onChunk, this.abortController.signal);
          break;
        case 'anthropic':
          await this.processAnthropicStream(request, onChunk, this.abortController.signal);
          break;
        case 'gemini':
          await this.processGeminiStream(request, onChunk, this.abortController.signal);
          break;
        default:
          throw new Error(`不支持的 LLM 提供商: ${this.config.provider}`);
      }

      // 发送完成信号
      onChunk({ delta: '', done: true });
    } catch (error) {
      // 如果是取消操作，不报错
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('AI 请求已取消');
        return;
      }

      // 处理其他错误
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      onError(new Error(`AI 处理失败: ${errorMessage}`));
    } finally {
      this.abortController = null;
    }
  }

  /**
   * 取消当前的流式请求
   */
  cancelStream(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  /**
   * 处理 OpenAI 流式响应
   */
  private async processOpenAIStream(
    request: AIRequest,
    onChunk: (chunk: AIStreamChunk) => void,
    signal: AbortSignal
  ): Promise<void> {
    const prompt = this.buildPrompt(request);
    
    const response = await this.fetchWithRetry('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        stream: true,
        temperature: 0.7
      }),
      signal
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        `OpenAI API 请求失败: ${response.status} ${response.statusText}`
      );
    }

    await this.processSSEStream(response, onChunk, 'openai');
  }

  /**
   * 处理 Anthropic 流式响应
   */
  private async processAnthropicStream(
    request: AIRequest,
    onChunk: (chunk: AIStreamChunk) => void,
    signal: AbortSignal
  ): Promise<void> {
    const prompt = this.buildPrompt(request);
    
    const response = await this.fetchWithRetry('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        stream: true,
        max_tokens: 4096
      }),
      signal
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        `Anthropic API 请求失败: ${response.status} ${response.statusText}`
      );
    }

    await this.processSSEStream(response, onChunk, 'anthropic');
  }

  /**
   * 处理 Gemini 流式响应
   */
  private async processGeminiStream(
    request: AIRequest,
    onChunk: (chunk: AIStreamChunk) => void,
    signal: AbortSignal
  ): Promise<void> {
    const prompt = this.buildPrompt(request);
    
    const response = await this.fetchWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.config.model}:streamGenerateContent?key=${this.config.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ]
        }),
        signal
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || 
        `Gemini API 请求失败: ${response.status} ${response.statusText}`
      );
    }

    await this.processSSEStream(response, onChunk, 'gemini');
  }

  /**
   * 处理 SSE (Server-Sent Events) 流
   */
  private async processSSEStream(
    response: Response,
    onChunk: (chunk: AIStreamChunk) => void,
    provider: LLMProvider
  ): Promise<void> {
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('无法读取响应流');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          break;
        }

        // 解码数据块
        buffer += decoder.decode(value, { stream: true });
        
        // 按行分割
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // 保留最后一个不完整的行

        for (const line of lines) {
          const trimmedLine = line.trim();
          
          // 跳过空行和注释
          if (!trimmedLine || trimmedLine.startsWith(':')) {
            continue;
          }

          // 解析 SSE 数据
          if (trimmedLine.startsWith('data: ')) {
            const data = trimmedLine.slice(6);
            
            // OpenAI 和 Anthropic 使用 [DONE] 标记结束
            if (data === '[DONE]') {
              break;
            }

            try {
              const parsed = JSON.parse(data);
              const delta = this.extractDelta(parsed, provider);
              
              if (delta) {
                onChunk({ delta, done: false });
              }
            } catch (e) {
              console.warn('解析 SSE 数据失败:', e);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * 从响应中提取增量文本
   */
  private extractDelta(data: any, provider: LLMProvider): string {
    switch (provider) {
      case 'openai':
        return data.choices?.[0]?.delta?.content || '';
      
      case 'anthropic':
        if (data.type === 'content_block_delta') {
          return data.delta?.text || '';
        }
        return '';
      
      case 'gemini':
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      
      default:
        return '';
    }
  }

  /**
   * 构建提示词
   */
  private buildPrompt(request: AIRequest): string {
    const operationPrompts = {
      polish: '请润色以下文本，使其更加流畅、专业和易读，保持原意不变：\n\n',
      expand: '请扩展以下文本，添加更多细节、例子和解释，使内容更加丰富：\n\n',
      summarize: '请总结以下文本，提取核心要点，使其简洁明了：\n\n'
    };

    let prompt = operationPrompts[request.operation];
    
    if (request.context) {
      prompt += `上下文：${request.context}\n\n`;
    }
    
    prompt += request.content;

    return prompt;
  }

  /**
   * 带重试的 fetch 请求
   * 验证需求：10.3 - 网络请求失败显示重试选项
   */
  private async fetchWithRetry(
    url: string,
    options: RequestInit,
    retryCount = 0
  ): Promise<Response> {
    try {
      const response = await fetch(url, options);
      
      // 如果是 5xx 错误或网络错误，进行重试
      if (response.status >= 500 && retryCount < (this.config.maxRetries || this.defaultMaxRetries)) {
        console.warn(`请求失败 (${response.status})，${this.config.retryDelay}ms 后重试... (${retryCount + 1}/${this.config.maxRetries})`);
        await this.delay(this.config.retryDelay || this.defaultRetryDelay);
        return this.fetchWithRetry(url, options, retryCount + 1);
      }
      
      return response;
    } catch (error) {
      // 网络错误，进行重试
      if (retryCount < (this.config.maxRetries || this.defaultMaxRetries)) {
        console.warn(`网络错误，${this.config.retryDelay}ms 后重试... (${retryCount + 1}/${this.config.maxRetries})`, error);
        await this.delay(this.config.retryDelay || this.defaultRetryDelay);
        return this.fetchWithRetry(url, options, retryCount + 1);
      }
      
      // 重试次数用尽，抛出错误
      throw new Error(`网络请求失败，已重试 ${retryCount} 次: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
