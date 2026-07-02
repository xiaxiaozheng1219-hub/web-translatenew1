// 翻译核心逻辑 Hook
import { useState, useCallback, useRef } from 'react';
import { useMemory } from './useMemory';
import { useCorpus } from './useCorpus';
import { TranslateApiService } from '../services/translateApi';
import { SimilarityService } from '../services/similarityService';
import { TranslateResult, LangDirection, Engine, SimilarRecommendation } from '../types/translate';
import { MAX_RECOMMENDATIONS, SIMILARITY_THRESHOLD } from '../utils/constants';

export function useTranslate() {
  const { memoryList, saveToMemory, findExactMatch } = useMemory();
  const { applyCorpus } = useCorpus();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastTranslateRef = useRef<string>('');

  const translate = useCallback(
    async (
      text: string,
      lang: LangDirection,
      engine: Engine
    ): Promise<TranslateResult> => {
      setIsLoading(true);
      setError(null);
      lastTranslateRef.current = text;

      try {
        // Step 1: 私有词汇替换（极快）
        const processedText = applyCorpus(text, lang);

        // Step 2: 记忆库精准匹配（极快）
        const exactMatch = findExactMatch(processedText, lang);
        if (exactMatch) {
          setIsLoading(false);
          return {
            translatedText: exactMatch.targetText,
            fromMemory: true,
            fromCache: false,
            engine: 'memory',
            recommendations: [],
          };
        }

        // Step 3: API 翻译（主要耗时）- 直接发起，不等相似度
        const [from, to] = lang.split('→') as ['zh' | 'en' | 'ko', 'zh' | 'en' | 'ko'];
        const apiPromise = TranslateApiService.translate({
          text: processedText,
          from,
          to,
          engine,
        });

        // Step 4: 相似推荐 - 异步并行，不阻塞翻译
        const recommendationsPromise = new Promise<SimilarRecommendation[]>((resolve) => {
          setTimeout(() => {
            resolve(
              SimilarityService.findSimilar(
                processedText, lang, memoryList,
                MAX_RECOMMENDATIONS, SIMILARITY_THRESHOLD
              )
            );
          }, 0);
        });

        const [response, recommendations] = await Promise.all([
          apiPromise,
          recommendationsPromise,
        ]);

        // 如果用户已经输入了新文本，丢弃过期结果
        if (lastTranslateRef.current !== text) {
          setIsLoading(false);
          return {
            translatedText: response.translatedText,
            fromMemory: false,
            fromCache: false,
            engine,
            recommendations: [],
          };
        }

        // Step 5: 自动存入记忆库（非阻塞）
        saveToMemory(text, response.translatedText, lang);

        setIsLoading(false);
        return {
          translatedText: response.translatedText,
          fromMemory: false,
          fromCache: false,
          engine,
          recommendations,
        };
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : '翻译失败';
        setError(errorMessage);
        setIsLoading(false);
        throw err;
      }
    },
    [memoryList, saveToMemory, findExactMatch, applyCorpus]
  );

  return {
    translate,
    isLoading,
    error,
    memoryList,
  };
}