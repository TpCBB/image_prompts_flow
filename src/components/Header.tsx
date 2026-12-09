'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, Globe, ImagePlus, X } from 'lucide-react';
import { Language, PromptType } from '@/types';
import { translations } from '@/lib/i18n';
import { getEditionDisplay, type AppEdition } from '@/lib/edition';
import MobileSearch from './MobileSearch';

interface HeaderProps {
  lang: Language;
  onLangChange: (lang: Language) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  promptType: PromptType;
  onPromptTypeChange: (type: PromptType) => void;
  onGenerate: () => void;
  isHidden?: boolean;
  edition?: AppEdition;
}

export default function Header({
  lang,
  onLangChange,
  searchQuery,
  onSearchChange,
  promptType,
  onPromptTypeChange,
  onGenerate,
  isHidden = false,
  edition = 'online',
}: HeaderProps) {
  const t = translations[lang];
  const editionInfo = getEditionDisplay(edition, lang);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        const input = searchInputRef.current;
        if (!input || input.offsetParent === null) return;
        event.preventDefault();
        input.focus();
        input.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-[#164346]/90 backdrop-blur-xl
                   border-b border-[#D8D7D2]/12
                   transition-transform duration-300
                   ${isHidden ? '-translate-y-full' : 'translate-y-0'}`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4 h-16">
            {/* Compact Brand for Mobile/Tablet (Desktop uses NavigationRail) */}
            <div className="flex items-center gap-2 lg:hidden shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#112024] border border-[#D8D7D2]/20 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                  <rect x="4" y="4" width="16" height="16" rx="2.5" stroke="#D8D7D2" strokeWidth="1.75" />
                  <path d="M4.5 15.5l4-4 3 3 2.5-3 4.5 5" stroke="#D8D7D2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="15.5" cy="8.5" r="2" fill="#9E291E" />
                </svg>
              </div>
              <span className="font-serif font-semibold text-[16px] text-[#F4F3EF] tracking-tight hidden sm:inline">
                {t.siteName}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${
                  edition === 'nas'
                    ? 'bg-[#7B241E]/50 text-[#F4F3EF] border-[#9E291E]/70'
                    : 'bg-[#112024]/80 text-[#D8D7D2] border-[#D8D7D2]/20'
                }`}
              >
                {editionInfo.shortBadge}
              </span>
            </div>

            {/* Prompt Type Segmented Switcher */}
            <div
              className="flex items-center gap-1 p-1 rounded-xl shrink-0
                         bg-[#112024]/85 border border-[#D8D7D2]/15"
            >
              <button
                type="button"
                onClick={() => onPromptTypeChange('image')}
                aria-pressed={promptType === 'image'}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[12px] sm:text-[13px] font-medium whitespace-nowrap transition-all duration-200
                           ${promptType === 'image'
                             ? 'bg-[#9E291E] text-[#F4F3EF] shadow-sm'
                             : 'text-[#9EA6A3] hover:text-[#D8D7D2] hover:bg-[#1E5054]/50'
                           }`}
              >
                {t.imagePrompt}
              </button>
              <button
                type="button"
                onClick={() => onPromptTypeChange('functional')}
                aria-pressed={promptType === 'functional'}
                className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[12px] sm:text-[13px] font-medium whitespace-nowrap transition-all duration-200
                           ${promptType === 'functional'
                             ? 'bg-[#9E291E] text-[#F4F3EF] shadow-sm'
                             : 'text-[#9EA6A3] hover:text-[#D8D7D2] hover:bg-[#1E5054]/50'
                           }`}
              >
                {t.functionalPrompt}
              </button>
            </div>

            {/* Desktop Spotlight Omnibox Search */}
            <div className="flex-1 max-w-lg hidden sm:block">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9EA6A3]" strokeWidth={2} />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={t.search}
                  maxLength={200}
                  aria-label={t.search}
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-10 pr-16 py-2 rounded-xl text-[13px] text-[#F4F3EF]
                            bg-[#112024] border border-[#D8D7D2]/15
                            placeholder:text-[#9EA6A3]
                            focus:outline-none focus:border-[#D8D7D2]/45 focus:ring-1 focus:ring-[#D8D7D2]/25
                            transition-all duration-200"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label={t.clearSearch}
                    onClick={() => onSearchChange('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#9EA6A3] hover:text-[#F4F3EF] hover:bg-[#1E5054]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <kbd className="hidden md:inline-block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#182B30] border border-[#D8D7D2]/15 text-[10px] font-mono text-[#9EA6A3]">
                    ⌘K
                  </kbd>
                )}
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen(true)}
                className="sm:hidden flex items-center justify-center w-9 h-9 rounded-xl
                          bg-[#112024] border border-[#D8D7D2]/15 text-[#D8D7D2]
                          hover:bg-[#1E5054] active:scale-[0.97] transition-all"
                aria-label={t.search}
              >
                <Search className="w-4 h-4" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={() => onLangChange(lang === 'zh' ? 'en' : 'zh')}
                aria-label={lang === 'zh' ? '切换为英文' : 'Switch to Chinese'}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl
                          text-[12px] sm:text-[13px] font-medium text-[#D8D7D2]
                          bg-[#112024]/80 border border-[#D8D7D2]/15
                          hover:bg-[#1E5054] hover:text-[#F4F3EF]
                          active:scale-[0.97] transition-all"
              >
                <Globe className="w-3.5 h-3.5 text-[#9EA6A3]" strokeWidth={2} />
                <span>{lang === 'zh' ? 'EN' : '中文'}</span>
              </button>

              <button
                type="button"
                onClick={onGenerate}
                aria-label={t.studioCta}
                title={t.studioCta}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] px-3 sm:px-3.5 text-[13px] font-medium text-[#F4F3EF] whitespace-nowrap transition-colors active:scale-[0.97]"
              >
                <ImagePlus size={16} />
                <span className="hidden md:inline">{t.studioCta}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <MobileSearch
        isOpen={isMobileSearchOpen}
        onClose={() => setIsMobileSearchOpen(false)}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        lang={lang}
      />
    </>
  );
}
