// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { devGalleryFetch } from '@/lib/dev-gallery-fetch';

const { viaProxy } = vi.hoisted(() => ({ viaProxy: vi.fn() }));
vi.mock('undici', () => ({ fetch: viaProxy, ProxyAgent: class {} }));
const origin = 'https://db.example';
const get = devGalleryFetch(origin, 'http://localhost:1234');
const gallery = `${origin}/rest/v1/gallery_prompts`;
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('local development read fallback', () => {
  it.each([200, 401, 500])('leaves HTTP %i responses alone', async status => {
    const res = new Response(null, { status }); vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res));
    expect(await get(gallery)).toBe(res); expect(viaProxy).not.toHaveBeenCalled();
  });
  it.each([['GET', gallery], ['POST', `${origin}/rest/v1/rpc/gallery_filter_metadata`]])('retries a failed %s read once', async (method, url) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    viaProxy.mockResolvedValue(Response.json([1])); const signal = new AbortController().signal;
    expect(await (await get(url, { method, signal })).json()).toEqual([1]);
    expect(viaProxy).toHaveBeenCalledExactlyOnceWith(url, expect.objectContaining({ method, signal, redirect: 'error' }));
  });
  it.each([['POST', gallery], ['DELETE', gallery], ['GET', 'https://other.example/rest/v1/tags'], ['POST', `${origin}/rest/v1/rpc/other`]])('never replays %s %s', async (method, url) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(get(url, {method})).rejects.toThrow(); expect(viaProxy).not.toHaveBeenCalled();
  });
});
