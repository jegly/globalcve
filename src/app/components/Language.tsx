'use client';

import { createContext, useContext } from 'react';
import { translator, type Language } from '@/lib/i18n';

const LanguageContext = createContext<Language>('en');

export function LanguageProvider({ language, children }: { language: Language; children: React.ReactNode }) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useText() {
  const language = useContext(LanguageContext);
  return { language, t: translator(language) };
}
