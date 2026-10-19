export const SITE_PAGES = ["about", "licenses", "privacy"] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export function asSitePage(value: string | undefined | null): SitePage | null {
  return SITE_PAGES.find((page) => page === value) ?? null;
}
