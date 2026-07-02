// InputArea 组件 - 原文输入区
import { useState, KeyboardEvent, useRef, useEffect } from 'react';
import { LangDirection } from '../types/translate';
import { Button } from './ui/Button';
import { STORAGE_KEYS, DEFAULT_VALUES } from '../utils/constants';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface InputAreaProps {
  text: string;
  onTextChange: (text: string) => void;
  lang: LangDirection;
  onLangChange: (lang: LangDirection) => void;
  onTranslate: () => void;
  isLoading: boolean;
}

const LANG_OPTIONS: { value: LangDirection; label: string }[] = [
  { value: 'zh→en', label: '中文 → 英文' },
  { value: 'en→zh', label: '英文 → 中文' },
  { value: 'zh→ko', label: '中文 → 韩文' },
  { value: 'ko→zh', label: '韩文 → 中文' },
];

export function InputArea({
  text,
  onTextChange,
  lang,
  onLangChange,
  onTranslate,
  isLoading,
}: InputAreaProps) {
  const [savedLang, setSavedLang] = useLocalStorage<LangDirection>(
    STORAGE_KEYS.LANG,
    DEFAULT_VALUES.LANG
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭下拉
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (text.trim() && !isLoading) {
        onTranslate();
      }
    }
  };

  const handleLangChange = (newLang: LangDirection) => {
    onLangChange(newLang);
    setSavedLang(newLang);
    setDropdownOpen(false);
  };

  const currentLabel = LANG_OPTIONS.find(o => o.value === lang)?.label || '中文 → 英文';

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">原文</h2>
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md bg-gray-100 text-foreground hover:bg-gray-200 transition-colors"
          >
            <span>翻译方向</span>
            <span className="text-accent font-medium">{currentLabel}</span>
            <svg className={`w-3.5 h-3.5 text-muted transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-border rounded-lg shadow-lg z-50 py-1">
              {LANG_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleLangChange(option.value)}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                    lang === option.value
                      ? 'bg-accent/10 text-accent font-medium'
                      : 'text-foreground hover:bg-gray-50'
                  }`}
                >
                  {option.label}
                  {lang === option.value && (
                    <span className="float-right text-accent">✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="输入要翻译的文本... (Ctrl + Enter 快速翻译)"
        disabled={isLoading}
        className="flex-1 w-full p-4 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed min-h-[200px]"
      />

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm text-muted">
          {text.length} 字符
        </span>
        <Button
          onClick={onTranslate}
          isLoading={isLoading}
          disabled={!text.trim() || isLoading}
          size="lg"
        >
          翻译
        </Button>
      </div>
    </div>
  );
}