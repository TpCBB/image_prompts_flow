import { describe, expect, it } from 'vitest';
import { getEditionDisplay, resolveAppEdition } from '@/lib/edition';

describe('App edition resolution', () => {
  it('prefers explicit NEXT_PUBLIC_APP_EDITION over implicit signals', () => {
    expect(resolveAppEdition({ NEXT_PUBLIC_APP_EDITION: 'online', NEXT_PUBLIC_IMAGE_BASE_URL: '/local-images' })).toBe('online');
    expect(resolveAppEdition({ NEXT_PUBLIC_APP_EDITION: 'nas', NEXT_PUBLIC_IMAGE_BASE_URL: 'https://cdn.example.com' })).toBe('nas');
  });

  it('detects NAS edition from local image mount or NAS JWT configuration', () => {
    expect(resolveAppEdition({ NEXT_PUBLIC_IMAGE_BASE_URL: '/local-images' })).toBe('nas');
    expect(resolveAppEdition({ NAS_READ_JWT: 'jwt-token' })).toBe('nas');
    expect(resolveAppEdition({ NAS_WRITE_JWT: 'jwt-write' })).toBe('nas');
  });

  it('defaults to online edition when no NAS signals are present', () => {
    expect(resolveAppEdition({})).toBe('online');
    expect(getEditionDisplay('nas', 'zh').badge).toBe('NAS · PRIVATE');
    expect(getEditionDisplay('online', 'zh').badge).toBe('ONLINE · 公网版');
  });
});
