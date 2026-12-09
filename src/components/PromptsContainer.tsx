"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { Bookmark, HardDrive, Hash, Sparkles, ArrowUp } from "lucide-react";
import Header from "@/components/Header";
import NavigationRail from "@/components/NavigationRail";
import TagFilter from "@/components/TagFilter";
import CategoryFilter from "@/components/CategoryFilter";
import PromptCard from "@/components/PromptCard";
import { FavoritesDialog, useFavorites } from './Favorites';
import PromptModal from "@/components/PromptModal";
import { PromptCardSkeletonList } from "@/components/PromptCardSkeleton";
import { Prompt, Tag, PromptType } from "@/types";
import { translations } from "@/lib/i18n";
import { useDebounce, useScrollDirection } from "@/hooks";
import type { PromptsResult } from "@/lib/data";
import { getApiClient } from "@/lib/api-client";
import { useToast } from "@/contexts/ToastContext";
import { isNsfwLabel } from "@/lib/content-visibility";
import { useBrowseState } from '@/hooks/useBrowseState';
import { DEFAULT_BROWSE_STATE, type BrowseState } from '@/lib/browse-state';
import { getEditionDisplay, resolveAppEdition, type AppEdition } from '@/lib/edition';

const ImageStudio = dynamic(() => import("@/components/ImageStudio"), { ssr: false });

