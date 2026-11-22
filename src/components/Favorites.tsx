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
      className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-sm"
      aria-pressed={!!favorite}
      onClick={(e) => {
        e.stopPropagation();
        onFavorite();
      }}
    >
      <Bookmark size={16} fill={favorite ? 'currentColor' : 'none'} />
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
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-4">
      <section
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-lg rounded-xl bg-white p-4 dark:bg-gray-900"
      >
        <header className="flex justify-between">
          <h2>
            {title} ({items.length})
          </h2>
          <button onClick={close}>{zh ? '返回图库' : 'Back to gallery'}</button>
        </header>
        <p className="my-2 text-xs text-gray-500">
          {zh ? '仅保存在当前浏览器。' : 'Saved only in this browser.'}
        </p>
        <ul className="max-h-[65dvh] overflow-y-auto">
          {items.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 border-t py-2">
              <button className="text-left" onClick={() => open(p.id)}>
                {(!zh && p.title_en) || p.title}
              </button>
              <FavoriteButton lang={lang} favorite onFavorite={() => remove(p)} />
            </li>
          ))}
        </ul>
        {!items.length && (
          <p>{zh ? '还没有收藏，在卡片上点「收藏」即可。' : 'Bookmark a gallery card to keep it here.'}</p>
        )}
      </section>
    </div>
  );
}
