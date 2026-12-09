'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  PenLine,
  SlidersHorizontal,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import {
  baseUrl,
  generateImage,
  requestMessage,
  preset,
  providers,
  readConfig,
  storeConfig,
  type ImageConfig,
  type Provider,
  type ReferenceImage,
} from '@/lib/image-generation';
import { useClipboard } from '@/hooks/useClipboard';
import { useStudioDraft, styles, finalPrompt } from '@/hooks/useStudioDraft';
import type { AppEdition } from '@/lib/edition';
import { ReferenceHint, TemplateFields } from './TemplateTools';
import SaveOriginal from './SaveOriginal';
import ImageModelTools from './ImageModelTools';
import StudioPromptPicker from './StudioPromptPicker';
import ReferenceImageInput from './ReferenceImageInput';
import type { Language } from '@/types';

const field =
  'mt-1.5 w-full rounded-xl border border-[#D8D7D2]/20 bg-[#112024] px-3 py-2 text-sm text-[#F4F3EF] placeholder:text-[#9EA6A3] focus:outline-none focus:border-[#D8D7D2]/50';
const panel = 'min-w-0 rounded-2xl border border-[#D8D7D2]/12 bg-[#164346]/65 p-4';
type Result = { id: number; src: string; prompt: string; model: string; downloadRequested: boolean };
const primary =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-[#9E291E] hover:bg-[#7B241E] px-4 py-2.5 text-sm font-semibold text-[#F4F3EF] whitespace-nowrap disabled:opacity-50 transition-colors';

export default function ImageStudio({
  initialPrompt,
  sourceId,
  lang,
  edition = 'online',
  onClose,
}: {
  initialPrompt: string;
  sourceId?: number;
  lang: Language;
  edition?: AppEdition;
  onClose: () => void;
}) {
  const tr = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const [config, setConfig] = useState(readConfig);
  const [draft, setDraft] = useState(config);
  const [connectionRevision, setConnectionRevision] = useState(0);
  const [settings, setSettings] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const editor = useStudioDraft(initialPrompt, sourceId, lang);
  const { prompt, style, hadRefs } = editor.draft;
  const text = finalPrompt(prompt, style, lang);
  const clipboard = useClipboard();
  const [references, setReferences] = useState<ReferenceImage[]>([]);
  const [reading, setReading] = useState(false);
  const [history, setHistory] = useState<Result[]>([]);
  const [selected, setSelected] = useState(0);
  const seq = useRef(0);
  const preview = useRef<HTMLElement>(null);
  const providerInput = useRef<HTMLSelectElement>(null);
  const result = history.find((item) => item.id === selected);
  const image = result?.src;
  useEffect(() => {
    if (settings) providerInput.current?.focus();
  }, [settings]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const active = useRef<AbortController | null>(null);
  const title = useId();
  const unsaved = history.some((item) => !item.downloadRequested);
  const lossMessage = tr(
    '尚有未下载的生成图片，离开后记录不会保留。继续吗？',
    'Some images have not been downloaded. Leaving clears the results. Continue?',
  );
  const close = () => {
    if (!unsaved || window.confirm(lossMessage)) onClose();
  };
  useDialogFocus(ref, close);
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  useEffect(() => () => {
    active.current?.abort();
    active.current = null;
  }, []);

  function save(e: React.FormEvent) {
    e.preventDefault();
    let base: string;
    try {
      base = baseUrl(draft.base);
    } catch {
      setError(
        tr(
          '请输入 HTTPS 地址，或本机的 HTTP 回环地址；不要包含密钥、查询参数或片段。',
          'Use HTTPS or local loopback HTTP, without credentials, query or fragment.',
        ),
      );
      return;
    }
    const next = { ...draft, base, model: draft.model.trim(), key: draft.key.trim() };
    if (!next.key || !next.model) {
      setError(tr('请填写模型和 API Key。', 'Enter a model and API key.'));
      return;
    }
    setNotice(
      storeConfig(next)
        ? ''
        : tr('浏览器存储不可用，设置仅在此窗口有效。', 'Storage is unavailable. Settings apply only to this dialog.'),
    );
    setConfig(next);
    setDraft(next);
    setSettings(false);
    setError('');
  }

  function clear() {
    setConnectionRevision((n) => n + 1);
    storeConfig(null);
    const next = preset('openai');
    setConfig(next);
    setDraft(next);
    setError('');
    setNotice('');
  }

  async function generate() {
    if (reading || active.current || !config.key || !prompt.trim()) return;
    const oldest = history[history.length - 1];
    if (
      history.length === 6 &&
      !oldest.downloadRequested &&
      !window.confirm(
        tr(
          '继续生成会移除最早一张尚未下载的图片。继续吗？',
          'Generating again will remove your oldest undownloaded image. Continue?',
        ),
      )
    )
      return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    setNotice('');
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 180_000);
    try {
      const src = await generateImage(config, text, controller.signal, references);
      if (!controller.signal.aborted) {
        const item = { id: ++seq.current, src, prompt: text, model: config.model, downloadRequested: false };
        setHistory((items) => [item, ...items].slice(0, 6));
        setSelected(item.id);
        if (window.innerWidth < 1024) preview.current?.scrollIntoView?.({ block: 'start' });
      }
    } catch (e) {
      if (active.current !== controller) return;
      if (controller.signal.aborted)
        setError(
          timedOut
            ? tr('请求超时。请先确认服务商任务状态，再决定是否重试。', 'Timed out. Check the provider before retrying.')
            : tr('已停止等待；服务商可能仍在生成。', 'Stopped waiting. The provider may still finish the request.'),
        );
      else setError(requestMessage(e, tr, references.length ? 'edit' : 'generate'));
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  function edit(change: Partial<ImageConfig>) {
    if ('base' in change || 'key' in change || 'provider' in change) setConnectionRevision((n) => n + 1);
    setDraft((d) => ({ ...d, ...change }));
    setError('');
  }
  const showSettings = () => {
    setDraft(config);
    setSettings(!settings);
    setError('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title}
      ref={ref}
      tabIndex={-1}
      className="fixed inset-0 z-[100] flex flex-col bg-[#182B30] text-[#D8D7D2]"
    >
      <header className="border-b border-[#D8D7D2]/12 bg-[#164346]">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#9E291E] text-[#F4F3EF]">
              <Sparkles size={16} />
            </span>
            <span className="hidden text-xs font-mono text-[#9EA6A3] sm:inline">AI Image Prompts</span>
            <ChevronRight size={14} className="hidden text-[#9EA6A3] sm:block" />
            <h2 id={title} className="font-serif text-base sm:text-lg font-semibold text-[#F4F3EF] truncate">
              {tr('提示词生图', 'Image studio')}
            </h2>
            <span
              className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border ${
                edition === 'nas'
                  ? 'bg-[#7B241E]/45 text-[#F4F3EF] border-[#9E291E]/60'
                  : 'bg-[#112024]/70 text-[#D8D7D2] border-[#D8D7D2]/20'
              }`}
            >
              {edition === 'nas' ? 'NAS' : 'ONLINE'}
            </span>
          </div>
          <button
            aria-label={tr('关闭生图窗口', 'Close studio')}
            onClick={close}
            className="flex items-center gap-1.5 rounded-xl bg-[#112024] border border-[#D8D7D2]/15 hover:bg-[#1E5054] px-3 py-2 text-xs font-medium text-[#D8D7D2] hover:text-[#F4F3EF] whitespace-nowrap transition-colors"
          >
            <ArrowLeft size={15} />
            {tr('返回图库', 'Back to gallery')}
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <div className="mx-auto grid max-w-[1600px] gap-3 p-3 sm:gap-4 sm:p-5 lg:h-full lg:grid-cols-[minmax(240px,0.95fr)_minmax(0,2.35fr)_minmax(265px,1.05fr)]">
          {/* Left Pane: Creative Brief & References */}
          <section aria-labelledby={`${title}-editor`} className="min-w-0 space-y-3 lg:overflow-y-auto pr-0.5">
            <div className={panel}>
              <h3 id={`${title}-editor`} className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#F4F3EF]">
                <PenLine size={16} className="text-[#9E291E]" />
                {tr('创作输入', 'Creative brief')}
              </h3>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#D8D7D2]" htmlFor={`${title}-text`}>
                  {tr('提示词', 'Prompt')}
                </label>
                <button
                  aria-haspopup="dialog"
                  onClick={() => setPickerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#112024] border border-[#D8D7D2]/20 px-2.5 py-1.5 text-xs font-medium text-[#D8D7D2] hover:bg-[#1E5054] hover:text-[#F4F3EF] whitespace-nowrap transition-colors"
                >
                  <BookOpen size={14} />
                  {tr('找提示词', 'Browse prompts')}
                </button>
              </div>
              <TemplateFields id={editor.draft.template} lang={lang} text={prompt} change={(prompt) => editor.patch({ prompt })} />
              <textarea
                id={`${title}-text`}
                className={`${field} min-h-24 resize-y leading-relaxed lg:min-h-48`}
                rows={4}
                placeholder={tr('描述主体、场景、光线和构图…', 'Describe the subject, setting, light and composition…')}
                value={prompt}
                onChange={(e) => editor.patch({ prompt: e.target.value })}
              />
              <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-[#D8D7D2]">
                <button
                  disabled={!text}
                  onClick={async () => {
                    if (!(await clipboard.copy(text)))
                      setError(tr('复制失败，请手动选择文本。', 'Copy failed. Select the text manually.'));
                  }}
                  className="hover:text-[#F4F3EF] underline decoration-[#D8D7D2]/30 underline-offset-4 disabled:opacity-40"
                >
                  {clipboard.copied ? tr('已复制!', 'Copied!') : tr('复制最终提示词', 'Copy final prompt')}
                </button>
                <button
                  onClick={() => {
                    editor.discard();
                    setReferences([]);
                  }}
                  className="text-[#9EA6A3] hover:text-[#F4F3EF]"
                >
                  {tr('丢弃草稿', 'Discard draft')}
                </button>
              </div>
              {editor.storageError && (
                <p role="status" className="mt-2 text-xs text-amber-300">
                  {tr('浏览器无法保存草稿，请先复制文字。', 'Draft storage unavailable. Copy your text before leaving.')}
                </p>
              )}
            </div>

            {hadRefs && references.length === 0 && (
              <p role="status" className="rounded-xl border border-amber-400/30 bg-[#112024] px-3 py-2 text-xs text-amber-200">
                {tr('参考图未保存在草稿中，请重新选择。', 'Please reselect your references; images are not stored in drafts.')}
              </p>
            )}
            <ReferenceHint id={editor.draft.template} lang={lang} />
            <ReferenceImageInput
              lang={lang}
              images={references}
              disabled={busy}
              onChange={(images) => {
                setReferences(images);
                editor.patch({ hadRefs: images.length > 0 });
              }}
              onReading={setReading}
            />
            <fieldset className={panel}>
              <legend className="sr-only">{tr('画面风格', 'Visual style')}</legend>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#F4F3EF]">
                <Layers size={16} className="text-[#9E291E]" />
                {tr('画面风格', 'Visual style')}
              </div>
              <div className="flex flex-wrap gap-2">
                {styles.map((item, i) => (
                  <button
                    key={item.en}
                    aria-pressed={style === i}
                    onClick={() => editor.patch({ style: i })}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                      style === i
                        ? 'bg-[#9E291E] text-[#F4F3EF] border-[#9E291E]'
                        : 'bg-[#112024]/80 text-[#9EA6A3] border-[#D8D7D2]/12 hover:bg-[#1E5054] hover:text-[#D8D7D2]'
                    }`}
                  >
                    {item[lang]}
                  </button>
                ))}
              </div>
            </fieldset>
          </section>

          {/* Center Pane: Darkroom Preview Stage */}
          <section ref={preview} aria-labelledby={`${title}-preview`} className={`${panel} flex min-h-64 flex-col gap-3 !p-3.5 lg:min-h-0`}>
            <div className="flex items-center justify-between gap-3 px-1">
              <h3 id={`${title}-preview`} className="flex items-center gap-2 text-sm font-semibold text-[#F4F3EF]">
                <ImageIcon size={16} className="text-[#9EA6A3]" />
                {tr('结果预览', 'Preview')}
              </h3>
              {result && (
                <SaveOriginal
                  key={result.id}
                  src={result.src}
                  id={result.id}
                  lang={lang}
                  onDownload={() =>
                    setHistory((items) =>
                      items.map((item) => (item.id === result.id ? { ...item, downloadRequested: true } : item)),
                    )
                  }
                />
              )}
            </div>
            <div className="studio-paper relative grid min-h-56 flex-1 place-items-center overflow-hidden rounded-xl border border-[#D8D7D2]/12 p-4">
              {image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Direct private result, never send through the site's optimizer. */}
                  <img
                    src={image}
                    alt={tr('生成结果', 'Generated image')}
                    referrerPolicy="no-referrer"
                    className="max-h-[65dvh] max-w-full rounded-lg object-contain lg:absolute lg:h-full lg:w-full lg:p-4"
                  />
                </>
              ) : (
                <div className="max-w-72 text-center">
                  <div aria-hidden="true" className="mb-5 flex items-center justify-center gap-3 text-[#D8D7D2]">
                    <span className="grid h-14 w-12 -rotate-6 place-items-center rounded-xl border border-[#D8D7D2]/20 bg-[#164346]">
                      <PenLine size={20} />
                    </span>
                    <ChevronRight size={16} className="text-[#9EA6A3]" />
                    <span className="grid h-16 w-14 rotate-6 place-items-center rounded-xl border border-[#9E291E]/60 bg-[#7B241E]/40 text-[#F4F3EF]">
                      <ImageIcon size={23} />
                    </span>
                  </div>
                  <p className="font-serif text-base font-semibold text-[#F4F3EF]">
                    {tr('你的画面将在这里呈现', 'Your image will appear here')}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#9EA6A3]">
                    {tr('写好提示词，点击「生成图片」开始创作。', 'Write a prompt, then select Generate image.')}
                  </p>
                </div>
              )}
              {busy && (
                <div
                  role="status"
                  className="absolute inset-0 grid place-content-center justify-items-center gap-2.5 bg-[#112024]/90 backdrop-blur-sm text-sm text-[#F4F3EF]"
                >
                  <Loader2 className="animate-spin text-[#9E291E]" />
                  {tr('正在等待模型返回图片…', 'Waiting for the model…')}
                </div>
              )}
            </div>
            {result && (
              <p title={result.prompt} className="truncate px-1 text-xs font-mono text-[#9EA6A3]">
                #{result.id} · {result.model} · {result.prompt}
              </p>
            )}
          </section>

          {/* Right Pane: API Settings, Filmstrip History & Generate CTA */}
          <aside className="flex min-w-0 flex-col gap-3 lg:min-h-0 lg:overflow-y-auto pl-0.5">
            <section className={panel}>
              <button
                disabled={busy}
                onClick={showSettings}
                aria-expanded={settings}
                className="flex w-full items-center justify-between gap-2 text-sm font-medium text-[#F4F3EF]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${config.key ? 'bg-emerald-400' : 'bg-[#9E291E]'}`} />
                  <span className="truncate font-mono text-xs">{config.key ? config.model : tr('尚未配置 API', 'No API configured')}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 rounded-lg bg-[#112024] border border-[#D8D7D2]/15 px-2.5 py-1 text-xs text-[#D8D7D2] hover:bg-[#1E5054]">
                  <SlidersHorizontal size={13} /> API {tr('设置', 'settings')}
                </span>
              </button>
              {settings && (
                <form onSubmit={save} className="mt-3 space-y-3 border-t border-[#D8D7D2]/12 pt-3 text-sm">
                  <label className="block text-xs font-medium text-[#D8D7D2]">
                    {tr('服务商', 'Provider')}
                    <select
                      ref={providerInput}
                      className={field}
                      value={draft.provider}
                      onChange={(e) => {
                        edit(preset(e.target.value as Provider));
                      }}
                    >
                      {Object.entries(providers).map(([id, p]) => (
                        <option key={id} value={id} className="bg-[#112024] text-[#F4F3EF]">
                          {id === 'custom' ? tr('自定义（OpenAI 兼容）', p.name) : p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-[#D8D7D2]">
                    Base URL
                    <input
                      required
                      type="url"
                      placeholder="http://127.0.0.1:8317/v1"
                      className={field}
                      value={draft.base}
                      onChange={(e) => edit({ base: e.target.value, key: '', model: '' })}
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#D8D7D2]">
                    API Key
                    <input
                      type="password"
                      autoComplete="off"
                      required
                      className={field}
                      value={draft.key}
                      onChange={(e) => edit({ key: e.target.value })}
                    />
                  </label>
                  <p className="text-[11px] leading-relaxed text-[#9EA6A3]">
                    {tr(
                      '密钥只保存在当前标签页的会话中。提示词和密钥会直接发送到上面的地址，请只填写信任的服务商。',
                      'The key stays in this tab’s session. Your prompt and key go directly to the address above. Use only a trusted provider.',
                    )}
                  </p>
                  <ImageModelTools key={connectionRevision} draft={draft} lang={lang} onModel={(model) => edit({ model })} />
                  {error && (
                    <p role="alert" className="text-xs text-red-300">
                      {error}
                    </p>
                  )}
                  <div className="flex items-center gap-3 pt-1">
                    <button className={primary}>{tr('保存设置', 'Save settings')}</button>
                    <button type="button" onClick={clear} className="text-xs text-[#9EA6A3] hover:text-[#F4F3EF]">
                      {tr('清除配置', 'Clear settings')}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Filmstrip Generation History */}
            <section className={panel}>
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F4F3EF]">
                  <History size={15} className="text-[#9EA6A3]" />
                  {tr('生成记录', 'Recent results')}
                </h3>
                {history.length > 0 && (
                  <button
                    className="text-xs text-[#9EA6A3] hover:text-[#F4F3EF]"
                    onClick={() => {
                      if (!unsaved || window.confirm(lossMessage)) {
                        setHistory([]);
                        setSelected(0);
                      }
                    }}
                  >
                    {tr('清空', 'Clear')}
                  </button>
                )}
              </div>
              {history.length ? (
                <ul className="mt-2.5 space-y-1.5">
                  {history.map((item) => (
                    <li key={item.id}>
                      <button
                        aria-pressed={item.id === selected}
                        onClick={() => {
                          setSelected(item.id);
                          if (window.innerWidth < 1024) preview.current?.scrollIntoView?.({ block: 'start' });
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left text-xs transition-colors ${
                          item.id === selected
                            ? 'bg-[#112024] border-[#9E291E] text-[#F4F3EF]'
                            : 'bg-[#112024]/50 border-[#D8D7D2]/10 text-[#D8D7D2] hover:bg-[#1E5054]/50'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- Session thumbnail. */}
                        <img src={item.src} alt="" className="h-8 w-8 shrink-0 rounded object-cover bg-[#182B30]" />
                        <span className="font-mono text-[11px] text-[#9EA6A3]">#{item.id}</span>
                        <span className="flex-1 truncate">{item.prompt}</span>
                        {!item.downloadRequested && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9E291E]" title={tr('未下载', 'Unsaved')} />}
                        {item.id === selected && <Check size={13} className="text-[#9E291E] shrink-0" />}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-[#9EA6A3]">
                  {tr('本次创作还没有生成记录。', 'No images generated in this session.')}
                </p>
              )}
            </section>

            {/* Primary Generate Card */}
            <div className={`${panel} space-y-3 lg:mt-auto`}>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F3EF]">
                <WandSparkles size={16} className="text-[#9E291E]" />
                {references.length
                  ? tr(`结合 ${references.length} 张参考图生成 1 张`, `Generate with ${references.length} reference(s)`)
                  : tr('生成 1 张图片', 'Generate one image')}
              </div>
              <p className="text-xs leading-relaxed text-[#9EA6A3]">
                {tr('使用你的 API 额度，结果不会发布到图库。', 'Uses your API quota. Results stay out of the gallery.')}
              </p>
              {notice && (
                <p role="status" className="text-xs text-amber-200">
                  {notice}
                </p>
              )}
              {!settings && error && (
                <p role="alert" className="text-xs text-red-300">
                  {error}
                </p>
              )}
              {!config.key && !settings ? (
                <button className={`${primary} w-full`} onClick={showSettings}>
                  {tr('配置 API 开始创作', 'Set up API to begin')}
                </button>
              ) : (
                <button
                  className={`${primary} w-full`}
                  disabled={reading || busy || settings || !prompt.trim() || !config.key}
                  onClick={generate}
                >
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  {busy ? tr('生成中…', 'Generating…') : tr('生成图片', 'Generate image')}
                </button>
              )}
              {busy && (
                <button className="w-full text-xs text-[#9EA6A3] hover:text-[#F4F3EF]" onClick={() => active.current?.abort()}>
                  {tr('取消等待', 'Stop waiting')}
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
      {pickerOpen && (
        <StudioPromptPicker
          lang={lang}
          replacing={!!prompt.trim()}
          onClose={() => setPickerOpen(false)}
          onUse={(text, template) => {
            editor.patch({ prompt: text, template });
            setPickerOpen(false);
          }}
        />
      )}
    </div>
  );
}
