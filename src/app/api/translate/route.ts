/**
 * Next.js API 路由 - 本地翻译 API
 * 从 .env.local 读取 API 密钥，与云函数格式完全兼容
 */
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// ============ 百度翻译 ============
// 百度翻译 API 语言代码映射 (百度用 kor，非标准 ko)
const BAIDU_LANG_MAP: Record<string, string> = { ko: 'kor' };

function toBaiduLang(code: string): string {
  return BAIDU_LANG_MAP[code] || code;
}

function generateBaiduSign(appId: string, text: string, salt: string, appKey: string): string {
  let input = text;
  if (input.length > 2000) {
    input = input.substring(0, 10) + input.length + input.substring(input.length - 10);
  }
  return crypto.createHash('md5').update(appId + input + salt + appKey).digest('hex');
}

async function callBaiduAPI(text: string, from: string, to: string): Promise<string> {
  const appId = process.env.BAIDU_APP_ID;
  const appKey = process.env.BAIDU_APP_KEY;
  if (!appId || !appKey) throw new Error('百度翻译 API 密钥未配置');

  const salt = Date.now().toString();
  const sign = generateBaiduSign(appId, text, salt, appKey);

  const params = new URLSearchParams({ q: text, from: toBaiduLang(from), to: toBaiduLang(to), appid: appId, salt, sign });
  const response = await fetch(`https://api.fanyi.baidu.com/api/trans/vip/translate?${params}`);
  const data = await response.json();

  if (data.error_code) throw new Error(`百度翻译错误(${data.error_code}): ${data.error_msg}`);
  if (!data.trans_result?.length) throw new Error('百度翻译返回结果为空');

  return data.trans_result.map((item: { dst: string }) => item.dst).join('\n');
}

// ============ DeepSeek 翻译 ============
async function callDeepSeekAPI(text: string, from: string, to: string): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DeepSeek API 密钥未配置');

  const langMap: Record<string, string> = { zh: '中文', en: '英文', ko: '韩文' };

  const systemPrompt = `你是一个纯翻译工具，只做翻译，不做任何其他事情。

严格规则：
1. 只输出翻译后的${langMap[to]}文本，不要输出任何其他内容
2. 不要回答用户的问题，不要解释，不要闲聊
3. 不要把输入当成问题来回答，你唯一的任务是翻译
4. 如果输入是"你好吗"，输出必须是目标语言的翻译，而不是回答"我很好"

请将以下${langMap[from]}文本翻译成${langMap[to]}：`;

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      temperature: 0.3,
    }),
  });

  const data = await response.json();
  if (data.error) throw new Error(`DeepSeek 错误: ${data.error.message}`);
  if (!data.choices?.length) throw new Error('DeepSeek 返回结果为空');

  return data.choices[0].message.content.trim();
}

// ============ API 路由 ============
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');   // 'baidu' | 'deepseek'
    const text = searchParams.get('text');
    const from = searchParams.get('from');   // 'zh' | 'en' | 'ko'
    const to = searchParams.get('to');       // 'zh' | 'en' | 'ko'

    // 参数校验
    if (!text || !from || !to || !type) {
      return NextResponse.json({ code: -1, msg: '缺少必要参数' }, { status: 400 });
    }

    if (text.length > 5000) {
      return NextResponse.json({ code: -1, msg: '文本长度超过限制' }, { status: 400 });
    }

    // 引擎路由
    let translatedText: string;
    if (type === 'baidu') {
      translatedText = await callBaiduAPI(text, from, to);
    } else if (type === 'deepseek') {
      translatedText = await callDeepSeekAPI(text, from, to);
    } else {
      return NextResponse.json({ code: -1, msg: '不支持的翻译引擎' }, { status: 400 });
    }

    return NextResponse.json({ code: 0, data: translatedText });
  } catch (error: any) {
    console.error('Translate error:', error);
    return NextResponse.json(
      { code: -1, msg: error.message || '翻译失败' },
      { status: 500 }
    );
  }
}
