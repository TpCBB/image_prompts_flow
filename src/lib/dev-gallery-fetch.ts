import { fetch as proxyFetch, ProxyAgent } from 'undici';

// Only the local dev server opts in. Do not change the global HTTP dispatcher:
// admin writes, production traffic and user-supplied generation APIs are unrelated.
export function devGalleryFetch(database: string, proxy: string): typeof fetch {
  const origin = new URL(database).origin;
  let agent: ProxyAgent | undefined;
  return async (input, init) => {
    try {
      return await fetch(input, init);
    } catch (error) {
      // PostgREST supplies an absolute URL string. Never replay arbitrary Requests,
      // writes or application-level HTTP errors; this RPC is a STABLE read.
      if (!(error instanceof TypeError) || init?.signal?.aborted || typeof input !== 'string') throw error;
      const url = new URL(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      const read = method === 'GET' || method === 'HEAD' ||
        (method === 'POST' && url.pathname === '/rest/v1/rpc/gallery_filter_metadata');
      if (!read || url.origin !== origin || !url.pathname.startsWith('/rest/v1/')) throw error;
      agent ??= new ProxyAgent(proxy);
      // Call undici directly here: Next's patched fetch need not preserve dispatcher.
      const response = await proxyFetch(url.href, {
        method, headers: Array.from(new Headers(init?.headers).entries()),
        body: typeof init?.body === 'string' ? init.body : undefined,
        signal: init?.signal, dispatcher: agent, redirect: 'error',
      });
      return new Response(response.body as ReadableStream<Uint8Array> | null, {
        status: response.status, statusText: response.statusText, headers: Array.from(response.headers.entries()),
      });
    }
  };
}
