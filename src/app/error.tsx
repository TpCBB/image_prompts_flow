'use client';

export default function ErrorPage() {
  return (
    <main className="min-h-[80vh] bg-[#182B30] flex flex-col items-center justify-center gap-4 px-6 text-center">
      <div role="alert" className="rounded-2xl border border-[#D8D7D2]/15 bg-[#164346]/60 px-8 py-8 max-w-md">
        <h1 className="text-xl font-semibold text-[#F4F3EF]">提示词暂时加载失败</h1>
        <p className="mt-3 text-sm text-[#9EA6A3]">请检查网络后重试，你的筛选条件会保留。</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-6 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] px-6 py-2.5 text-sm font-medium text-[#F4F3EF] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D8D7D2]"
        >
          重新加载
        </button>
      </div>
    </main>
  );
}
