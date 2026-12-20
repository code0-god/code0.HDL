"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, LOCALE_CHANGE_EVENT, LOCALE_COOKIE, asLocale, type Locale } from "@/lib/i18n";

export default function HomeLocale(pages: Record<Locale, ReactNode>) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  useLayoutEffect(() => {
    const update = () => {
      const value = document.cookie.split("; ").find(part => part.startsWith(`${LOCALE_COOKIE}=`));
      setLocale(asLocale(value?.slice(LOCALE_COOKIE.length + 1)) ?? DEFAULT_LOCALE);
    };
    update();
    window.addEventListener(LOCALE_CHANGE_EVENT, update);
    return () => window.removeEventListener(LOCALE_CHANGE_EVENT, update);
  }, []);
  return <div data-home-locale={locale}>{pages[locale]}</div>;
}
