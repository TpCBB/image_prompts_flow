'use client';

import { useEffect, useRef, useState } from 'react';
import { baseUrl, generateImage, listImageModels, requestMessage, type ImageConfig } from '@/lib/image-generation';
import type { Language } from '@/types';

type Catalog = Awaited<ReturnType<typeof listImageModels>>;
type Action = 'list' | 'generate';

const inputClass =
  'mt-1.5 w-full rounded-xl border border-[#D8D7D2]/20 bg-[#112024] px-3 py-2 text-xs text-[#F4F3EF] placeholder:text-[#9EA6A3] focus:outline-none focus:border-[#D8D7D2]/50';

// The parent remounts these controls when credentials or destination change.
export default function ImageModelTools({
  draft,
  lang,
  onModel,
}: {
  draft: ImageConfig;
  lang: Language;
  onModel: (id: string) => void;
}) {
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState('');
  const [sample, setSample] = useState<{ src: string; model: string } | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => { active.current?.abort(); active.current = null; }, []);

  async function run(kind: Action) {
    if (active.current) return;
    const c = { ...draft, key: draft.key.trim(), model: draft.model.trim() };
    setError('');
    try {
      c.base = baseUrl(c.base);
    } catch {
      setError(tr('请填写有效的 HTTPS 或本机回环地址。', 'Enter a valid HTTPS or loopback URL.'));
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setAction(kind);
    if (kind === 'generate') setSample(null);
    const timer = setTimeout(() => controller.abort(), kind === 'list' ? 20000 : 180000);
    try {
      if (kind === 'list') {
        const result = await listImageModels(c, controller.signal);
        if (!controller.signal.aborted) {
          setCatalog(result);
          if (!result.includes(c.model)) onModel('');
        }
      } else {
        const src = await generateImage(c, 'A single blue circle on a plain white background.', controller.signal);
        if (!controller.signal.aborted) setSample({ src, model: c.model });
      }
    } catch (e) {
      if (active.current === controller) {
        setError(controller.signal.aborted ? tr('请求超时，未自动重试。', 'Request timed out. No automatic retry.') : requestMessage(e, tr, kind));
      }
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setAction(null);
      }
    }
  }

  const ready = !!draft.key.trim() && !!draft.base.trim() && !action;
  return (
    <div className="space-y-2.5 text-xs">
      <label className="block text-xs font-medium text-[#D8D7D2]">
        {tr('图片模型', 'Image model')}
        {catalog === null ? (
          <input
            required
            className={inputClass}
            value={draft.model}
            disabled={!!action}
            placeholder={tr('拉取模型，或手动填写 ID', 'Fetch models or enter an ID')}
            onChange={(e) => onModel(e.target.value)}
          />
        ) : (
          <select
            required
            value={draft.model}
            disabled={!!action || !catalog.length}
            className={inputClass}
            onChange={(e) => onModel(e.target.value)}
          >
            <option disabled value="">
              {tr('请选择模型', 'Select a model')}
            </option>
            {catalog.map((id, index) => (
              <option key={index} value={id}>
                {id}
              </option>
            ))}
          </select>
        )}
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!ready}
          onClick={() => run('list')}
          className="rounded-lg bg-[#112024] border border-[#D8D7D2]/20 px-2.5 py-1.5 text-[#D8D7D2] hover:bg-[#1E5054] disabled:opacity-50"
        >
          {action === 'list' ? tr('拉取中…', 'Fetching…') : tr('测试连接并拉取模型', 'Test connection & fetch models')}
        </button>
        <button
          type="button"
          disabled={!ready || !draft.model.trim()}
          onClick={() => run('generate')}
          className="rounded-lg bg-[#112024] border border-[#D8D7D2]/20 px-2.5 py-1.5 text-[#D8D7D2] hover:bg-[#1E5054] disabled:opacity-50"
        >
          {action === 'generate' ? tr('测试出图中…', 'Testing…') : tr('测试出图（1 张，可能计费）', 'Test image (1, may incur charges)')}
        </button>
      </div>
      <p className="text-[11px] text-[#9EA6A3]">
        {tr('拉取只读取模型目录；测试出图用固定提示词，不发送你的提示词或参考图。', 'Fetching only reads the catalog. The image test uses a fixed prompt, not your prompt or reference.')}
      </p>
      {catalog !== null && (
        <p role="status" className="text-[#D8D7D2] font-mono">
          {tr(`接口返回 ${catalog.length} 个模型。`, `The API returned ${catalog.length} models.`)}
        </p>
      )}
      {sample && (
        <figure className="space-y-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- Private provider test result. */}
          <img className="h-20 w-20 rounded-lg border border-[#D8D7D2]/20 object-contain bg-[#112024]" src={sample.src} referrerPolicy="no-referrer" alt={tr('测试结果', 'Test result')} />
          <figcaption role="status" className="text-[#D8D7D2]">
            {sample.model} · {tr('文生图成功，未测试参考图编辑。', 'Text-to-image succeeded. Reference editing was not tested.')}
          </figcaption>
        </figure>
      )}
      {error && <p role="alert" className="text-red-300">{error}</p>}
    </div>
  );
}
