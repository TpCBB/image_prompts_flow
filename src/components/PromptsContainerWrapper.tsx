'use client';

import React from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import PromptsContainer from '@/components/PromptsContainer';
import { Prompt, Tag } from '@/types';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import type { BrowseState } from '@/lib/browse-state';
import type { AppEdition } from '@/lib/edition';

interface PromptsContainerWrapperProps {
  initialPrompts: {
    data: Prompt[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasMore: boolean;
    };
  };
  initialTags: Tag[];
  initialCategories: string[];
  initialBrowseState?: BrowseState;
  edition?: AppEdition;
}

function ErrorFallback({ onReset }: { onReset?: () => void }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 bg-[#182B30] text-[#D8D7D2]">
      <div className="w-16 h-16 rounded-full bg-[#7B241E]/30 border border-[#9E291E]/50 flex items-center justify-center mb-6">
        <AlertTriangle className="w-8 h-8 text-[#F4F3EF]" />
      </div>
      <h2 className="text-xl font-semibold text-[#F4F3EF] mb-3">
        页面加载出错
      </h2>
      <p className="text-[#9EA6A3] text-center mb-6 max-w-md">
        抱歉，加载提示词时发生了错误。请尝试刷新页面或稍后再试。
      </p>
      <button
        onClick={() => {
          onReset?.();
          window.location.reload();
        }}
        className="flex items-center gap-2 px-6 py-3 rounded-xl
                  text-sm font-medium text-[#F4F3EF]
                  bg-[#9E291E] hover:bg-[#7B241E]
                  active:scale-[0.97] transition-all duration-200"
      >
        <RefreshCw className="w-4 h-4" />
        刷新页面
      </button>
    </div>
  );
}

export default function PromptsContainerWrapper({
  initialPrompts,
  initialTags,
  initialCategories,
  initialBrowseState,
  edition,
}: PromptsContainerWrapperProps) {
  const handleError = (error: Error, errorInfo: React.ErrorInfo) => {
    console.error('PromptsContainer Error:', error);
    console.error('Error Info:', errorInfo);
  };

  return (
    <ErrorBoundary
      fallback={<ErrorFallback />}
      onError={handleError}
    >
      <PromptsContainer
        initialPrompts={initialPrompts}
        initialTags={initialTags}
        initialCategories={initialCategories}
        initialBrowseState={initialBrowseState}
        edition={edition}
      />
    </ErrorBoundary>
  );
}
