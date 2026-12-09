import type { Language } from '@/types';

export type AppEdition = 'nas' | 'online';

type EditionEnv = Record<string, string | undefined>;

/**
 * Determine whether the running deployment is the Synology NAS private vault
 * or the public online gallery.
 *
 * Priority:
 * 1. Explicit NEXT_PUBLIC_APP_EDITION ('nas' | 'online')
 * 2. Local image mount path (/local-images) or server-side NAS PostgREST JWTs
 * 3. Default to 'online'
 */
export function resolveAppEdition(env?: EditionEnv): AppEdition {
  const source: EditionEnv = env ?? {
    NEXT_PUBLIC_APP_EDITION: process.env.NEXT_PUBLIC_APP_EDITION,
    NEXT_PUBLIC_IMAGE_BASE_URL: process.env.NEXT_PUBLIC_IMAGE_BASE_URL,
    NAS_READ_JWT: typeof window === 'undefined' ? process.env.NAS_READ_JWT : undefined,
    NAS_WRITE_JWT: typeof window === 'undefined' ? process.env.NAS_WRITE_JWT : undefined,
  };

  const explicit = source.NEXT_PUBLIC_APP_EDITION?.trim().toLowerCase();
  if (explicit === 'nas' || explicit === 'online') {
    return explicit;
  }

  const imageBase = source.NEXT_PUBLIC_IMAGE_BASE_URL?.trim() || '';
  if (imageBase.startsWith('/local-images') || Boolean(source.NAS_READ_JWT) || Boolean(source.NAS_WRITE_JWT)) {
    return 'nas';
  }

  return 'online';
}

export function getEditionDisplay(edition: AppEdition, lang: Language) {
  const zh = lang === 'zh';
  if (edition === 'nas') {
    return {
      badge: 'NAS · PRIVATE',
      shortBadge: 'NAS',
      label: zh ? '群晖 NAS 私有版' : 'Synology NAS Vault',
      connection: zh ? '群晖内网直连 · PostgREST' : 'LAN Direct · PostgREST',
      mountPath: '/local-images',
      footerText: zh
        ? 'AI Image Prompts · 群晖 NAS 私有版 (PostgreSQL 17 · 本地资产直出)'
        : 'AI Image Prompts · Synology NAS Private Edition (PostgreSQL 17)',
    };
  }

  return {
    badge: 'ONLINE · 公网版',
    shortBadge: 'ONLINE',
    label: zh ? '线上公网版' : 'Public Online Edition',
    connection: zh ? '云端画廊 · 每日同步' : 'Cloud Gallery · Live Sync',
    mountPath: 'CDN',
    footerText: zh
      ? 'AI Image Prompts · 线上公网版'
      : 'AI Image Prompts · Public Online Edition',
  };
}
