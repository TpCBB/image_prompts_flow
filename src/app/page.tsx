import { Suspense } from 'react';
import PromptsContainerWrapper from '@/components/PromptsContainerWrapper';
import { fetchPrompts, fetchTags, fetchCategories } from '@/lib/data';
import Loading from './loading';
import { parseBrowseState } from '@/lib/browse-state';
import { resolveAppEdition } from '@/lib/edition';

// Failed renders must not become a cached "empty library". Data caches still
// coalesce successful reads, and middleware protects every page request.
export const dynamic = 'force-dynamic';

type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

async function PromptLibrary({ searchParams }: { searchParams: PageSearchParams }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) if (typeof value === 'string') params.set(key, value);
  const state = parseBrowseState(params);
  const edition = resolveAppEdition();
  const filters = {
    page: 1,
    limit: 24,
    prompt_type: state.promptType,
    search: state.search.trim(),
    category: state.category || '',
    tag: state.tag || '',
  };

  // 服务端并行获取初始数据，传入 prompt_type 确保数据一致
  const [promptsResult, tags, categories] = await Promise.all([
    fetchPrompts(filters),
    fetchTags(state.promptType),
    fetchCategories(state.promptType),
  ]);

  return (
    <PromptsContainerWrapper
      initialPrompts={promptsResult}
      initialTags={tags}
      initialCategories={categories}
      initialBrowseState={state}
      edition={edition}
    />
  );
}

export default function Home({ searchParams }: { searchParams: PageSearchParams }) {
  return <Suspense fallback={<Loading />}><PromptLibrary searchParams={searchParams} /></Suspense>;
}
