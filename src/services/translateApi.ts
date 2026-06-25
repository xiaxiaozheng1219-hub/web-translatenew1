import { TranslateRequest, TranslateResponse } from '../types/translate';

/**
 * 腾讯云 SCF 云函数 HTTP 网关地址
 * 
 * 📌 部署云函数后，将下面的 URL 替换为你自己的云函数地址：
 *    在腾讯云 SCF 控制台 → 触发管理 → API网关触发器 → 复制 HTTPS 链接
 * 
 * 格式示例：https://service-xxx.ap-shanghai-tencentscf.com/release/translate
 */
const CLOUD_FUNCTION_URL = 'https://你的云函数地址.ap-shanghai-tencentscf.com/release/translate';

export class TranslateApiService {
  static async translate(request: TranslateRequest): Promise<TranslateResponse> {
    try {
      const params = new URLSearchParams({
        type: request.engine,
        text: request.text,
        from: request.from,
        to: request.to,
      });

      const response = await fetch(`${CLOUD_FUNCTION_URL}?${params.toString()}`, {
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
  from: 'zh' | 'en' = 'zh',
  to: 'zh' | 'en' = 'en'
): Promise<string> {
  const params = new URLSearchParams({ type, text, from, to });
  const res = await fetch(`${CLOUD_FUNCTION_URL}?${params.toString()}`);
  const json = await res.json();

  if (json.code !== 0) {
    throw new Error(json.msg || '翻译失败');
  }

  return json.data || '';
}