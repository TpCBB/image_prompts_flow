'use client';

import { promptDisplay } from '@/lib/prompt-display';
import { useEffect, useId, useRef, useState } from 'react';
import { X, Copy, Check, Share2, ChevronDown, Sparkles, Link2 } from 'lucide-react';
import { Prompt, Language } from '@/types';
import { translations } from '@/lib/i18n';
import { getImageUrl } from '@/lib/config';
import { useClipboard, useImageLoader } from '@/hooks';
import { isNsfwLabel } from '@/lib/content-visibility';
import { promptShareUrl } from '@/lib/browse-state';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import type { AppEdition } from '@/lib/edition';

import { FavoriteButton, type FavoriteProps } from './Favorites';
import { HighlightedPromptText, ReferenceHint } from './TemplateTools';

interface PromptModalProps extends FavoriteProps {
  prompt: Prompt;
  lang: Language;
  edition?: AppEdition;
  onGenerate?: (text: string) => void;
  onClose: () => void;
}

const shareOptions = [
  {
    id: 'x',
    nameKey: 'shareToX' as const,
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
    getUrl: (url: string, title: string) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
  },
];

export default function PromptModal({
  prompt,
  lang,
  edition = 'online',
  favorite,
  onFavorite,
  onClose,
  onGenerate,
}: PromptModalProps) {
  const [showShareMenu, setShowShareMenu] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const { imageSrc, imgRef, onLoad, onError } = useImageLoader({
    src: prompt.preview ? getImageUrl(prompt.preview) : null,
  });
  const t = translations[lang];
  const zh = lang === 'zh';

  const { copy, copied } = useClipboard();
  const { copy: copyLink, copied: linkCopied } = useClipboard();
  const { title: displayTitle, text: displayPrompt } = promptDisplay(prompt, lang);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShowShareMenu(false);
      }
    };
    if (showShareMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showShareMenu]);

  const handleCopy = async () => {
    await copy(displayPrompt);
  };

  const handleShareTo = (option: (typeof shareOptions)[0]) => {
    const url = option.getUrl(promptShareUrl(window.location.href, prompt.id), displayTitle);
    window.open(url, '_blank', 'noopener,noreferrer');
    setShowShareMenu(false);
  };

  const handleOpenGrok = async () => {
    await copy(displayPrompt);
    window.open('https://grok.com/', '_blank');
  };

  const handleOpenGemini = async () => {
    await copy(displayPrompt);
    window.open('https://gemini.google.com/app', '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-[#112024]/85 backdrop-blur-xl modal-backdrop" />

      <div
        role="dialog"
        ref={dialogRef}
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-5xl max-h-[90vh]
                   bg-[#164346] text-[#D8D7D2]
                   rounded-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.65)]
                   overflow-hidden flex flex-col sm:flex-row
                   border border-[#D8D7D2]/15 modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label={zh ? '关闭详情' : 'Close details'}
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full
                    bg-[#112024]/80 backdrop-blur-xl border border-[#D8D7D2]/20
                    flex items-center justify-center text-[#D8D7D2]
                    hover:bg-[#9E291E] hover:text-[#F4F3EF] hover:border-[#9E291E]
                    active:scale-95 transition-all duration-200"
        >
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>

        {/* Left Darkroom Artwork Stage */}
        <div className="sm:w-[55%] bg-[#112024] flex flex-col items-center justify-center relative border-b sm:border-b-0 sm:border-r border-[#D8D7D2]/12 shrink-0">
          <img
            ref={imgRef}
            src={imageSrc}
            width={prompt.preview_width}
            height={prompt.preview_height}
            onLoad={onLoad}
            onError={onError}
            alt={prompt.title}
            className="w-full h-full object-contain max-h-[38vh] sm:max-h-[82vh] p-2 sm:p-5"
          />
          <div className="w-full px-4 py-2.5 border-t border-[#D8D7D2]/10 flex items-center justify-between text-[11px] font-mono text-[#9EA6A3]">
            <span>
              {prompt.preview_width && prompt.preview_height
                ? `${prompt.preview_width} × ${prompt.preview_height}`
                : (zh ? '暗房原图预览' : 'Darkroom Preview')}
            </span>
            <span className={`px-2 py-0.5 rounded border ${
              edition === 'nas'
                ? 'bg-[#7B241E]/40 text-[#F4F3EF] border-[#9E291E]/60'
                : 'bg-[#164346]/70 text-[#D8D7D2] border-[#D8D7D2]/15'
            }`}>
              {edition === 'nas' ? (zh ? `NAS #${prompt.id} · 本地资产` : `NAS #${prompt.id} · Local`) : `ONLINE #${prompt.id}`}
            </span>
          </div>
        </div>

        {/* Right Editorial Inspector */}
        <div className="sm:w-[45%] flex flex-col overflow-hidden bg-[#164346]">
          <div className="p-5 sm:p-6 pb-4 border-b border-[#D8D7D2]/12 pr-14">
            <h2 id={titleId} className="font-serif text-xl sm:text-2xl font-semibold text-[#F4F3EF] mb-2 leading-snug">
              {displayTitle}
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 text-[#9EA6A3]">
                <span>
                  {t.author}: <span className="text-[#D8D7D2] font-medium">{prompt.author}</span>
                </span>
                <button
                  type="button"
                  onClick={() => { void copyLink(promptShareUrl(window.location.href, prompt.id)); }}
                  className="inline-flex items-center gap-1 font-medium text-[#D8D7D2] hover:text-[#F4F3EF] underline decoration-[#D8D7D2]/30 underline-offset-4"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  {linkCopied ? t.linkCopied : t.copyLink}
                </button>
              </div>

              <div className="relative" ref={shareMenuRef}>
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  aria-label={t.share}
                  aria-expanded={showShareMenu}
                  className="flex items-center gap-1.5 text-[12px] text-[#D8D7D2] hover:text-[#F4F3EF]
                            px-2.5 py-1.5 rounded-lg bg-[#112024]/70 border border-[#D8D7D2]/15 hover:bg-[#1E5054] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" strokeWidth={2} />
                  <span className="hidden sm:inline">{t.share}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showShareMenu ? 'rotate-180' : ''}`} strokeWidth={2.5} />
                </button>

                {showShareMenu && (
                  <div
                    className="absolute right-0 top-full mt-2 z-50
                              bg-[#112024] rounded-xl shadow-2xl border border-[#D8D7D2]/20
                              overflow-hidden min-w-[140px] animate-in"
                  >
                    {shareOptions.map((option) => (
                      <button
                        key={option.id}
                        onClick={() => handleShareTo(option)}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-[#D8D7D2]
                                  hover:bg-[#1E5054] hover:text-[#F4F3EF] transition-colors"
                      >
                        <span className="text-[#9EA6A3]">{option.icon}</span>
                        {t[option.nameKey]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tags & Hints */}
          <div className="px-5 sm:px-6 py-3 flex flex-wrap items-center gap-2 border-b border-[#D8D7D2]/12 bg-[#112024]/30">
            {!isNsfwLabel(prompt.category) && (
              <span className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#182B30] text-[#D8D7D2] border border-[#D8D7D2]/15">
                {prompt.category}
              </span>
            )}
            {prompt.sub_category && !isNsfwLabel(prompt.sub_category) && prompt.sub_category !== prompt.category && (
              <span className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#182B30] text-[#D8D7D2] border border-[#D8D7D2]/15">
                {prompt.sub_category}
              </span>
            )}
            {Array.from(new Set(prompt.tags || []))
              .filter((tag) => !isNsfwLabel(tag) && tag !== prompt.category && tag !== prompt.sub_category)
              .slice(0, 4)
              .map((tag, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-[#112024]/70 text-[#9EA6A3] border border-[#D8D7D2]/10"
                >
                  #{tag}
                </span>
              ))}
            <div className="ml-auto">
              <FavoriteButton lang={lang} favorite={favorite} onFavorite={onFavorite} />
            </div>
            <div className="w-full">
              <ReferenceHint id={prompt.id} lang={lang} />
            </div>
          </div>

          {/* Structured Prompt Code Block */}
          <div className="flex-1 overflow-auto p-5 sm:p-6">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-mono text-[#9EA6A3] uppercase tracking-wider">
                PROMPT ({zh ? '中文' : 'EN'}) · {displayPrompt.length} chars
              </span>
              <button
                onClick={handleCopy}
                className={`flex items-center gap-1.5 text-[12px] font-medium transition-colors ${
                  copied ? 'text-emerald-300' : 'text-[#D8D7D2] hover:text-[#F4F3EF]'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? t.copied : t.copyPrompt}
              </button>
            </div>
            <div className="rounded-xl bg-[#112024] border border-[#D8D7D2]/12 p-4">
              <p className="text-[13.5px] leading-relaxed text-[#D8D7D2] whitespace-pre-wrap break-words">
                <HighlightedPromptText text={displayPrompt} />
              </p>
            </div>
          </div>

          {/* Primary Action Stack */}
          <div className="p-5 sm:p-6 pt-4 border-t border-[#D8D7D2]/12 space-y-2.5 bg-[#164346]">
            {prompt.prompt_type === 'image' && onGenerate ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={() => onGenerate(displayPrompt)}
                  className="flex-1 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] text-sm font-semibold text-[#F4F3EF] whitespace-nowrap transition-colors"
                >
                  <Sparkles size={16} />
                  {t.remixInStudio}
                </button>
                <button
                  onClick={handleCopy}
                  className="h-11 px-4 rounded-xl bg-[#112024] hover:bg-[#1E5054] border border-[#D8D7D2]/18 text-xs font-medium text-[#D8D7D2] whitespace-nowrap flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.copied : t.copyPrompt}
                </button>
              </div>
            ) : (
              <button
                onClick={handleCopy}
                className={`w-full h-11 rounded-xl text-[14px] font-medium border transition-colors ${
                  copied
                    ? 'bg-[#112024] text-emerald-300 border-emerald-400/40'
                    : 'bg-[#9E291E] hover:bg-[#7B241E] text-[#F4F3EF] border-[#9E291E]'
                }`}
              >
                <span className="flex items-center justify-center gap-2">
                  {copied ? <Check className="w-4 h-4" strokeWidth={2.5} /> : <Copy className="w-4 h-4" strokeWidth={2} />}
                  {copied ? t.copied : t.copyPrompt}
                </span>
              </button>
            )}

            <div className="flex gap-2.5">
              <button
                onClick={handleOpenGrok}
                className="flex-1 h-10 rounded-xl text-[12.5px] font-medium
                          bg-[#112024] hover:bg-[#1E5054] text-[#D8D7D2] hover:text-[#F4F3EF]
                          border border-[#D8D7D2]/15 flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                {t.openInGrok}
              </button>
              <button
                onClick={handleOpenGemini}
                className="flex-1 h-10 rounded-xl text-[12.5px] font-medium
                          bg-[#182B30] hover:bg-[#1E5054] text-[#D8D7D2] hover:text-[#F4F3EF]
                          border border-[#D8D7D2]/15 flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C9.814 0 7.87 1.042 6.508 2.79c-.222.285-.203.69.045.949l4.983 5.207a.614.614 0 0 0 .928-.008l4.83-5.199c.245-.264.26-.664.037-.948C15.98 1.035 14.1 0 12 0zm.006 10.035a.608.608 0 0 0-.459.212L6.55 15.51c-.247.26-.264.66-.041.945C7.87 18.159 9.813 19.2 12 19.2c2.188 0 4.132-1.04 5.492-2.745.22-.284.203-.686-.044-.944l-4.983-5.263a.614.614 0 0 0-.459-.213zM5.262 4.058a.614.614 0 0 0-.458.212L.268 9.109a.642.642 0 0 0 .004.868l4.523 4.865c.247.265.664.26.904-.013 1.087-1.239 2.472-2.09 3.982-2.464a.637.637 0 0 0 .409-.913L6.185 4.27a.614.614 0 0 0-.462-.212h-.461zm13.015 0a.614.614 0 0 0-.459.212l-3.905 7.182a.637.637 0 0 0 .409.913c1.51.375 2.895 1.225 3.982 2.464.24.272.657.278.904.013l4.523-4.865a.642.642 0 0 0 .004-.868l-4.536-4.839a.614.614 0 0 0-.461-.212h-.461z" />
                </svg>
                {t.openInGemini}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
