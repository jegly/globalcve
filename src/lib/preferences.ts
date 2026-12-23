import { cookies, headers } from 'next/headers';
import { isLanguage, translator, type Language } from './i18n';

export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** The visitor's choice, or else the first language their browser asks for that the site has. */
export async function getLanguage(): Promise<Language> {
  const chosen = (await cookies()).get('language')?.value;
  if (isLanguage(chosen)) return chosen;
  const accepted = (await headers()).get('accept-language') ?? '';
  return accepted.split(',').map((part) => part.trim().slice(0, 2).toLowerCase()).find(isLanguage) ?? 'en';
}

export async function getTheme(): Promise<Theme> {
  const chosen = (await cookies()).get('theme')?.value;
  return THEMES.find((theme) => theme === chosen) ?? 'system';
}

export async function getText() {
  const language = await getLanguage();
  return { language, t: translator(language) };
}
