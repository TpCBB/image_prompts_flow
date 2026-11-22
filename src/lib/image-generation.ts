// Browser-only BYOK requests. Never forward credentials through the gallery API.
export const providers = {
  openai: { name: 'OpenAI', base: 'https://api.openai.com/v1' },
  gemini: { name: 'Gemini', base: 'https://generativelanguage.googleapis.com/v1beta' },
  seedream: { name: 'Seedream', base: 'https://ark.cn-beijing.volces.com/api/v3' },
  custom: { name: 'OpenAI compatible', base: '' },
};
export type Provider = keyof typeof providers;
export type ImageConfig = { provider: Provider; base: string; model: string; key: string };
export function preset(provider: Provider): ImageConfig {
  const { base } = providers[provider];
  return { provider, base, model: '', key: '' };
}

export function safeUrl(raw: string) {
  const url = new URL(raw);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.username || url.password || !(url.protocol === 'https:' || (loopback && url.protocol === 'http:'))) throw new Error('url');
  return url;
}
export function baseUrl(raw: string) {
  const url = safeUrl(raw);
  if (url.search || url.hash) throw new Error('url');
  return url.href.replace(/\/+$/, '');
}

const storageKey = 'gallery:image-api:v1';
export function readConfig(): ImageConfig {
  try {
    const c = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
    if (c && Object.hasOwn(providers, c.provider) && ['base','model','key'].every(k => typeof c[k] === 'string')) {
      return { ...preset(c.provider), base: baseUrl(c.base), model: c.model, key: c.key };
    }
  } catch { /* Private browsing or invalid stored preferences. */ }
  return preset('openai');
}
export function storeConfig(c: ImageConfig | null) {
  try {
    if (c) sessionStorage.setItem(storageKey, JSON.stringify(c));
    else sessionStorage.removeItem(storageKey);
    return true;
  } catch { return false; }
}
type Issue = 'model' | 'auth' | 'quota' | 'image' | 'policy' | 'rate' | 'endpoint' | 'request';
export class ImageRequestError extends Error {
  constructor(public code: 'http' | 'empty' | 'catalog', public status?: number, public issue?: Issue) { super(code); }
}
function authHeaders(c: ImageConfig): Record<string, string> {
  return c.provider === 'gemini' ? { 'x-goog-api-key': c.key } : { Authorization: `Bearer ${c.key}` };
}
const requestPolicy = { credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store' } as const;

async function checkResponse(res: Response) {
  if (res.ok) return;
  const data = await res.json().catch(() => null);
  const error = data?.error ?? data;
  // Classify in memory; messages can echo a credential, prompt, or uploaded data.
  const text = [error?.code, error?.status, error?.message, error?.type].filter(x => typeof x === 'string').join(' ').toLowerCase();
  const issue: Issue = /quota|billing|insufficient.balance/.test(text) ? 'quota'
    : /model.not.found|unknown.model|invalid.model|model.*(?:does not exist|not supported|not available)|unsupported.model/.test(text) || error?.param === 'model' ? 'model'
    : [401, 403].includes(res.status) || /api.key.invalid|invalid.api.key/.test(text) ? 'auth'
    : /content.policy|safety|moderation/.test(text) ? 'policy'
    : res.status === 429 ? 'rate'
    : [413, 415].includes(res.status) || /^(?:image(?:\[.*\])?|mask)$/.test(error?.param ?? '') || /invalid.image|unsupported.image|image.format|image size/.test(text) ? 'image'
    : [404, 405, 501].includes(res.status) ? 'endpoint' : 'request';
  throw new ImageRequestError('http', res.status, issue);
}

export function requestMessage(e: unknown, tr: (zh: string, en: string) => string, operation: 'list' | 'generate' | 'edit') {
  if (!(e instanceof ImageRequestError)) return tr('无法连接 API。请检查地址、网络和跨域（CORS）设置。', 'Cannot reach the API. Check the URL, network and CORS settings.');
  if (e.code === 'empty') return tr('服务商没有返回可显示的图片。', 'The provider did not return a displayable image.');
  if (e.code === 'catalog') return tr('无法读取模型目录。可按服务商提供的完整 ID 手动填写。', 'Cannot read the model catalog. Enter an exact model ID manually.');
  const hint = {
    model: tr('模型不存在、无访问权限或不支持此操作。请拉取图片模型并选择完整 ID。', 'Model unavailable for this key or operation. Fetch models and select the exact ID.'),
    auth: tr('请检查 API Key 及其访问权限。', 'Check your API key and its permissions.'),
    quota: tr('请检查服务商账户余额和额度。', 'Check your provider balance and quota.'),
    policy: tr('服务商内容审核未通过。请检查输入内容。', 'The provider rejected the content. Review your input.'),
    rate: tr('服务商限流，请稍后再试。', 'Provider rate limit reached. Try later.'),
    image: tr('服务商拒绝了图片参数。请检查图片格式、尺寸和大小。', 'Image parameter rejected. Check the image format, dimensions and size.'),
    endpoint: operation === 'list' ? tr('此地址未提供兼容的模型目录，可手动填写模型 ID。', 'No compatible model catalog at this URL. Enter the model ID manually.') : tr('请确认 Base URL 及服务商是否开放所需的图片接口。', 'Check the base URL and whether this image endpoint is enabled.'),
    request: operation === 'edit' ? tr('参考图请求失败。请核对完整模型 ID、图片编辑权限及图片要求；未自动重试。', 'Reference request failed. Check the exact model ID, edit access and image requirements. No automatic retry.') : tr('服务商请求失败。请检查 API 地址、模型和参数。', 'Provider request failed. Check the API URL, model and parameters.'),
  };
  return `HTTP ${e.status} · ${hint[e.issue ?? 'request']}`;
}

export async function listImageModels(c: ImageConfig, signal: AbortSignal) {
  const endpoint = baseUrl(c.base) + '/models';
  const gemini = c.provider === 'gemini';
  const ids: string[] = [];
  const tokens = new Set<string>();
  let token = '';
  do {
    const url = new URL(endpoint);
    if (gemini) url.searchParams.set('pageSize', '100');
    if (token) url.searchParams.set('pageToken', token);
    const res = await fetch(url.href, { ...requestPolicy, method: 'GET', headers: authHeaders(c), signal });
    await checkResponse(res);
    const json = await res.json().catch(() => null);
    const rows = gemini ? json?.models : json?.data;
    if (!Array.isArray(rows)) throw new ImageRequestError('catalog');
    for (const row of rows) {
      const id = gemini ? row?.name : row?.id;
      if (typeof id !== 'string' || !id.trim()) throw new ImageRequestError('catalog');
      ids.push(id);
    }
    token = gemini && typeof json.nextPageToken === 'string' ? json.nextPageToken : '';
    if (token && (tokens.has(token) || tokens.size >= 100)) throw new ImageRequestError('catalog');
    tokens.add(token);
  } while (token);
  return ids;
}
function dataImage(data: unknown, mime: unknown = 'image/png') {
  if (typeof data !== 'string' || !data || typeof mime !== 'string' || !/^image\/(png|jpeg|webp)$/i.test(mime)) return null;
  return `data:${mime};base64,${data}`;
}
export type ReferenceImage = { file: File; dataUrl: string };

export const MAX_REFERENCE_IMAGES = 6;

export async function generateImage(c: ImageConfig, prompt: string, signal: AbortSignal, references: readonly ReferenceImage[] = []): Promise<string> {
  if (references.length > MAX_REFERENCE_IMAGES) throw new RangeError('Too many reference images');
  const base = baseUrl(c.base);
  const gemini = c.provider === 'gemini';
  let endpoint = '/images/generations';
  const headers = authHeaders(c);
  let body: FormData | string;
  if (gemini) {
    endpoint = `/models/${encodeURIComponent(c.model.replace(/^models\//, ''))}:generateContent`;
    const parts = [{ text: prompt }, ...references.map(ref => ({ inlineData: { mimeType: ref.file.type, data: ref.dataUrl.split(',')[1] } }))];
    body = JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } });
  } else if (references.length && c.provider !== 'seedream') {
    endpoint = '/images/edits';
    body = new FormData();
    body.set('model', c.model); body.set('prompt', prompt); body.set('n', '1');
    for (const [index, { file }] of references.entries()) {
      const single = references.length === 1;
      body.append(single ? 'image' : 'image[]', file, `reference${single ? '' : `-${index + 1}`}.${file.type.split('/')[1]}`);
    }
  } else {
    body = JSON.stringify({ model: c.model, prompt, ...(c.provider === 'seedream' ? { size: '2K', response_format: 'b64_json', ...(references.length > 0 && { image: references.length === 1 ? references[0].dataUrl : references.map(ref => ref.dataUrl) }) } : { n: 1 }) });
  }
  if (typeof body === 'string') headers['Content-Type'] = 'application/json';
  const res = await fetch(base + endpoint, {
    ...requestPolicy, method: 'POST', signal, headers, body,
  });
  await checkResponse(res);
  const json = await res.json().catch(() => null);
  if (gemini) {
    for (const candidate of Array.isArray(json?.candidates) ? json.candidates : []) {
      for (const part of Array.isArray(candidate?.content?.parts) ? candidate.content.parts : []) {
        const image = part?.inlineData ?? part?.inline_data;
        const src = dataImage(image?.data, image?.mimeType ?? image?.mime_type);
        if (src) return src;
      }
    }
  } else {
    const image = json?.data?.[0];
    const src = dataImage(image?.b64_json);
    if (src) return src;
    if (typeof image?.url === 'string') {
      try { return safeUrl(image.url).href; } catch { /* Not a safe image URL. */ }
    }
  }
  throw new ImageRequestError('empty');
}