function subscribeToViewport(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

function getColumnCount() {
  if (window.innerWidth >= 1280) return 4;
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

function getServerColumnCount() { return null; }

interface PromptsContainerProps {
  initialPrompts: PromptsResult;
  initialTags: Tag[];
  initialCategories: string[];
  initialBrowseState?: BrowseState;
  edition?: AppEdition;
}

export default function PromptsContainer({
  initialPrompts,
  initialTags,
  initialCategories,
  initialBrowseState = DEFAULT_BROWSE_STATE,
  edition: editionProp,
}: PromptsContainerProps) {
  const edition = editionProp ?? resolveAppEdition();
  const [showLocalIds, setShowLocalIds] = useState(edition === 'nas');
  const { state: browseState, update: updateBrowseState, closePrompt } = useBrowseState(initialBrowseState);
  const { lang, promptType, search: searchQuery, category: selectedCategory, tag: selectedTag } = browseState;
  const debouncedSearch = useDebounce(searchQuery, 300).trim();
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [studioPrompt, setStudioPrompt] = useState<{ text: string; sourceId?: number } | null>(null);
  const favorites = useFavorites();
  const [showFavorites, setShowFavorites] = useState(false);
  const favoriteIds = useMemo(() => new Set(favorites.items.map(p => p.id)), [favorites.items]);
  const favoriteProps = (p: Prompt) => ({ favorite: favoriteIds.has(p.id), onFavorite: () => favorites.toggle(p) });
  const { addToast } = useToast();
  const apiClient = useMemo(() => getApiClient(), []);
  const filteredInitialPrompts = useMemo(
    () => initialPrompts.data.filter((prompt) => !isNsfwLabel(prompt.category)),
    [initialPrompts.data]
  );
  const [promptPages, setPromptPages] = useState<Prompt[][]>([filteredInitialPrompts]);
  const prompts = useMemo(() => promptPages.flat(), [promptPages]);
  const columnCount = useSyncExternalStore(subscribeToViewport, getColumnCount, getServerColumnCount);
  const columns = useMemo(() => {
    if (columnCount === null) return null;
    const result: Prompt[][] = Array.from({ length: columnCount }, () => []);
    prompts.forEach((prompt, index) => result[index % columnCount].push(prompt));
    return result;
  }, [prompts, columnCount]);
  const [tags, setTags] = useState<Tag[]>(initialTags);
  const [categories, setCategories] = useState<string[]>(initialCategories);
  const [totalCount, setTotalCount] = useState(initialPrompts.pagination.total);
  const [page, setPage] = useState(initialPrompts.pagination.page);
  const [hasMore, setHasMore] = useState(initialPrompts.pagination.hasMore);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const requestIdRef = useRef(0);
  const queryKey = JSON.stringify([promptType, debouncedSearch, selectedCategory, selectedTag]);
  const initialQueryKey = JSON.stringify([initialBrowseState.promptType, initialBrowseState.search.trim(), initialBrowseState.category, initialBrowseState.tag]);
  const latestQueryKey = useRef(queryKey);
  latestQueryKey.current = queryKey;

  const { scrollDirection, isAtTop } = useScrollDirection({ threshold: 10 });
  const isHeaderHidden = scrollDirection === "down" && !isAtTop;
  const t = translations[lang];
  const editionInfo = getEditionDisplay(edition, lang);
  const messagesRef = useRef(t);
  messagesRef.current = t;

  const fetchPrompts = useCallback(
    async (pageNum: number, append = false) => {
      if (latestQueryKey.current !== queryKey || (append && requestRef.current)) return;
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      const requestId = ++requestIdRef.current;
      const isCurrent = () => !controller.signal.aborted &&
        requestId === requestIdRef.current && latestQueryKey.current === queryKey;

      if (!append) {
        setPromptPages([]);
        setTotalCount(0);
        setHasMore(false);
      }
      setLoadError(false);
      setLoading(true);

      try {
        const response = await apiClient.get<Prompt[]>("/api/prompts", {
          params: {
            page: pageNum,
            limit: 24,
            prompt_type: promptType,
            search: debouncedSearch || undefined,
            category: selectedCategory || undefined,
            tag: selectedTag || undefined,
            excludeNsfw: true,
          },
          signal: controller.signal,
        });
        if (!isCurrent()) return;
        if (!response.success) throw new Error(response.error || messagesRef.current.loadError);

        const data = response.data || [];
        if (append) {
          setPromptPages((previous) => {
            const ids = new Set(previous.flat().map((prompt) => prompt.id));
            const nextPage = data.filter((prompt) => {
              if (ids.has(prompt.id)) return false;
              ids.add(prompt.id);
              return true;
            });
            return nextPage.length ? [...previous, nextPage] : previous;
          });
        } else {
          setPromptPages([data]);
        }
        setTotalCount(response.pagination?.total ?? 0);
        setHasMore(response.pagination?.hasMore ?? false);
        setPage(pageNum);
      } catch (error) {
        if (!isCurrent()) return;
        console.error("Failed to fetch prompts:", error);
        setLoadError(true);
        addToast({
          type: "error",
          message: messagesRef.current.loadError,
          action: {
            label: messagesRef.current.retry,
            onClick: () => { void fetchPrompts(pageNum, append); },
          },
        });
      } finally {
        if (isCurrent()) {
          requestRef.current = null;
          setLoading(false);
        }
      }
    },
    [apiClient, addToast, queryKey, promptType, debouncedSearch, selectedCategory, selectedTag]
  );

  useEffect(() => {
    if (promptType === initialBrowseState.promptType) {
      setTags(initialTags);
      setCategories(initialCategories);
      return;
    }

    const controller = new AbortController();
    setTags([]);
    setCategories([]);
    const fetchFilters = async () => {
      try {
        const options = { params: { prompt_type: promptType }, signal: controller.signal };
        const [tagsResponse, categoriesResponse] = await Promise.all([
          apiClient.get<Tag[]>("/api/tags", options),
          apiClient.get<string[]>("/api/categories", options),
        ]);
        if (controller.signal.aborted) return;
        if (!tagsResponse.success || !categoriesResponse.success) {
          throw new Error("Failed to fetch filters");
        }
        setTags(tagsResponse.data || []);
        setCategories(categoriesResponse.data || []);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch filters:", error);
        addToast({ type: "error", message: messagesRef.current.loadError });
      }
    };
    void fetchFilters();
    return () => controller.abort();
  }, [promptType, apiClient, addToast, initialTags, initialCategories, initialBrowseState.promptType]);

  useEffect(() => {
    if (queryKey === initialQueryKey) {
      setPromptPages([filteredInitialPrompts]);
      setTotalCount(initialPrompts.pagination.total);
      setHasMore(initialPrompts.pagination.hasMore);
      setPage(initialPrompts.pagination.page);
      setLoadError(false);
      setLoading(false);
    } else {
      void fetchPrompts(1);
    }
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
      requestIdRef.current += 1;
    };
  }, [fetchPrompts, queryKey, initialQueryKey,
    filteredInitialPrompts, initialPrompts.pagination]);

  useEffect(() => {
    const id = browseState.promptId;
    if (!id) { setSelectedPrompt(null); return; }
    const cached = prompts.find((prompt) => prompt.id === id);
    if (cached) { setSelectedPrompt(cached); return; }
    const controller = new AbortController();
    setSelectedPrompt(null);
    void apiClient.get<Prompt>(`/api/prompts/${id}`, { signal: controller.signal }).then((response) => {
      if (controller.signal.aborted) return;
      if (response.success && response.data) setSelectedPrompt(response.data);
      else addToast({ type: 'error', message: messagesRef.current.detailLoadError });
    });
    return () => controller.abort();
  }, [browseState.promptId, prompts, apiClient, addToast]);

  const handlePromptTypeChange = (nextType: PromptType) => {
    if (nextType === promptType) return;
    updateBrowseState({ category: null, tag: null, promptType: nextType, promptId: null });
  };

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasMore || loading || loadError) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        void fetchPrompts(page + 1, true);
      }
    }, { rootMargin: "200px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchPrompts, hasMore, loading, loadError, page, prompts.length]);

  const renderCard = (prompt: Prompt) => (
    <PromptCard
      key={prompt.id}
      {...favoriteProps(prompt)}
      prompt={prompt}
      lang={lang}
      showLocalId={showLocalIds}
      onRemix={prompt.prompt_type === 'image' ? (text) => setStudioPrompt({ text, sourceId: prompt.id }) : undefined}
      onClick={() => { setSelectedPrompt(prompt); updateBrowseState({ promptId: prompt.id }); }}
    />
  );

  const zh = lang === 'zh';
  const heading = promptType === 'functional'
    ? (zh ? '功能提示词' : 'Functional Prompts')
    : edition === 'nas'
      ? (zh ? 'NAS 私有提示词库' : 'NAS Private Vault')
      : (zh ? '提示词图库' : 'Prompt Gallery');

  return (
    <div className="min-h-screen bg-[#182B30] text-[#D8D7D2] lg:flex">
      <NavigationRail
        edition={edition}
        lang={lang}
        promptType={promptType}
        totalCount={totalCount}
        favoritesCount={favorites.items.length}
        showLocalIds={showLocalIds}
        onToggleLocalIds={() => setShowLocalIds(v => !v)}
        onOpenBookmarks={() => setShowFavorites(true)}
        onOpenStudio={() => setStudioPrompt({ text: '' })}
      />

      <div className="min-w-0 flex-1 flex flex-col">
        <Header
          onGenerate={() => setStudioPrompt({ text: '' })}
          lang={lang}
          onLangChange={(lang) => updateBrowseState({ lang })}
          searchQuery={searchQuery}
          onSearchChange={(search) => updateBrowseState({ search }, 'replace')}
          promptType={promptType}
          onPromptTypeChange={handlePromptTypeChange}
          isHidden={isHeaderHidden}
          edition={edition}
        />

        {/* NAS Telemetry Ribbon */}
        {edition === 'nas' && (
          <div className="bg-[#112024]/90 border-b border-[#D8D7D2]/10">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-[11px] font-mono text-[#9EA6A3]">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-[#D8D7D2]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {zh ? `可见词条: ${totalCount}` : `Visible: ${totalCount}`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="w-3 h-3" />
                  {zh ? `图片挂载: ${editionInfo.mountPath} · 只读直出` : `Assets: ${editionInfo.mountPath} · Read-only`}
                </span>
                <span className="hidden sm:inline">
                  {zh ? '数据库: PostgreSQL 17 · 内网 PostgREST' : 'DB: PostgreSQL 17 · Local PostgREST'}
                </span>
              </div>
              <button
                type="button"
                aria-pressed={showLocalIds}
                onClick={() => setShowLocalIds(v => !v)}
                className="lg:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#164346] border border-[#D8D7D2]/15 text-[#D8D7D2]"
              >
                <Hash className="w-3 h-3" />
                <span>{showLocalIds ? '#ID ON' : '#ID OFF'}</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
          {/* Editorial Discovery Masthead */}
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#F4F3EF] tracking-tight">
                {heading}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#9EA6A3]">
                {promptType === 'image' ? t.exploreSubtitle : t.functionalSubtitle}
              </p>
            </div>

            <button
              type="button"
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[#D8D7D2]/15 bg-[#164346]/70 px-3 py-2 text-xs font-medium text-[#D8D7D2] hover:bg-[#1E5054]"
              onClick={() => setShowFavorites(true)}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{t.bookmarks} ({favorites.items.length})</span>
            </button>
          </div>

          {favorites.error && (
            <p role="status" className="mb-2 text-xs font-mono text-amber-300">
              {zh ? '浏览器无法保存收藏，本次仍可使用。' : 'Bookmarks are available for this visit only.'}
            </p>
          )}

          <CategoryFilter
            categories={categories}
            selectedCategory={selectedCategory}
            onCategorySelect={(category) => updateBrowseState({ category })}
            lang={lang}
          />

          <TagFilter
            tags={tags}
            selectedTag={selectedTag}
            onTagSelect={(tag) => updateBrowseState({ tag })}
            lang={lang}
          />

          {/* Results Count */}
          <div className="py-3 flex items-center justify-between">
            <span className="text-[12px] font-mono text-[#9EA6A3]">
              {loading && !prompts.length
                ? (zh ? '正在筛选…' : 'Filtering…')
                : loadError && !prompts.length
                  ? t.loadError
                  : t.promptCount.replace('{count}', totalCount.toString())}
            </span>
            {(searchQuery || selectedCategory || selectedTag) && (
              <button
                type="button"
                onClick={() => updateBrowseState({ search: '', category: null, tag: null })}
                className="text-xs font-medium text-[#F4F3EF] bg-[#7B241E]/50 hover:bg-[#9E291E] border border-[#9E291E]/60 rounded-lg px-2.5 py-1 transition-colors"
              >
                {t.clearFilters}
              </button>
            )}
          </div>

          {/* Prompts Grid */}
          {loading && prompts.length === 0 ? (
            <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-5">
              <PromptCardSkeletonList count={12} />
            </div>
          ) : prompts.length > 0 ? (
            <>
              <div key={queryKey} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 items-start">
                {columns === null ? prompts.map(renderCard) : columns.map((column, index) => (
                  <div key={index} data-prompt-column={index + 1}>
                    {column.map(renderCard)}
                  </div>
                ))}
              </div>

              {hasMore && (
                <div ref={loadMoreRef} className="flex justify-center py-10 text-sm font-mono text-[#9EA6A3]" aria-live="polite">
                  {loadError ? (
                    <button
                      onClick={() => { void fetchPrompts(page + 1, true); }}
                      className="px-5 py-2 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] text-[#F4F3EF] font-sans font-medium"
                    >
                      {t.retry}
                    </button>
                  ) : loading ? t.loading : null}
                </div>
              )}
            </>
          ) : loadError ? (
            <div role="alert" className="flex flex-col items-center gap-4 py-20 text-[#9EA6A3]">
              <p>{t.loadError}</p>
              <button
                onClick={() => { void fetchPrompts(1); }}
                className="px-5 py-2 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] text-[#F4F3EF] font-medium"
              >
                {t.retry}
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-4 py-20 text-[#9EA6A3]">
              <p className="text-lg text-[#D8D7D2]">{t.noResults}</p>
              <div className="flex flex-wrap gap-2">
                {([
                  { key: 'search', label: searchQuery },
                  { key: 'category', label: selectedCategory },
                  { key: 'tag', label: tags.find(t => t.slug === selectedTag)?.[lang === 'zh' ? 'name_zh' : 'name_en'] || selectedTag },
                ] as const).filter(f => f.label).map(f => (
                  <button
                    key={f.key}
                    className="rounded-lg border border-[#D8D7D2]/20 bg-[#164346] px-3 py-1.5 text-sm text-[#F4F3EF] hover:bg-[#1E5054]"
                    onClick={() => updateBrowseState(f.key === 'search' ? { search: '' } : { [f.key]: null })}
                  >
                    {zh ? '移除' : 'Remove'} {f.label} ×
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>

        <footer className="mt-auto py-6 bg-[#112024]/60 border-t border-[#D8D7D2]/10 pb-20 lg:pb-6">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono text-[#9EA6A3]">
            <span>{editionInfo.footerText}</span>
            <span>Abyssal Editorial</span>
          </div>
        </footer>
      </div>

      {/* Mobile Floating Bottom Dock */}
      <nav
        aria-label={zh ? '移动端快捷栏' : 'Mobile dock'}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#164346]/95 backdrop-blur-xl border-t border-[#D8D7D2]/15 px-4 py-2 flex items-center justify-around gap-2"
      >
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] text-[#D8D7D2] hover:bg-[#1E5054]"
        >
          <ArrowUp className="w-4 h-4" />
          <span>{zh ? '回到顶部' : 'Top'}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowFavorites(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] text-[#D8D7D2] hover:bg-[#1E5054]"
        >
          <Bookmark className="w-4 h-4" />
          <span>{zh ? `收藏 (${favorites.items.length})` : `Saved (${favorites.items.length})`}</span>
        </button>
        <button
          type="button"
          onClick={() => setStudioPrompt({ text: '' })}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9E291E] text-[#F4F3EF] text-xs font-medium shadow-md"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{zh ? '生图工作台' : 'Studio'}</span>
        </button>
      </nav>

      {showFavorites && (
        <FavoritesDialog
          items={favorites.items}
          lang={lang}
          remove={favorites.toggle}
          close={() => setShowFavorites(false)}
          open={id => { setShowFavorites(false); updateBrowseState({ promptId: id }); }}
        />
      )}

      {studioPrompt !== null && (
        <ImageStudio
          initialPrompt={studioPrompt.text}
          sourceId={studioPrompt.sourceId}
          lang={lang}
          edition={edition}
          onClose={() => setStudioPrompt(null)}
        />
      )}

      {selectedPrompt && studioPrompt === null && (
        <PromptModal
          {...favoriteProps(selectedPrompt)}
          onGenerate={text => setStudioPrompt({ text, sourceId: selectedPrompt.id })}
          prompt={selectedPrompt}
          lang={lang}
          edition={edition}
          onClose={() => { setSelectedPrompt(null); closePrompt(); }}
        />
      )}
    </div>
  );
}
