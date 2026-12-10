import { hasWindow } from './window';

export const getSearchParams = (search = ''): Record<string, string> => {
  let searchPrams = search;
  if (!searchPrams && hasWindow()) {
    searchPrams = window.location.search;
  }
  const urlSearchParams = new URLSearchParams(`${searchPrams}`);
  const params = Object.fromEntries(urlSearchParams.entries());
  return params;
};

// isSafeRedirectURL reports whether uri may be handed to a browser navigation
// API (location.href / location.replace). Only http(s) URLs, absolute or
// relative to the current page, qualify: a javascript:, data:, vbscript: or
// blob: URL would run script on the current origin instead of navigating
// away. The URL parser strips the tab/newline/leading-space obfuscations
// ("java\tscript:", " javascript:") before resolving the scheme, so checking
// the parsed protocol covers them. Origin allow-listing stays the server's
// job; this only rules out script-executing schemes.
export const isSafeRedirectURL = (uri: string | null | undefined): boolean => {
  if (!uri || typeof uri !== 'string') return false;
  try {
    const base = hasWindow() ? window.location.href : 'http://localhost/';
    const url = new URL(uri, base);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};
