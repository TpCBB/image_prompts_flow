import { afterEach, describe, expect, it, vi } from 'vitest';
import { baseUrl, generateImage, listImageModels, preset, readConfig, storeConfig } from '@/lib/image-generation';

const signal = new AbortController().signal;
const cfg = { ...preset('custom'), model: 'mock-image', key: 'test-only', base: 'http://127.0.0.1:8317/v1/' };
afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear(); });
function reply(data: unknown, status = 200) {
  const mock = vi.fn().mockResolvedValue(Response.json(data, { status }));
  vi.stubGlobal('fetch', mock); return mock;
}
describe('browser image generation', () => {
  it('posts only text, model and count to the selected compatible API', async () => {
    const fetch = reply({ data: [{ b64_json: 'AAAA' }] });
    expect(await generateImage(cfg, 'cat', signal)).toBe('data:image/png;base64,AAAA');
    const [url, init] = fetch.mock.calls[0]; expect(url).toBe('http://127.0.0.1:8317/v1/images/generations');
    expect(init.headers.Authorization).toBe('Bearer test-only'); expect(init.redirect).toBe('error'); expect(init.signal).toBe(signal);
    expect(JSON.parse(init.body)).toEqual({ prompt: 'cat', model: 'mock-image', n: 1 });
  });
  it('uses native Gemini parts and authentication', async () => {
    const fetch = reply({ candidates: [{ content: { parts: [{ text: 'description' }, { inlineData: { mimeType: 'image/jpeg', data: 'AAAA' } }] } }] });
    expect(await generateImage({ ...preset('gemini'), key: 'test-only' }, 'cat', signal)).toBe('data:image/jpeg;base64,AAAA');
    expect(fetch.mock.calls[0][0]).toMatch(/:generateContent$/); expect(fetch.mock.calls[0][1].headers['x-goog-api-key']).toBe('test-only');
  });
  it('accepts Seedream URL results, rejects unsafe URLs and empty results', async () => {
    const fetch = reply({ data: [{ url: 'https://cdn.example/image' }] });
    expect(await generateImage(preset('seedream'), 'cat', signal)).toBe('https://cdn.example/image');
    expect(JSON.parse(fetch.mock.calls[0][1].body).size).toBe('2K');
    for (const value of [{ data: [{ url: 'javascript:alert(1)' }] }, {}]) {
      reply(value); await expect(generateImage(cfg, 'cat', signal)).rejects.toMatchObject({ code: 'empty' });
    }
  });
  it('does not expose raw upstream errors or retry billable calls', async () => {
    const fetch = reply({ error: 'test-only' }, 401);
    await expect(generateImage(cfg, 'cat', signal)).rejects.toMatchObject({ status: 401, message: 'http' }); expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('rejects insecure remote destinations and URL credentials', () => {
    for (const raw of ['http://example.com','https://me:key@example.com','https://example.com/?key=secret','file:///tmp/img']) expect(() => baseUrl(raw)).toThrow();
  });
  it('stores settings in the tab session and can forget them', () => {
    expect(storeConfig(cfg)).toBe(true); expect(readConfig().key).toBe(cfg.key); expect(localStorage.length).toBe(0);
    storeConfig(null); expect(readConfig().key).toBe('');
  });
});

const reference = { file: new File(['cat'], 'private-name.jpg', { type: 'image/jpeg' }), dataUrl: 'data:image/jpeg;base64,Y2F0' };
describe('optional image input', () => {
  it.each(['openai', 'custom'] as const)('uses one multipart edit request for %s', async provider => {
    const fetch = reply({ data: [{ b64_json: 'AAAA' }] });
    await generateImage({ ...cfg, provider }, 'edit me', signal, [reference]);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]; expect(url).toMatch(/\/images\/edits$/);
    expect(init.body.get('image').size).toBe(3); expect(init.body.get('image').name).toBe('reference.jpeg');
    expect(init.body.get('prompt')).toBe('edit me'); expect(init.headers['Content-Type']).toBeUndefined();
  });
  it.each(['gemini','seedream'] as const)('embeds the image in %s JSON', async provider => {
    const fetch = reply(provider === 'gemini' ? { candidates: [{ content: { parts: [{ inlineData: { data: 'AAAA' } }] } }] } : { data: [{ b64_json:'AAAA' }] });
    await generateImage(preset(provider), 'cat', signal, [reference]);
    const body = JSON.parse(fetch.mock.calls[0][1].body);
    if (provider === 'gemini') expect(body.contents[0].parts).toEqual([{text:'cat'}, {inlineData:{ mimeType:'image/jpeg', data:'Y2F0' }}]);
    else expect(body.image).toBe(reference.dataUrl);
  });
  it('never silently retries as text only when edits are unsupported', async () => {
    const fetch = reply({}, 405); await expect(generateImage(cfg, 'cat', signal, [reference])).rejects.toMatchObject({status:405});expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('model catalog and diagnostics', () => {
  it('lists using only credentials, preserves API order, duplicate rows and opaque aliases', async () => {
    const fetch = reply({ data: [{ id: 'custom-alias' }, { id: 'gpt-image-2' }, { id: 'gpt-image-2' }] });
    expect(await listImageModels(cfg, signal)).toEqual(['custom-alias', 'gpt-image-2', 'gpt-image-2']);
    expect(fetch.mock.calls[0]).toEqual(['http://127.0.0.1:8317/v1/models', expect.objectContaining({ method: 'GET', redirect: 'error', credentials: 'omit', signal, headers: { Authorization: 'Bearer test-only' } })]);
    expect(fetch.mock.calls[0][1]).not.toHaveProperty('body');
  });
  it('reads Gemini pages using native auth without altering resource names or filtering methods', async () => {
    const fetch = reply({models: [{name: 'models/gemini-image', supportedGenerationMethods: ['embedContent']}]});
    fetch.mockResolvedValueOnce(Response.json({models: [], nextPageToken: 'p+2'}));
    expect((await listImageModels({...preset('gemini'), key: 'test-only'}, signal))).toEqual(['models/gemini-image']);
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('pageToken')).toBe('p+2');
    expect(fetch.mock.calls[0][1].headers).toEqual({'x-goog-api-key': 'test-only'});
  });
  it('does not report a malformed catalog as a successful connection', async () => {
    reply({}); await expect(listImageModels(cfg, signal)).rejects.toMatchObject({ code: 'catalog' });
  });
  it.each([
    [{ code: 'model_not_found', message: cfg.key }, 'model'],
    [{ code: 'invalid_image_format' }, 'image'],
    [{ code: 'insufficient_quota' }, 'quota'],
    [{ message: 'unexpected' }, 'request'],
  ])('classifies provider errors without exposing their text', async (error, issue) => {
    const fetch = reply({error}, 400);
    await expect(generateImage(cfg, 'cat', signal, [reference])).rejects.toMatchObject({status: 400, issue, message: 'http'});
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('multiple references in a single request', () => {
  const six = Array.from({ length: 6 }, (_, i) => ({file: new File([String(i)], `${i}.png`, {type:'image/png'}), dataUrl: `data:image/png;base64,${btoa(String(i))}`}));
  it.each(['openai', 'custom', 'gemini', 'seedream'] as const)('sends all six in order using %s', async provider => {
    const fetch = reply(provider === 'gemini' ? {candidates:[{content:{parts:[{inlineData:{data:'AA=='}}]}}]} : {data:[{b64_json:'AA=='}]});
    await generateImage({...cfg, provider, model: provider === 'gemini' ? 'models/test' : 'test'}, 'cat', signal, six);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, {body}] = fetch.mock.calls[0];
    if (provider === 'gemini') {
      expect(url).toMatch(/\/models\/test:generateContent$/);
      expect(JSON.parse(body).contents[0].parts.slice(1)).toEqual(six.map(r => ({inlineData:{mimeType:'image/png',data:r.dataUrl.split(',')[1]}})));
    } else if (provider === 'seedream') expect(JSON.parse(body).image).toEqual(six.map(r => r.dataUrl));
    else expect(body.getAll('image[]').map((f: File) => f.name)).toEqual(six.map((_,i) => `reference-${i+1}.png`));
  });
  it('rejects seven before contacting the API', async () => {
    const fetch = reply({}); await expect(generateImage(cfg, 'cat', signal, [...six,six[0]])).rejects.toThrow(RangeError);
    expect(fetch).not.toHaveBeenCalled();
  });
});
