// FloatPanel 组件 - 语音实时字幕悬浮窗
import { useState, useRef, useEffect } from 'react';
import { SpeechState } from '../types/speech';
import { LangDirection, Engine } from '../types/translate';
import { MicIcon, StopIcon, CloseIcon } from './icons/index';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';

interface FloatPanelProps {
  speechState: SpeechState;
  currentLang: LangDirection;
  currentEngine: Engine;
  onStart: () => void;
  onStop: () => void;
  onClear: () => void;
  onLangChange: (lang: LangDirection) => void;
}

const LANG_LABELS: Record<LangDirection, { speak: string; output: string }> = {
  'zh→en': { speak: '中文', output: '英文' },
  'en→zh': { speak: '英文', output: '中文' },
  'zh→ko': { speak: '中文', output: '韩文' },
  'ko→zh': { speak: '韩文', output: '中文' },
};

const LANG_OPTIONS: { value: LangDirection; label: string }[] = [
  { value: 'zh→en', label: '中文 → 英文' },
  { value: 'en→zh', label: '英文 → 中文' },
  { value: 'zh→ko', label: '中文 → 韩文' },
  { value: 'ko→zh', label: '韩文 → 中文' },
];

export function FloatPanelComponent({
  speechState,
  currentLang,
  currentEngine,
  onStart,
  onStop,
  onClear,
  onLangChange,
}: FloatPanelProps) {
  const safeLang: LangDirection = (currentLang && LANG_LABELS[currentLang]) ? currentLang : 'zh→en';
  const safeEngine = currentEngine || 'baidu';
  const { speak } = useSpeechSynthesis();
  const [speaking, setSpeaking] = useState(false);
  const [position, setPosition] = useState({ x: 20, y: 80 });
  const [isDragging, setIsDragging] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const dragRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const langDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    offsetRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const newX = e.clientX - offsetRef.current.x;
      const newY = e.clientY - offsetRef.current.y;

      // 限制在窗口范围内
      const maxX = window.innerWidth - 360;
      const maxY = window.innerHeight - (isMinimized ? 50 : 400);

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isMinimized]);

  if (!speechState.isSupported) {
    return null;
  }

  return (
    <div
      ref={dragRef}
      className={`fixed bg-white rounded-xl shadow-float border border-border z-50 transition-all duration-300 ${
        isMinimized ? 'w-64 h-12' : 'w-80 max-h-[400px]'
      }`}
      style={{
        right: `${position.x}px`,
        bottom: `${position.y}px`,
      }}
    >
      {/* 标题栏 */}
      <div
        className="flex items-center justify-between px-4 py-2 border-b border-border cursor-move bg-gray-50 rounded-t-xl"
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              speechState.isListening ? 'bg-success animate-pulse' : 'bg-gray-400'
            }`}
          />
          <span className="text-sm font-medium text-foreground">语音实时字幕</span>
          <span className="text-xs px-1.5 py-0.5 bg-accent/10 text-accent rounded">
            {LANG_LABELS[safeLang].speak}→{LANG_LABELS[safeLang].output}
          </span>
        </div>
        <button
          onClick={() => setIsMinimized(!isMinimized)}
          className="text-muted hover:text-foreground transition-colors"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      {!isMinimized && (
        <>
          {/* 翻译方向下拉 */}
          <div className="px-4 pt-3">
            <div className="text-xs text-muted mb-1.5">翻译方向</div>
            <div className="relative" ref={langDropdownRef}>
              <button
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                disabled={speechState.isListening}
                className="w-full flex items-center justify-between px-3 py-1.5 text-sm rounded-lg border border-border bg-white hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <span>
                  <span className="font-medium">{LANG_LABELS[safeLang].speak} → {LANG_LABELS[safeLang].output}</span>
                  <span className="text-muted ml-1.5">({safeEngine === 'baidu' ? '百度' : 'DeepSeek'})</span>
                </span>
                <svg className={`w-3 h-3 text-muted transition-transform ${langDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {langDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-border rounded-lg shadow-lg z-50 py-1">
                  {LANG_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => { onLangChange(option.value); setLangDropdownOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                        safeLang === option.value ? 'bg-accent/10 text-accent font-medium' : 'text-foreground hover:bg-gray-50'
                      }`}
                    >
                      {option.label}
                      {safeLang === option.value && <span className="float-right">✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 内容区域 */}
          <div className="p-4 max-h-[300px] overflow-y-auto">
            {/* 原文区 */}
            <div className="mb-3">
              <div className="text-xs text-muted mb-1">原文（{LANG_LABELS[safeLang].speak}）</div>
              <div className="min-h-[60px] p-2 bg-gray-50 rounded">
                {speechState.finalText && (
                  <p className="text-sm text-foreground">{speechState.finalText}</p>
                )}
                {speechState.interimText && (
                  <p className="text-sm text-muted">{speechState.interimText}</p>
                )}
                {!speechState.finalText && !speechState.interimText && (
                  <p className="text-sm text-muted">点击「开始收音」说{LANG_LABELS[safeLang].speak}</p>
                )}
              </div>
            </div>

            {/* 译文区 */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="text-xs text-muted">译文（{LANG_LABELS[safeLang].output}）</div>
                {speechState.translatedText && (
                  <button
                    onClick={() => {
                      setSpeaking(true);
                      speak(speechState.translatedText, safeLang);
                      setTimeout(() => setSpeaking(false), Math.max(1500, speechState.translatedText.length * 150));
                    }}
                    className={`text-xs flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors ${
                      speaking ? 'text-accent bg-accent/10' : 'text-muted hover:text-accent'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M17.95 6.05a8 8 0 010 11.9M6.5 8.5H3a1 1 0 00-1 1v5a1 1 0 001 1h3.5l4.5 4V4.5L6.5 8.5z" />
                    </svg>
                    {speaking ? '朗读中' : '朗读'}
                  </button>
                )}
              </div>
              <div className="min-h-[60px] p-2 bg-blue-50 rounded">
                {speechState.translatedText ? (
                  <p className="text-sm text-foreground">{speechState.translatedText}</p>
                ) : (
                  <p className="text-sm text-muted">等待翻译...</p>
                )}
              </div>
            </div>

            {/* 错误提示 */}
            {speechState.permissionState === 'denied' && (
              <div className="mt-3 p-2 bg-red-50 text-danger text-sm rounded">
                请在浏览器设置中开启麦克风权限
              </div>
            )}
          </div>

          {/* 控制按钮 */}
          <div className="px-4 pb-4">
            {!speechState.isListening ? (
              <button
                onClick={onStart}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-accent text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <MicIcon className="w-4 h-4" />
                开始收音
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={onStop}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-danger text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  <StopIcon className="w-4 h-4" />
                  停止收音
                </button>
                <button
                  onClick={onClear}
                  className="px-4 py-2 bg-gray-100 text-muted rounded-lg hover:bg-gray-200 transition-colors"
                >
                  清空
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// 导出为默认和具名导出
export const FloatPanel = FloatPanelComponent;