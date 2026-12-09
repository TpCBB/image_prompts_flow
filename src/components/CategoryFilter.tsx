'use client';

import { Language } from '@/types';
import { translations } from '@/lib/i18n';
import { isNsfwLabel } from '@/lib/content-visibility';

interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string | null;
  onCategorySelect: (category: string | null) => void;
  lang: Language;
}

export default function CategoryFilter({
  categories,
  selectedCategory,
  onCategorySelect,
  lang,
}: CategoryFilterProps) {
  const t = translations[lang];

  return (
    <div
      aria-label={t.category}
      className="flex flex-nowrap sm:flex-wrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden gap-2 py-3 border-b border-[#D8D7D2]/10"
    >
      <button
        type="button"
        onClick={() => onCategorySelect(null)}
        aria-pressed={selectedCategory === null}
        className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-[13px] font-medium
                   border transition-all duration-200 active:scale-[0.97] ${
          selectedCategory === null
            ? 'bg-[#9E291E] text-[#F4F3EF] border-[#9E291E]'
            : 'bg-[#164346]/65 text-[#D8D7D2] border-[#D8D7D2]/15 hover:bg-[#1E5054] hover:text-[#F4F3EF]'
        }`}
      >
        {t.allCategories}
      </button>
      {categories.filter((category) => !isNsfwLabel(category)).map((category) => (
        <button
          type="button"
          key={category}
          onClick={() => onCategorySelect(category)}
          aria-pressed={selectedCategory === category}
          className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-lg text-[13px] font-medium
                     border transition-all duration-200 active:scale-[0.97] ${
            selectedCategory === category
              ? 'bg-[#9E291E] text-[#F4F3EF] border-[#9E291E]'
              : 'bg-[#164346]/65 text-[#D8D7D2] border-[#D8D7D2]/15 hover:bg-[#1E5054] hover:text-[#F4F3EF]'
          }`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}
