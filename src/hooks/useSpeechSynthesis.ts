// 语音合成 Hook - TTS 朗读功能
import { useCallback, useRef } from 'react';
import { LangDirection } from '../types/translate';

/**
 * 语言方向 → 朗读语音映射
 * 始终用目标语言朗读（中→韩 用韩语读，韩→中 用中文读）
 */
const TTS_LANG_MAP: Record<LangDirection, string> = {
  'zh→en': 'en-US',
  'en→zh': 'zh-CN',
  'zh→ko': 'ko-KR',
  'ko→zh': 'zh-CN',
};

export function useSpeechSynthesis() {
  const isSpeakingRef = useRef(false);

  const speak = useCallback((text: string, lang: LangDirection) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    // 停止当前正在播放的语音
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = TTS_LANG_MAP[lang] || 'zh-CN';
    utterance.rate = 0.95;   // 略慢一点，更清晰
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // 尝试选择合适的语音
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const preferredVoice = voices.find(
        (v) => v.lang.startsWith(utterance.lang)
      );
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
    }

    isSpeakingRef.current = true;
    utterance.onend = () => { isSpeakingRef.current = false; };
    utterance.onerror = () => { isSpeakingRef.current = false; };

    window.speechSynthesis.speak(utterance);
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      isSpeakingRef.current = false;
    }
  }, []);

  return { speak, stop, isSpeaking: () => isSpeakingRef.current };
}
