'use client';

import { useId, useState } from 'react';
import { Tag, Language } from '@/types';
import { translations } from '@/lib/i18n';
import { isVisibleTag } from '@/lib/content-visibility';

interface TagFilterProps {
  tags: Tag[];
  selectedTag: string | null;
  onTagSelect: (tagSlug: string | null) => void;
  lang: Language;
}

export default function TagFilter({
  tags,
  selectedTag,
  onTagSelect,
  lang,
}: TagFilterProps) {
  const t = translations[lang];
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const tagsId = useId();
  const visibleTags = tags.filter(isVisibleTag);
  const needle = query.trim().toLocaleLowerCase();
  const displayedTags = expanded
    ? visibleTags.filter((tag) => `${tag.name_zh} ${tag.name_en} ${tag.slug}`.toLocaleLowerCase().includes(needle))
    : visibleTags.filter((tag, index) => index < 15 || tag.slug === selectedTag);

  return (
    <section aria-label={t.allTags} className="py-3">
      {visibleTags.length > 0 && (
        <p className="mb-2 text-[11px] font-mono text-[#9EA6A3]">
          {lang === 'zh'
            ? '标签数字为当前类型全库数量，不随其他筛选变化。'
            : 'Tag counts cover this entire prompt type, before other filters.'}
        </p>
      )}
      {expanded && (
        <input
          type="search"
          aria-label={t.searchTags}
          placeholder={t.searchTags}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mb-3 w-full sm:max-w-xs rounded-xl border border-[#D8D7D2]/20 bg-[#112024] px-3 py-2 text-sm text-[#F4F3EF] placeholder:text-[#9EA6A3] focus:outline-none focus:border-[#D8D7D2]/45"
        />
      )}
      <div id={tagsId} className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onTagSelect(null)}
          aria-pressed={selectedTag === null}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-all duration-200 active:scale-[0.97] ${
            selectedTag === null
              ? 'bg-[#164346] text-[#F4F3EF] border-[#D8D7D2]/45'
              : 'bg-[#112024]/65 text-[#9EA6A3] border-[#D8D7D2]/12 hover:bg-[#1E5054]/70 hover:text-[#D8D7D2]'
          }`}
        >
          {t.allTags}
        </button>
        {displayedTags.map((tag, index) => (
          <button
            type="button"
            key={tag.id}
            onClick={() => onTagSelect(tag.slug)}
            aria-pressed={selectedTag === tag.slug}
            className={`${!expanded && index >= 5 && tag.slug !== selectedTag ? 'hidden sm:inline-flex' : 'inline-flex'} items-center px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-all duration-200 active:scale-[0.97] ${
              selectedTag === tag.slug
                ? 'bg-[#164346] text-[#F4F3EF] border-[#D8D7D2]/45'
                : 'bg-[#112024]/65 text-[#9EA6A3] border-[#D8D7D2]/12 hover:bg-[#1E5054]/70 hover:text-[#D8D7D2]'
            }`}
          >
            {lang === 'zh' ? tag.name_zh : tag.name_en}
            <span className="ml-1.5 text-[11px] font-mono opacity-65">({tag.count})</span>
          </button>
        ))}
      </div>
      {expanded && displayedTags.length === 0 && (
        <p className="py-2 text-sm text-[#9EA6A3]">{t.noTags}</p>
      )}
      {visibleTags.length > 5 && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={tagsId}
          onClick={() => { setExpanded(!expanded); setQuery(''); }}
          className={`${visibleTags.length <= 15 ? 'sm:hidden' : ''} mt-3 px-2 py-1 text-xs font-medium text-[#D8D7D2] hover:text-[#F4F3EF] underline decoration-[#D8D7D2]/30 underline-offset-4`}
        >
          {expanded ? t.collapseTags : t.expandTags.replace('{count}', String(visibleTags.length))}
        </button>
      )}
    </section>
  );
}
