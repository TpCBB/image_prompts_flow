import { useEffect, useRef, useState } from 'react';
import type { Language } from '@/types';

// Do not trust the extension of a signed URL or the provider's Content-Type.
export function imageExtension(bytes: Uint8Array): string | null {
  const starts = (...values: number[]) => values.every((v, i) => bytes[i] === v);
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return 'png';
  if (starts(255, 216, 255)) return 'jpg';
  const ascii = String.fromCharCode(...bytes.slice(0, 12));
  if (ascii.startsWith('RIFF') && ascii.endsWith('WEBP')) return 'webp';
  if (/^GIF8[79]a/.test(ascii)) return 'gif';
  if (/^ftypavi[fs]/.test(ascii.slice(4))) return 'avif';
  return null;
}

export default function SaveOriginal({
  src,
  id,
  lang,
  onDownload,
}: {
  src: string;
  id: number;
  lang: Language;
  onDownload: () => void;
}) {
  const [state, setState] = useState<'idle' | 'pending' | 'fallback' | 'requested'>('idle');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const zh = lang === 'zh';

  async function save() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setState('pending');
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const res = await fetch(src, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const ext = imageExtension(new Uint8Array(await blob.slice(0, 12).arrayBuffer()));
      if (!ext) throw new Error();
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `generated-${id}.${ext}`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setState('requested');
      onDownload();
    } catch {
      setState('fallback');
    } finally {
      clearTimeout(timer);
      active.current = null;
    }
  }

  return (
    <div className="text-right text-xs">
      <button
        className="rounded-xl bg-[#9E291E] hover:bg-[#7B241E] px-4 py-2 font-semibold text-[#F4F3EF] whitespace-nowrap disabled:opacity-60 transition-colors"
        disabled={state === 'pending'}
        onClick={save}
      >
        {state === 'pending' ? (zh ? '准备中…' : 'Preparing…') : zh ? '保存原图' : 'Save original'}
      </button>
      {state === 'requested' && (
        <p role="status" className="mt-1 text-[#9EA6A3]">
          {zh ? '已请求下载，请检查浏览器下载记录。' : 'Download requested. Check your downloads.'}
        </p>
      )}
      {state === 'fallback' && (
        <div role="status" className="mt-1 text-[#9EA6A3]">
          {src.startsWith('data:') ? (
            zh ? (
              '无法下载，请在预览图上长按或右键保存。'
            ) : (
              'Long-press or right-click the preview to save.'
            )
          ) : (
            <>
              <a className="underline text-[#D8D7D2]" href={src} target="_blank" rel="noreferrer">
                {zh ? '打开原图' : 'Open original'}
              </a>{' '}
              ·{' '}
              {zh
                ? '手机长按图片保存，电脑右键另存为。'
                : 'Long-press on mobile or right-click to save on desktop.'}
            </>
          )}
        </div>
      )}
    </div>
  );
}
