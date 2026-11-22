import type { Prompt, Language } from '@/types';

export function promptDisplay(prompt: Prompt, lang: Language) {
  return {
    title: (lang === 'en' && prompt.title_en) || prompt.title,
    text: (lang === 'en' && prompt.prompt_en) || prompt.prompt,
  };
}
