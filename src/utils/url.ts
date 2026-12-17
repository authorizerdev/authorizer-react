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
// API (location.href / location.replace). It refuses only schemes that run
// script or render attacker-supplied content on the current origin instead of
// navigating away: javascript:, data:, vbscript: and blob:. Every other
// scheme passes, so http(s) URLs (absolute or relative to the page) and the
// callbacks of native and hybrid apps (myapp://, capacitor://,
// com.example.app:/) keep working, matching authorizer-js's isScriptURL. The
// URL parser strips the tab/newline/leading-space obfuscations
// ("java\tscript:", " javascript:") before resolving the scheme, so checking
// the parsed protocol covers them. Origin allow-listing stays the server's
// job; this only rules out script-executing schemes.
const SCRIPT_SCHEMES = ['javascript:', 'data:', 'vbscript:', 'blob:'];

export const isSafeRedirectURL = (uri: string | null | undefined): boolean => {
  if (!uri || typeof uri !== 'string') return false;
  try {
    const base = hasWindow() ? window.location.href : 'http://localhost/';
    const url = new URL(uri, base);
    return !SCRIPT_SCHEMES.includes(url.protocol);
  } catch {
    return false;
  }
};
