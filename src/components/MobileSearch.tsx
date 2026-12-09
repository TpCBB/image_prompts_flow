'use client';

import { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { Language } from '@/types';
import { translations } from '@/lib/i18n';
import { useDialogFocus } from '@/hooks/useDialogFocus';

interface MobileSearchProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  lang: Language;
}

export default function MobileSearch({
  isOpen,
  onClose,
  searchQuery,
  onSearchChange,
  lang,
}: MobileSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose, isOpen);
  const t = translations[lang];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-x-0 top-0 z-[60] sm:hidden animate-mobile-search-in"
      role="dialog"
      ref={dialogRef}
      tabIndex={-1}
      aria-modal="true"
      aria-label={t.search}
    >
      <div
        className="fixed inset-0 bg-[#112024]/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative bg-[#164346] border-b border-[#D8D7D2]/15 shadow-2xl">
        <div className="px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9EA6A3]"
                strokeWidth={2}
              />
              <input
                ref={inputRef}
                type="text"
                enterKeyHint="search"
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) {
                    event.preventDefault();
                    onClose();
                  }
                }}
                placeholder={t.search}
                maxLength={200}
                aria-label={t.search}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl text-[15px] text-[#F4F3EF]
                          bg-[#112024] border border-[#D8D7D2]/20
                          placeholder:text-[#9EA6A3]
                          focus:outline-none focus:border-[#D8D7D2]/50
                          transition-all duration-200"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2
                            w-5 h-5 rounded-full bg-[#1E5054]
                            flex items-center justify-center
                            hover:bg-[#9E291E] transition-colors"
                  aria-label={t.clearSearch}
                >
                  <X className="w-3 h-3 text-[#F4F3EF]" strokeWidth={2.5} />
                </button>
              )}
            </div>

            <button
              onClick={onClose}
              className="px-3 py-2 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] text-[#F4F3EF] text-[14px] font-medium
                        transition-colors whitespace-nowrap"
            >
              {lang === 'zh' ? '查看结果' : 'View results'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
