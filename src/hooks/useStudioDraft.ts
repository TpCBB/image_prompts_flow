import { useEffect, useState } from 'react';
import type { Language } from '@/types';

export const styles = [
  { zh: '原提示词', en: 'Original' },
  { zh: '写实摄影', en: 'Photography' },
  { zh: '胶片质感', en: 'Film grain' },
  { zh: '水彩插画', en: 'Watercolor illustration' },
];
export function finalPrompt(prompt: string, style: number, lang: Language) {
  return style && prompt.trim()
    ? `${prompt.trim()}\n\n${lang === 'zh' ? '画面风格：' : 'Visual style: '}${styles[style][lang]}`
    : prompt.trim();
}
// An independent slot per entry point prevents a newly opened template replacing an older draft.
export function useStudioDraft(initial: string, sourceId: number | undefined, lang: Language) {
  const key = `studio.draft.v1:${lang}:${sourceId ?? 'blank'}`;
  const fresh = { prompt: initial, style: 0, template: sourceId ?? 0, hadRefs: false };
  const [draft, setDraft] = useState(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (
        typeof value?.prompt === 'string' &&
        Number.isInteger(value.style) &&
        styles[value.style] &&
        Number.isInteger(value.template)
      )
        return {
          prompt: value.prompt as string,
          style: Number(value.style),
          template: Number(value.template),
          hadRefs: value.hadRefs === true,
        };
    } catch {
      /* No draft or storage disabled. */
    }
    return fresh;
  });
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    try {
      if (
        draft.prompt === initial &&
        draft.style === 0 &&
        draft.template === (sourceId ?? 0) &&
        !draft.hadRefs
      )
        sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(draft));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [draft, initial, key, sourceId]);
  return {
    draft,
    patch: (patch: Partial<typeof draft>) => setDraft((prev) => ({ ...prev, ...patch })),
    discard: () => setDraft(fresh),
    storageError,
  };
}
