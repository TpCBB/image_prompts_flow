'use client';

import { Bookmark, Database, Globe, HardDrive, Hash, Sparkles, Terminal } from 'lucide-react';
import type { Language, PromptType } from '@/types';
import { getEditionDisplay, type AppEdition } from '@/lib/edition';
import { translations } from '@/lib/i18n';

interface NavigationRailProps {
  edition: AppEdition;
  lang: Language;
  promptType: PromptType;
  totalCount: number;
  favoritesCount: number;
  showLocalIds: boolean;
  onToggleLocalIds: () => void;
  onOpenBookmarks: () => void;
  onOpenStudio: () => void;
}

export default function NavigationRail({
  edition,
  lang,
  promptType,
  totalCount,
  favoritesCount,
  showLocalIds,
  onToggleLocalIds,
  onOpenBookmarks,
  onOpenStudio,
}: NavigationRailProps) {
  const t = translations[lang];
  const info = getEditionDisplay(edition, lang);
  const zh = lang === 'zh';

  return (
    <aside
      aria-label={zh ? '工作区导航' : 'Workspace navigation'}
      className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen
                 bg-[#164346]/75 border-r border-[#D8D7D2]/12 px-4 py-5 select-none"
    >
      {/* Brand Masthead + Edition Pill */}
      <div className="pb-5 border-b border-[#D8D7D2]/12">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#112024] border border-[#D8D7D2]/20 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
              <rect x="4" y="4" width="16" height="16" rx="2.5" stroke="#D8D7D2" strokeWidth="1.75" />
              <path d="M4.5 15.5l4-4 3 3 2.5-3 4.5 5" stroke="#D8D7D2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="15.5" cy="8.5" r="2" fill="#9E291E" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="font-serif text-[16px] font-semibold text-[#F4F3EF] tracking-tight truncate">
              AI Image Prompts
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium tracking-wide border ${
              edition === 'nas'
                ? 'bg-[#7B241E]/45 text-[#F4F3EF] border-[#9E291E]/70'
                : 'bg-[#112024]/80 text-[#D8D7D2] border-[#D8D7D2]/20'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                edition === 'nas' ? 'bg-[#9E291E]' : 'bg-emerald-400'
              }`}
            />
            {info.badge}
          </span>
        </div>
        <p className="mt-2 text-[11px] font-mono text-[#9EA6A3] flex items-center gap-1.5">
          {edition === 'nas' ? <HardDrive className="w-3 h-3 shrink-0" /> : <Globe className="w-3 h-3 shrink-0" />}
          <span className="truncate">{info.connection}</span>
        </p>
      </div>

      {/* Quick Actions */}
      <div className="py-5 space-y-1.5 border-b border-[#D8D7D2]/12">
        <p className="px-2 pb-1 text-[10px] font-mono uppercase tracking-wider text-[#9EA6A3]">
          {zh ? '工作区视图' : 'Workspace'}
        </p>
        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#112024]/70 border border-[#D8D7D2]/15 text-[13px] text-[#F4F3EF]">
          <span className="truncate">
            {promptType === 'image'
              ? (zh ? '视觉提示词图库' : 'Visual Gallery')
              : (zh ? '功能提示词工作台' : 'Functional Workbench')}
          </span>
          <span className="font-mono text-[11px] text-[#9EA6A3]">{totalCount}</span>
        </div>

        <button
          type="button"
          onClick={onOpenBookmarks}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] text-[#D8D7D2]
                     hover:bg-[#1E5054] hover:text-[#F4F3EF] transition-colors"
        >
          <span className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#9EA6A3]" />
            <span>{t.bookmarks}</span>
          </span>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#112024]/80 text-[#9EA6A3]">
            {favoritesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenStudio}
          className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#F4F3EF]
                     bg-[#9E291E]/25 hover:bg-[#9E291E] border border-[#9E291E]/50 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>{zh ? '打开生图工作台' : 'Open Studio'}</span>
        </button>
      </div>

      {/* Edition-Specific Panel */}
      {edition === 'nas' ? (
        <div className="py-5 space-y-3">
          <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#9EA6A3]">
            {zh ? 'NAS 本地档案库' : 'NAS Local Vault'}
          </p>
          <div className="rounded-xl bg-[#112024]/75 border border-[#D8D7D2]/12 p-3 space-y-2 text-[11px] font-mono">
            <div className="flex items-center justify-between text-[#9EA6A3]">
              <span className="flex items-center gap-1.5">
                <Database className="w-3 h-3" />
                {zh ? '数据库' : 'Engine'}
              </span>
              <span className="text-[#D8D7D2]">PostgreSQL 17</span>
            </div>
            <div className="flex items-center justify-between text-[#9EA6A3]">
              <span className="flex items-center gap-1.5">
                <HardDrive className="w-3 h-3" />
                {zh ? '图片挂载' : 'Mount'}
              </span>
              <span className="text-[#D8D7D2]">{info.mountPath}</span>
            </div>
          </div>
          <button
            type="button"
            aria-pressed={showLocalIds}
            onClick={onToggleLocalIds}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[12px] border transition-colors ${
              showLocalIds
                ? 'bg-[#112024] border-[#D8D7D2]/25 text-[#F4F3EF]'
                : 'bg-transparent border-[#D8D7D2]/12 text-[#9EA6A3] hover:text-[#D8D7D2]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Hash className="w-3.5 h-3.5" />
              <span>{t.showLocalIds}</span>
            </span>
            <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${showLocalIds ? 'bg-[#9E291E] text-[#F4F3EF]' : 'bg-[#112024] text-[#9EA6A3]'}`}>
              {showLocalIds ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      ) : (
        <div className="py-5 space-y-2">
          <p className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#9EA6A3]">
            {zh ? '线上画廊说明' : 'Online Edition'}
          </p>
          <div className="rounded-xl bg-[#112024]/55 border border-[#D8D7D2]/10 p-3 text-[12px] leading-relaxed text-[#9EA6A3] space-y-1.5">
            <p>{zh ? '• 公网同步精选视觉与功能指令' : '• Public curated visual & functional prompts'}</p>
            <p>{zh ? '• 支持变量模板替换与直接生图' : '• Reusable template variables & Studio remix'}</p>
          </div>
        </div>
      )}

      {/* Keyboard Hint */}
      <div className="mt-auto pt-4 border-t border-[#D8D7D2]/12 flex items-center justify-between text-[11px] font-mono text-[#9EA6A3]">
        <span className="flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5" />
          {zh ? '快捷键聚焦搜索' : 'Quick Search'}
        </span>
        <kbd className="px-1.5 py-0.5 rounded bg-[#112024] border border-[#D8D7D2]/15 text-[#D8D7D2]">
          ⌘K
        </kbd>
      </div>
    </aside>
  );
}
