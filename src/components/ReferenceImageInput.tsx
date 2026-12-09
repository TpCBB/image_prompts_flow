'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { MAX_REFERENCE_IMAGES as max, type ReferenceImage } from '@/lib/image-generation';
import type { Language } from '@/types';

const types = ['image/png', 'image/jpeg', 'image/webp'];
const byteLimit = 8 * 1024 * 1024;

type Props = {
  lang: Language;
  images: ReferenceImage[];
  disabled: boolean;
  onChange: (images: ReferenceImage[]) => void;
  onReading: (reading: boolean) => void;
};

export default function ReferenceImageInput({ lang, images, disabled, onChange, onReading }: Props) {
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const input = useRef<HTMLInputElement>(null);
  const job = useRef<AbortController | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => { job.current?.abort(); }, []);

  async function select(list: FileList | null) {
    if (!list?.length || disabled || job.current) return;
    const files = Array.from(list);
    if (images.length + files.length > max) {
      setError(tr(`最多添加 ${max} 张参考图，本次未添加。`, `Up to ${max} references. No files added.`));
      return;
    }
    for (const file of files) {
      if (!types.includes(file.type) || !file.size || file.size > byteLimit) {
        setError(tr(`${file.name} 不符合要求：须为 PNG、JPEG 或 WebP，每张不超过 8 MB。本次未添加。`, `${file.name}: use PNG, JPEG or WebP up to 8 MB each. No files added.`));
        return;
      }
    }
    const controller = new AbortController();
    job.current = controller;
    setError('');
    setReading(true);
    onReading(true);
    try {
      const next = [...images];
      for (const file of files) {
        const reader = new FileReader();
        const abort = () => reader.abort();
        controller.signal.addEventListener('abort', abort);
        let dataUrl: string;
        try {
          dataUrl = await new Promise<string>((resolve, reject) => {
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reader.onabort = reject;
            reader.readAsDataURL(file);
          });
        } finally {
          controller.signal.removeEventListener('abort', abort);
        }
        if (controller.signal.aborted) return;
        const preview = new Image();
        preview.src = dataUrl;
        await preview.decode();
        if (controller.signal.aborted) return;
        next.push({ file, dataUrl });
      }
      onChange(next);
    } catch {
      if (!controller.signal.aborted) setError(tr('图片无法读取，本次未添加。', 'Could not read the images. No files added.'));
    } finally {
      if (!controller.signal.aborted) {
        job.current = null;
        setReading(false);
        onReading(false);
      }
    }
  }

  return (
    <section
      className="space-y-2.5 rounded-2xl border border-[#D8D7D2]/12 bg-[#164346]/65 p-4"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void select(e.dataTransfer.files);
      }}
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F4F3EF]">
        <ImagePlus size={16} className="text-[#9E291E]" />
        {tr('参考图', 'References')}{' '}
        <span className="text-xs font-mono font-normal text-[#9EA6A3]">
          {images.length}/{max} · {tr('可选', 'Optional')}
        </span>
      </h3>
      <input
        hidden
        multiple
        ref={input}
        type="file"
        accept={types.join(',')}
        disabled={disabled || reading || images.length === max}
        aria-label={tr('选择参考图', 'Select references')}
        onChange={(e) => {
          void select(e.target.files);
          e.target.value = '';
        }}
      />
      {images.map(({ file, dataUrl }, index) => (
        <div key={index} className="flex items-center gap-2.5 rounded-xl bg-[#112024] border border-[#D8D7D2]/12 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- Local preview only. */}
          <img src={dataUrl} alt={tr(`参考图 ${index + 1}`, `Reference ${index + 1}`)} className="h-12 w-12 shrink-0 rounded-lg object-contain bg-[#182B30]" />
          <span className="min-w-0 flex-1 truncate text-xs text-[#D8D7D2] font-mono">
            {index + 1}. {file.name}
          </span>
          <button
            type="button"
            disabled={disabled || reading}
            aria-label={tr(`移除参考图 ${index + 1}`, `Remove reference ${index + 1}`)}
            onClick={() => {
              onChange(images.filter((_, i) => i !== index));
              setError('');
            }}
            className="p-1.5 rounded-lg text-[#9EA6A3] hover:text-[#F4F3EF] hover:bg-[#7B241E]/50"
          >
            <X size={15} />
          </button>
        </div>
      ))}
      {images.length < max && (
        <button
          type="button"
          disabled={disabled || reading}
          onClick={() => input.current?.click()}
          className="w-full rounded-xl border border-dashed border-[#D8D7D2]/25 bg-[#112024]/70 hover:bg-[#112024] hover:border-[#D8D7D2]/45 p-3 text-xs text-[#D8D7D2] transition-colors"
        >
          {reading ? tr('读取中…', 'Reading…') : tr('选择或拖入参考图', 'Choose or drop references')}
        </button>
      )}
      <p className="text-[11px] text-[#9EA6A3]">
        {tr('每张不超过 8 MB，支持 PNG、JPEG、WebP。仅在生成时发送。', 'PNG, JPEG or WebP, up to 8 MB each. Sent only when generating.')}
      </p>
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
    </section>
  );
}
