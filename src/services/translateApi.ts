import { TranslateRequest, TranslateResponse } from '../types/translate';

/**
 * API 地址：统一使用 Next.js API Route
 * - 本地开发：Next.js dev server 处理
 * - Vercel 部署：自动转为 Serverless Function
 */
const API_BASE_URL = '/api/translate';

export class TranslateApiService {
  static async translate(request: TranslateRequest): Promise<TranslateResponse> {
    try {
      const params = new URLSearchParams({
        type: request.engine,
        text: request.text,
        from: request.from,
        to: request.to,
      });

      const response = await fetch(`${API_BASE_URL}?${params.toString()}`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });

      const data = await response.json();

      if (data.code !== 0) {
        throw new Error(data.msg || '翻译失败');
      }

      return {
        translatedText: data.data || '',
        engine: request.engine,
        fromMemory: false,
      };
    } catch (error) {
      console.error('Translate API error:', error);
      throw error;
    }
  }
}

// 简化版本
export async function translateText(
  type: 'baidu' | 'deepseek',
  text: string,
  from: 'zh' | 'en' | 'ko' = 'zh',
  to: 'zh' | 'en' | 'ko' = 'en'
): Promise<string> {
  const params = new URLSearchParams({ type, text, from, to });
  const res = await fetch(`${API_BASE_URL}?${params.toString()}`);
  const json = await res.json();

  if (json.code !== 0) {
    throw new Error(json.msg || '翻译失败');
  }

  return json.data || '';
}