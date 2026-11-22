'use client';

import { promptDisplay } from '@/lib/prompt-display';
import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import { BookOpen, ChevronDown, Search, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { getApiClient } from '@/lib/api-client';
import { getImageUrl } from '@/lib/config';
import type { Language, Prompt } from '@/types';

type PickerProps = { lang: Language; onUse: (text: string, template: number) => void; replacing: boolean };
const secondary = 'rounded-lg px-3 py-2 text-sm font-medium hover:bg-gray-100 disabled:opacity-40 dark:hover:bg-gray-800';

function PromptResults({ query, lang, onUse, replacing }: PickerProps & { query: string }) {
  const [page, setPage] = useState(1);
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ data: Prompt[]; hasMore: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const zh = lang === 'zh';

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false); setResult(null); setExpanded(null);
    if (list.current) list.current.scrollTop = 0;
    async function load() {
      try {
        const response = await getApiClient().get<Prompt[]>('/api/prompts', {
          params: { prompt_type: 'image', excludeNsfw: true, search: query || undefined, page, limit: 12 },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          if (response.success && response.data) setResult({ data: response.data, hasMore: !!response.pagination?.hasMore });
          else setFailed(true);
        }
      } catch { if (!controller.signal.aborted) setFailed(true); }
    }
    void load();
    return () => controller.abort();
  }, [query, page, attempt]);

  return <>
    <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
      {failed ? <div role="alert" className="py-8 text-center text-sm">{zh ? '提示词加载失败。' : 'Could not load prompts.'} <button className={secondary} onClick={() => retry(n => n + 1)}>{zh ? '重试' : 'Retry'}</button></div>
        : !result ? <p role="status" className="p-8 text-center text-sm text-gray-500">{zh ? '正在查找提示词…' : 'Loading prompts…'}</p>
        : !result.data.length ? <p role="status" className="p-8 text-center text-sm text-gray-500">{zh ? '没有找到提示词，换个关键词试试。' : 'No prompts found. Try another keyword.'}</p>
        : <ul className="space-y-2">{result.data.map(item => {
          const open = expanded === item.id;
          const { title, text } = promptDisplay(item, lang);
          return <li key={item.id} className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
            <button aria-expanded={open} aria-label={title} onClick={() => setExpanded(open ? null : item.id)} className="flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
              {item.preview && <Image unoptimized width={48} height={48} alt="" loading="lazy" src={getImageUrl(item.preview_variants?.[0]?.path || item.preview)} className="h-12 w-12 shrink-0 rounded-lg bg-gray-100 object-cover"/>}
              <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{title}</span>{!open && <span className="mt-1 block truncate text-xs text-gray-500 dark:text-gray-400">{text}</span>}</span>
              <ChevronDown aria-hidden="true" size={16} className={open ? 'rotate-180' : ''}/>
            </button>
            {open && <div className="border-t border-gray-100 p-3 dark:border-gray-800"><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{text}</p>
              <button className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700" onClick={() => onUse(text, item.id)}>{replacing ? (zh ? '替换当前提示词' : 'Replace current prompt') : (zh ? '使用提示词' : 'Use prompt')}</button>
            </div>}
          </li>;
        })}</ul>}
    </div>
    {(page > 1 || result?.hasMore) && <div className="flex items-center justify-between border-t border-gray-200 px-4 py-2 dark:border-gray-700">
      <button className={secondary} disabled={page === 1} onClick={() => setPage(p => p - 1)}>{zh ? '上一页' : 'Previous'}</button>
      <span className="text-xs text-gray-500">{zh ? `第 ${page} 页` : `Page ${page}`}</span>
      <button className={secondary} disabled={!result?.hasMore} onClick={() => setPage(p => p + 1)}>{zh ? '下一页' : 'Next'}</button>
    </div>}
  </>;
}

export default function StudioPromptPicker({ onClose, ...props }: PickerProps & { onClose: () => void }) {
  const [search, setSearch] = useState('');
  const query = useDebounce(search.trim(), 300);
  const dialog = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const title = useId();
  const zh = props.lang === 'zh';
  useDialogFocus(dialog, onClose);
  useEffect(() => { input.current?.focus(); }, []);
  return <div className="absolute inset-0 z-10 grid place-items-center bg-black/40 p-3 sm:p-6" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={title} className="flex h-[min(80dvh,42rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-gray-900">
      <header className="p-4 sm:p-6 sm:pb-4"><div className="flex items-center justify-between"><h3 id={title} className="flex items-center gap-2 font-semibold"><BookOpen size={18} className="text-blue-500"/>{zh ? '提示词库' : 'Prompt library'}</h3>
        <button aria-label={zh ? '关闭提示词库' : 'Close prompt library'} className={secondary} onClick={onClose}><X size={18}/></button></div>
        <label className="mt-3 flex items-center gap-2 rounded-xl border border-gray-200 px-3 focus-within:ring-2 focus-within:ring-blue-400 dark:border-gray-700"><Search size={16} className="text-gray-500"/>
          <input ref={input} type="search" maxLength={200} aria-label={zh ? '搜索提示词' : 'Search prompts'} placeholder={zh ? '搜索标题、提示词或作者' : 'Search by title, prompt or author'} value={search} onChange={e => setSearch(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2.5 text-base outline-none sm:text-sm"/></label>
      </header>
      {query === search.trim() ? <PromptResults key={query} query={query} {...props}/> : <p role="status" className="p-8 text-center text-sm text-gray-500">{zh ? '正在搜索…' : 'Searching…'}</p>}
    </section>
  </div>;
}
