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
import Header from "@/components/Header";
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

const ImageStudio = dynamic(() => import("@/components/ImageStudio"), { ssr: false });

// Match Tailwind's responsive column breakpoints while keeping each card in its column.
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

// The server cannot know the viewport. Let CSS lay out the server snapshot.
function getServerColumnCount() { return null; }

interface PromptsContainerProps {
  initialPrompts: PromptsResult;
  initialTags: Tag[];
  initialCategories: string[];
  initialBrowseState?: BrowseState;
}

export default function PromptsContainer({
  initialPrompts,
  initialTags,
  initialCategories,
  initialBrowseState = DEFAULT_BROWSE_STATE,
}: PromptsContainerProps) {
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
  // Language changes only update presentation; they do not repeat requests.
  const messagesRef = useRef(t);
  messagesRef.current = t;

  const fetchPrompts = useCallback(
    async (pageNum: number, append = false) => {
      // Ignore retries belonging to an earlier filter and repeated load-more clicks.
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
    // Reset together so the new type is never requested with the old filters.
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
      onClick={() => { setSelectedPrompt(prompt); updateBrowseState({ promptId: prompt.id }); }}
    />
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-950">
      <Header
        onGenerate={() => setStudioPrompt({ text: '' })}
        lang={lang}
        onLangChange={(lang) => updateBrowseState({ lang })}
        searchQuery={searchQuery}
        onSearchChange={(search) => updateBrowseState({ search }, 'replace')}
        promptType={promptType}
        onPromptTypeChange={handlePromptTypeChange}
        isHidden={isHeaderHidden}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm"><p className="text-gray-500">{promptType === 'image' ? (lang === 'zh' ? '生成或编辑图像，例如证件照、海报。' : 'Generate or edit images, such as portraits and posters.') : (lang === 'zh' ? '完成文字、网页等任务，例如生成文字卡片报告。' : 'Complete text or web tasks, such as making a report.')}</p>
          <button className="rounded-lg border px-3 py-2" onClick={() => setShowFavorites(true)}>{lang==='zh'?'我的收藏':'My bookmarks'} ({favorites.items.length})</button></div>
        {favorites.error && <p role="status">{lang==='zh'?'浏览器无法保存收藏，本次仍可使用。':'Bookmarks are available for this visit only.'}</p>}
        {/* Category Filter */}
        <CategoryFilter
          categories={categories}
          selectedCategory={selectedCategory}
          onCategorySelect={(category) => updateBrowseState({ category })}
          lang={lang}
        />

        {/* Tag Filter */}
        <TagFilter
          tags={tags}
          selectedTag={selectedTag}
          onTagSelect={(tag) => updateBrowseState({ tag })}
          lang={lang}
        />

        {/* Results Count */}
        <div className="py-4 flex items-center justify-between">
          <span className="text-[13px] font-medium text-gray-500 dark:text-gray-400">
            {loading && !prompts.length ? (lang==='zh'?'正在筛选…':'Filtering…') : loadError && !prompts.length ? t.loadError : t.promptCount.replace('{count}', totalCount.toString())}
          </span>
          {(searchQuery || selectedCategory || selectedTag) && <button onClick={() => updateBrowseState({ search: '', category: null, tag: null })} className="text-sm font-medium text-blue-600 dark:text-blue-400 px-2 py-1">{t.clearFilters}</button>}
        </div>

        {/* Prompts Grid */}
        {loading && prompts.length === 0 ? (
          // 加载中显示骨架屏，体验更丝滑
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-5">
            <PromptCardSkeletonList count={12} />
          </div>
        ) : prompts.length > 0 ? (
          <>
            {/* Appending to each column keeps existing cards in place without page gaps. */}
            <div key={queryKey} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-5 items-start">
              {columns === null ? prompts.map(renderCard) : columns.map((column, index) => (
                <div key={index} data-prompt-column={index + 1}>
                  {column.map(renderCard)}
                </div>
              ))}
            </div>

            {hasMore && (
              <div ref={loadMoreRef} className="flex justify-center py-12 text-sm text-gray-500 dark:text-gray-400" aria-live="polite">
                {loadError ? (
                  <button onClick={() => { void fetchPrompts(page + 1, true); }} className="px-5 py-2 rounded-xl bg-gray-900 text-white dark:bg-white dark:text-gray-900">
                    {t.retry}
                  </button>
                ) : loading ? t.loading : null}
              </div>
            )}
          </>
        ) : loadError ? (
          <div role="alert" className="flex flex-col items-center gap-4 py-20 text-gray-500 dark:text-gray-400">
            <p>{t.loadError}</p>
            <button onClick={() => { void fetchPrompts(1); }} className="px-5 py-2 rounded-xl bg-gray-900 text-white dark:bg-white dark:text-gray-900">
              {t.retry}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-gray-500 dark:text-gray-400">
            <p className="text-lg">{t.noResults}</p>
            <div className="flex flex-wrap gap-2">{([{key:'search',label:searchQuery},{key:'category',label:selectedCategory},{key:'tag',label:tags.find(t=>t.slug===selectedTag)?.[lang==='zh'?'name_zh':'name_en'] || selectedTag}] as const).filter(f=>f.label).map(f=><button key={f.key} className="rounded-lg border px-3 py-2" onClick={()=>updateBrowseState(f.key==='search'?{search:''}:{[f.key]:null})}>{lang==='zh'?'移除':'Remove'} {f.label} ×</button>)}</div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 bg-white/50 dark:bg-gray-900/50 backdrop-blur-xl border-t border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-[13px] text-gray-400 dark:text-gray-500 font-medium">
            AI Image Prompts Library
          </p>
        </div>
      </footer>

      {showFavorites && <FavoritesDialog items={favorites.items} lang={lang} remove={favorites.toggle} close={()=>setShowFavorites(false)} open={id=>{setShowFavorites(false);updateBrowseState({promptId:id});}}/>}
      {/* Prompt Detail Modal */}
      {studioPrompt !== null && <ImageStudio initialPrompt={studioPrompt.text} sourceId={studioPrompt.sourceId} lang={lang} onClose={() => setStudioPrompt(null)} />}
      {selectedPrompt && studioPrompt === null && (
        <PromptModal
          {...favoriteProps(selectedPrompt)}
          onGenerate={text => setStudioPrompt({ text, sourceId: selectedPrompt.id })}
          prompt={selectedPrompt}
          lang={lang}
          onClose={() => { setSelectedPrompt(null); closePrompt(); }}
        />
      )}
    </div>
  );
}
