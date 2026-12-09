'use client';
import { useEffect, useRef, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import type { Language, Prompt } from '@/types';

type Entry = Pick<Prompt, 'id' | 'title' | 'title_en'>;
const key = 'gallery.favorites.v1';
function read(): Entry[] {
  try {
    const values: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(values)
      ? values.filter(
          (v) =>
            Number.isSafeInteger(v?.id) &&
            typeof v.title === 'string' &&
            (v.title_en == null || typeof v.title_en === 'string'),
        )
      : [];
  } catch {
    return [];
  }
}
export function useFavorites() {
  const [items, setItems] = useState<Entry[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const sync = () => setItems(read());
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function toggle({ id, title, title_en }: Entry) {
    const next = items.some((x) => x.id === id)
      ? items.filter((x) => x.id !== id)
      : [{ id, title, title_en }, ...items];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
    setItems(next);
  }
  return { items, toggle, error };
}
export type FavoriteProps = { favorite?: boolean; onFavorite?: () => void };
export function FavoriteButton({ favorite, onFavorite, lang }: FavoriteProps & { lang: Language }) {
  if (!onFavorite) return null;
  const label = lang === 'zh' ? (favorite ? '取消收藏' : '收藏') : favorite ? 'Remove bookmark' : 'Bookmark';
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap border transition-colors ${
        favorite
          ? 'bg-[#7B241E]/40 text-[#F4F3EF] border-[#9E291E]/60'
          : 'bg-[#112024]/60 text-[#9EA6A3] border-[#D8D7D2]/12 hover:text-[#D8D7D2] hover:bg-[#1E5054]/60'
      }`}
      aria-pressed={!!favorite}
      onClick={(e) => {
        e.stopPropagation();
        onFavorite();
      }}
    >
      <Bookmark size={14} fill={favorite ? 'currentColor' : 'none'} />
      {label}
    </button>
  );
}
export function FavoritesDialog({
  items,
  lang,
  open,
  remove,
  close,
}: {
  items: Entry[];
  lang: Language;
  open: (id: number) => void;
  remove: (p: Entry) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useDialogFocus(ref, close);
  const zh = lang === 'zh';
  const title = zh ? '我的收藏' : 'My bookmarks';
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#112024]/80 backdrop-blur-md p-4">
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-[#D8D7D2]/15 bg-[#164346] p-5 text-[#D8D7D2] shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-[#D8D7D2]/12 pb-3">
          <h2 className="font-serif text-lg font-semibold text-[#F4F3EF]">
            {title} ({items.length})
          </h2>
          <button
            onClick={close}
            className="rounded-lg bg-[#112024] border border-[#D8D7D2]/15 px-3 py-1.5 text-xs font-medium text-[#D8D7D2] hover:bg-[#1E5054] hover:text-[#F4F3EF]"
          >
            {zh ? '返回图库' : 'Back to gallery'}
          </button>
        </header>
        <p className="my-2.5 text-xs font-mono text-[#9EA6A3]">
          {zh ? '仅保存在当前浏览器。' : 'Saved only in this browser.'}
        </p>
        <ul className="max-h-[65dvh] overflow-y-auto divide-y divide-[#D8D7D2]/10">
          {items.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <button
                className="text-left text-sm font-medium text-[#F4F3EF] hover:text-white truncate"
                onClick={() => open(p.id)}
              >
                {(!zh && p.title_en) || p.title}
              </button>
              <FavoriteButton lang={lang} favorite onFavorite={() => remove(p)} />
            </li>
          ))}
        </ul>
        {!items.length && (
          <p className="py-6 text-center text-sm text-[#9EA6A3]">
            {zh ? '还没有收藏，在卡片上点「收藏」即可。' : 'Bookmark a gallery card to keep it here.'}
          </p>
        )}
      </section>
    </div>
  );
}
