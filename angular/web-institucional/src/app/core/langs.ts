export const LANGS = ['es', 'en'] as const;
export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = 'es';

export function isLang(v: unknown): v is Lang {
  return (LANGS as readonly unknown[]).includes(v);
}
