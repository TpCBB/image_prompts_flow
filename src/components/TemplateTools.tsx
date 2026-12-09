import type { Language } from '@/types';

export function ReferenceHint({ id, lang }: { id: number; lang: Language }) {
  const portrait = [1104, 153, 1086].includes(id);
  if (!portrait && id !== 1115) return null;
  return (
    <p className="my-2 text-xs font-medium text-[#F4F3EF]/90 bg-[#7B241E]/35 border border-[#9E291E]/50 rounded-md px-2 py-1 inline-block">
      {lang === 'zh'
        ? portrait
          ? '建议上传人像参考图'
          : '建议上传待修复的原图'
        : portrait
          ? 'Recommended: upload a portrait reference'
          : 'Recommended: upload the original photo'}
    </p>
  );
}

/**
 * Render prompt text with {{variable}} or {slot} template placeholders highlighted.
 */
export function HighlightedPromptText({ text }: { text: string }) {
  const parts = text.split(/(\{\{[^}\n]+\}\}|\{[^}\n]{1,40}\})/g);
  return (
    <>
      {parts.map((part, index) => {
        const isToken =
          (part.startsWith('{{') && part.endsWith('}}')) ||
          (part.startsWith('{') && part.endsWith('}'));
        if (!isToken) return <span key={index}>{part}</span>;
        return (
          <mark
            key={index}
            className="mx-0.5 rounded bg-[#7B241E]/55 px-1.5 py-0.5 font-mono text-[0.9em] text-[#F4F3EF] border border-[#9E291E]/60"
          >
            {part}
          </mark>
        );
      })}
    </>
  );
}

// Edit only known placeholders in the current draft; never regenerate from the gallery's original text.
export function TemplateFields({
  id,
  lang,
  text,
  change,
}: {
  id: number;
  lang: Language;
  text: string;
  change: (s: string) => void;
}) {
  const zh = lang === 'zh';
  const fields =
    id === 1104
      ? [
          { label: zh ? '底色' : 'Background', match: /(1、)([^\n]*?)(?=\s*2、)/ },
          { label: zh ? '服装' : 'Clothing', match: /(2、)([^\n]*?)(?=\s*3、)/ },
        ]
      : id === 1063
        ? [{ label: zh ? '海报标题' : 'Poster title', match: /^(\{)([^}\n]*)(?=\})/ }]
        : [];
  return (
    <>
      {fields.map(({ label, match }) => {
        const m = text.match(match);
        if (!m) return null;
        return (
          <label key={label} className="mt-2.5 flex items-center gap-2 text-xs text-[#9EA6A3]">
            <span className="shrink-0 font-mono">{label}</span>
            <input
              className="min-w-0 flex-1 rounded-lg border border-[#D8D7D2]/20 bg-[#112024] px-2.5 py-1.5 text-xs text-[#F4F3EF] focus:outline-none focus:border-[#D8D7D2]/50"
              value={m[2]}
              onChange={(e) => change(text.replace(match, (_full, prefix) => prefix + e.target.value))}
            />
          </label>
        );
      })}
    </>
  );
}
