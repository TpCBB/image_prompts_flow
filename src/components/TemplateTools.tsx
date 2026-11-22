import type { Language } from '@/types';

export function ReferenceHint({ id, lang }: { id: number; lang: Language }) {
  const portrait = [1104, 153, 1086].includes(id);
  if (!portrait && id !== 1115) return null;
  return (
    <p className="my-2 text-xs font-medium text-blue-700 dark:text-blue-300">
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
          <label key={label} className="mt-2 block text-xs">
            {label}
            <input
              className="ml-2 rounded border px-2 py-1 dark:bg-gray-800"
              value={m[2]}
              onChange={(e) => change(text.replace(match, (_full, prefix) => prefix + e.target.value))}
            />
          </label>
        );
      })}
    </>
  );
}
