"use client";

import { promptDisplay } from '@/lib/prompt-display';
import { useState } from "react";
import { Copy, Check, ExternalLink, FileText, Sparkles } from "lucide-react";
import { Prompt, Language } from "@/types";
import { translations } from "@/lib/i18n";
import { getImageUrl } from "@/lib/config";
import { useImageLoader, useClipboard } from "@/hooks";
import { isNsfwLabel } from "@/lib/content-visibility";

import { FavoriteButton, type FavoriteProps } from './Favorites';
import { HighlightedPromptText, ReferenceHint } from './TemplateTools';

interface PromptCardProps extends FavoriteProps {
  prompt: Prompt;
  lang: Language;
  showLocalId?: boolean;
  onRemix?: (text: string) => void;
  onClick?: () => void;
}

const FALLBACK_IMAGE = "/placeholder.svg";

export default function PromptCard({
  prompt,
  lang,
  favorite,
  onFavorite,
  showLocalId = false,
  onRemix,
  onClick,
}: PromptCardProps) {
  const [expanded, setExpanded] = useState(false);
  const t = translations[lang];

  const originalSrc = prompt.preview ? getImageUrl(prompt.preview) : null;
  const thumbnailSrc = prompt.preview_variants?.[0] ? getImageUrl(prompt.preview_variants[0].path) : originalSrc;
  const { imageSrc, imgRef, onLoad, onError } = useImageLoader({
    src: thumbnailSrc,
    fallbackSrc: FALLBACK_IMAGE,
    fallbackSources: originalSrc && thumbnailSrc !== originalSrc ? [originalSrc, FALLBACK_IMAGE] : [FALLBACK_IMAGE],
  });

  const { copy, copied } = useClipboard();
  const { title: displayTitle, text: displayPrompt } = promptDisplay(prompt, lang);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await copy(displayPrompt);
  };

  const handleRemix = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemix?.(displayPrompt);
  };

  const truncatedPrompt =
    displayPrompt.length > 110
      ? displayPrompt.slice(0, 110) + "..."
      : displayPrompt;

  const isFunctional = prompt.prompt_type === 'functional';

  // Functional Prompt Workbench Card
  if (isFunctional) {
    const varCount = (displayPrompt.match(/\{\{[^}\n]+\}\}|\{[^}\n]{1,40}\}/g) || []).length;
    return (
      <article
        onClick={onClick}
        className="group bg-[#164346]/55 hover:bg-[#164346]/80 rounded-xl overflow-hidden
                   border border-[#D8D7D2]/15 hover:border-[#D8D7D2]/35
                   transition-all duration-200 break-inside-avoid mb-5 cursor-pointer p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {showLocalId && (
              <span className="px-2 py-0.5 rounded bg-[#112024] border border-[#D8D7D2]/15 text-[11px] font-mono text-[#D8D7D2] shrink-0">
                #{prompt.id}
              </span>
            )}
            {!isNsfwLabel(prompt.category) && (
              <span className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#112024]/80 text-[#D8D7D2] border border-[#D8D7D2]/15 truncate">
                {prompt.category}
              </span>
            )}
          </div>
          {prompt.preview && (
            <img
              ref={imgRef}
              src={imageSrc}
              alt=""
              width={40}
              height={40}
              loading="lazy"
              decoding="async"
              onLoad={onLoad}
              onError={onError}
              className="w-10 h-10 rounded-lg object-cover border border-[#D8D7D2]/15 bg-[#112024] shrink-0"
            />
          )}
        </div>

        <h3 className="font-semibold text-[15px] text-[#F4F3EF] mb-2.5 leading-snug tracking-tight line-clamp-2">
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onClick?.(); }}
            className="text-left rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D8D7D2]"
          >
            {displayTitle}
          </button>
        </h3>

        <button
          type="button"
          aria-expanded={expanded}
          onClick={(event) => {
            event.stopPropagation();
            setExpanded(!expanded);
          }}
          className="block w-full text-left rounded-lg bg-[#112024] border border-[#D8D7D2]/10 p-3
                     font-mono text-[12px] leading-relaxed text-[#D8D7D2]/90 hover:border-[#D8D7D2]/25 transition-colors"
        >
          <HighlightedPromptText text={expanded ? displayPrompt : truncatedPrompt} />
        </button>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <ReferenceHint id={prompt.id} lang={lang} />
          <div className="flex items-center gap-2 ml-auto">
            {varCount > 0 && (
              <span className="px-2 py-0.5 rounded bg-[#112024]/70 text-[11px] font-mono text-[#9EA6A3] border border-[#D8D7D2]/10">
                {lang === 'zh' ? `${varCount} 个变量` : `${varCount} vars`}
              </span>
            )}
            <FavoriteButton lang={lang} favorite={favorite} onFavorite={onFavorite} />
          </div>
        </div>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#D8D7D2]/10 gap-2">
          <span className="text-[11px] font-mono text-[#9EA6A3] truncate">
            {prompt.author}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap border transition-colors ${
                copied
                  ? 'bg-[#164346] text-emerald-300 border-emerald-400/40'
                  : 'bg-[#112024] text-[#D8D7D2] border-[#D8D7D2]/15 hover:bg-[#1E5054] hover:text-[#F4F3EF]'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Copy className="w-3.5 h-3.5" strokeWidth={2} />}
              <span>{copied ? t.copied : t.copyPrompt}</span>
            </button>
            {prompt.link && (
              <a
                href={prompt.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#112024] border border-[#D8D7D2]/15 text-[#9EA6A3] hover:text-[#F4F3EF] hover:bg-[#1E5054] transition-colors"
                title={t.viewSource}
              >
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
              </a>
            )}
          </div>
        </div>
      </article>
    );
  }

  // Image Prompt Darkroom Gallery Card
  return (
    <article
      className="group bg-[#164346]/40 hover:bg-[#164346]/65 rounded-xl overflow-hidden
                 border border-[#D8D7D2]/12 hover:border-[#D8D7D2]/30
                 transition-all duration-200
                 break-inside-avoid mb-5 cursor-pointer"
      onClick={onClick}
    >
      {/* Preview Image - Darkroom Stage */}
      <div className="relative overflow-hidden bg-[#112024]">
        <div className="min-h-[160px]" style={{ aspectRatio: `${prompt.preview_width || 4} / ${prompt.preview_height || 3}` }}>
          {prompt.preview ? (
            <img
              ref={imgRef}
              src={imageSrc}
              srcSet={imageSrc === thumbnailSrc && prompt.preview_variants ? prompt.preview_variants.map((variant) => `${getImageUrl(variant.path)} ${variant.width}w`).join(', ') : undefined}
              sizes="(min-width: 1280px) 288px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw"
              width={prompt.preview_width || 4}
              height={prompt.preview_height || 3}
              alt={prompt.title}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              loading="lazy"
              decoding="async"
              onLoad={onLoad}
              onError={onError}
            />
          ) : (
            <div className="h-40 bg-[#112024] flex items-center justify-center">
              <FileText className="w-10 h-10 text-[#9EA6A3]/40" />
            </div>
          )}
        </div>

        {/* Top-left Local ID Badge (NAS Vault Mode) */}
        {showLocalId && (
          <div className="absolute top-2.5 left-2.5">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-[#112024]/85 backdrop-blur-md text-[#D8D7D2] border border-[#D8D7D2]/20">
              #{prompt.id}
            </span>
          </div>
        )}

        {/* Top-right Category Badge */}
        {!isNsfwLabel(prompt.category) && (
          <div className="absolute top-2.5 right-2.5">
            <span className="px-2.5 py-1 rounded-md text-[11px] font-medium tracking-wide bg-[#112024]/80 backdrop-blur-md text-[#D8D7D2] border border-[#D8D7D2]/15">
              {prompt.category}
            </span>
          </div>
        )}

        {/* Desktop Hover Quick Remix Bar */}
        {onRemix && (
          <div className="hidden sm:flex items-center justify-end gap-1.5 absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#112024]/90 via-[#112024]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              type="button"
              onClick={handleRemix}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#9E291E] hover:bg-[#7B241E] text-[#F4F3EF] text-[11px] font-medium whitespace-nowrap shadow-md"
            >
              <Sparkles className="w-3 h-3" />
              <span>{lang === 'zh' ? '同款生图' : 'Remix'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Editorial Caption & Controls */}
      <div className="p-4">
        <h3 className="font-semibold text-[15px] text-[#F4F3EF] mb-1.5 leading-snug tracking-tight line-clamp-2">
          <button
            type="button"
            onClick={(event) => { event.stopPropagation(); onClick?.(); }}
            className="text-left rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D8D7D2]"
          >
            {displayTitle}
          </button>
        </h3>

        <button
          type="button"
          aria-expanded={expanded}
          className="block w-full text-left text-[12.5px] text-[#9EA6A3] leading-relaxed cursor-pointer hover:text-[#D8D7D2] transition-colors"
          onClick={(event) => {
            event.stopPropagation();
            setExpanded(!expanded);
          }}
        >
          {expanded ? displayPrompt : truncatedPrompt}
        </button>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <ReferenceHint id={prompt.id} lang={lang} />
          <div className="ml-auto">
            <FavoriteButton lang={lang} favorite={favorite} onFavorite={onFavorite} />
          </div>
        </div>

        <div className="flex items-center justify-between mt-3 mb-3 text-[11px] font-mono text-[#9EA6A3]">
          <span className="truncate">{prompt.author}</span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className={`flex-1 flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg
                       text-[12.5px] font-medium whitespace-nowrap border transition-all duration-200 active:scale-[0.98]
                       ${copied
                         ? 'bg-[#164346] text-emerald-300 border-emerald-400/40'
                         : 'bg-[#112024]/85 text-[#D8D7D2] border-[#D8D7D2]/15 hover:bg-[#1E5054] hover:text-[#F4F3EF]'
                       }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" strokeWidth={2} />
                <span>{t.copyPrompt}</span>
              </>
            )}
          </button>

          {prompt.link && (
            <a
              href={prompt.link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center w-9 h-9 rounded-lg
                        bg-[#112024]/85 border border-[#D8D7D2]/15
                        text-[#9EA6A3] hover:text-[#F4F3EF] hover:bg-[#1E5054]
                        active:scale-[0.95] transition-all duration-200"
              title={t.viewSource}
            >
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={2} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
