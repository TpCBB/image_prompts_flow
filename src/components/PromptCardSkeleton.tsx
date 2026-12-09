"use client";

export default function PromptCardSkeleton() {
  return (
    <div className="bg-[#164346]/40 rounded-xl overflow-hidden border border-[#D8D7D2]/12 break-inside-avoid mb-5">
      <div className="relative overflow-hidden bg-[#112024] min-h-[160px] animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-[#1E5054]/60 rounded animate-pulse w-3/4" />
        <div className="space-y-2">
          <div className="h-3 bg-[#112024] rounded animate-pulse" />
          <div className="h-3 bg-[#112024] rounded animate-pulse w-5/6" />
        </div>
        <div className="h-3 bg-[#112024] rounded animate-pulse w-1/4" />
        <div className="flex gap-2 pt-1">
          <div className="flex-1 h-9 bg-[#112024] rounded-lg animate-pulse" />
          <div className="w-9 h-9 bg-[#112024] rounded-lg animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function PromptCardSkeletonList({ count = 12 }: { count?: number }) {
  const heights = [160, 200, 180, 220, 190, 170, 210, 185, 195, 175, 205, 215];

  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-[#164346]/40 rounded-xl overflow-hidden border border-[#D8D7D2]/12 break-inside-avoid mb-5"
        >
          <div
            className="bg-[#112024] animate-pulse"
            style={{ height: heights[i % heights.length] }}
          />
          <div className="p-4 space-y-3">
            <div className="h-4 bg-[#1E5054]/60 rounded animate-pulse w-3/4" />
            <div className="space-y-2">
              <div className="h-3 bg-[#112024] rounded animate-pulse" />
              <div className="h-3 bg-[#112024] rounded animate-pulse w-5/6" />
            </div>
            <div className="h-3 bg-[#112024] rounded animate-pulse w-1/4" />
            <div className="flex gap-2 pt-1">
              <div className="flex-1 h-9 bg-[#112024] rounded-lg animate-pulse" />
              <div className="w-9 h-9 bg-[#112024] rounded-lg animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}
