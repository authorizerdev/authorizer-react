import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { isSafeRedirectURL } from '../utils/url';
import { AuthorizerMagicLinkLogin } from '../components/AuthorizerMagicLinkLogin';
import { AuthorizerResetPassword } from '../components/AuthorizerResetPassword';

const magicLinkLogin = vi.fn();
const resetPassword = vi.fn();
const mockConfig = vi.hoisted(() => ({
  redirectURL: 'https://app.example.org/cb',
}));
vi.mock('../contexts/AuthorizerContext', () => ({
  useAuthorizer: () => ({
    config: mockConfig,
    authorizerRef: { magicLinkLogin, resetPassword },
  }),
}));

describe('isSafeRedirectURL', () => {
  it.each([
    'https://app.example.org/cb',
    'http://localhost:3000/app',
    'HTTPS://APP.EXAMPLE.ORG/',
    '/app/dashboard',
    'relative/path',
    '//app.example.org/cb', // protocol-relative resolves to the page scheme
    // Native and hybrid app callbacks, as authorizer-js accepts them.
    'myapp://callback',
    'capacitor://localhost/cb',
    'com.example.app:/oauth2redirect',
  ])('accepts %s', (uri) => {
    expect(isSafeRedirectURL(uri)).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    '\u0000javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'blob:https://app.example.org/uuid',
    '',
    null,
    undefined,
  ])('rejects %j', (uri) => {
    expect(isSafeRedirectURL(uri as any)).toBe(false);
  });
});

// jsdom cannot navigate; record the navigation calls instead.
const realLocation = window.location;
const replace = vi.fn();
let hrefSet: string[] = [];
beforeEach(() => {
  replace.mockReset();
  magicLinkLogin.mockReset();
  resetPassword.mockReset();
  hrefSet = [];
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: {
      origin: 'https://auth.example.com',
      href: 'https://auth.example.com/app',
      search: '',
      hash: '',
      pathname: '/app',
      replace,
    },
  });
  Object.defineProperty(window.location, 'href', {
    configurable: true,
    get: () => 'https://auth.example.com/app',
    set: (v: string) => {
      hrefSet.push(v);
    },
  });
});
afterEach(() => {
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: realLocation,
  });
  vi.useRealTimers();
});

const submitMagicLink = async (redirect: string) => {
  vi.useFakeTimers();
  magicLinkLogin.mockResolvedValue({ data: { message: 'sent' }, errors: [] });
  render(
    <AuthorizerMagicLinkLogin
      urlProps={{ state: 's', redirect_uri: redirect }}
    />,
  );
  fireEvent.change(screen.getByRole('textbox'), {
    target: { value: 'user@example.com' },
  });
  await act(async () => {
    fireEvent.submit(screen.getByRole('textbox').closest('form')!);
  });
  await act(async () => {
    vi.advanceTimersByTime(3500);
  });
};

describe('AuthorizerMagicLinkLogin redirect', () => {
  it('navigates to an http(s) redirect_uri after sending the link', async () => {
    await submitMagicLink('https://app.example.org/cb');
    expect(magicLinkLogin).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('https://app.example.org/cb');
  });

  it('navigates to a native app callback', async () => {
    await submitMagicLink('myapp://callback');
    expect(replace).toHaveBeenCalledWith('myapp://callback');
  });

  it.each([
    "javascript:document.title='x'",
    'data:text/html,<script>alert(1)</script>',
    'java\tscript:alert(1)',
  ])('never navigates to %j', async (redirect) => {
    await submitMagicLink(redirect);
    expect(replace).not.toHaveBeenCalled();
  });

  it('does not navigate when the server rejects the request', async () => {
    vi.useFakeTimers();
    magicLinkLogin.mockResolvedValue({
      data: undefined,
      errors: [new Error('invalid redirect_uri')],
    });
    render(
      <AuthorizerMagicLinkLogin
        urlProps={{ state: 's', redirect_uri: 'https://evil.example/' }}
      />,
    );
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'user@example.com' },
    });
    await act(async () => {
      fireEvent.submit(screen.getByRole('textbox').closest('form')!);
    });
    await act(async () => {
      vi.advanceTimersByTime(3500);
    });
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('AuthorizerResetPassword redirect', () => {
  const resetWith = async (redirect: string) => {
    window.location.search = `?token=t&redirect_uri=${encodeURIComponent(redirect)}`;
    resetPassword.mockResolvedValue({ data: { message: 'ok' }, errors: [] });
    const { container } = render(<AuthorizerResetPassword />);
    const inputs = container.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'Str0ng!Passw0rd' } });
    fireEvent.change(inputs[1], { target: { value: 'Str0ng!Passw0rd' } });
    await act(async () => {
      fireEvent.submit(container.querySelector('form')!);
    });
  };

  it('follows a same-origin redirect_uri', async () => {
    await resetWith('https://auth.example.com/app/done');
    expect(hrefSet).toEqual(['https://auth.example.com/app/done']);
  });

  it('falls back instead of following javascript:', async () => {
    await resetWith('javascript:alert(1)');
    expect(hrefSet).toEqual(['https://app.example.org/cb']);
  });

  // Every non-http(s) URL has the origin "null", so comparing origins alone
  // would let any custom scheme pass for an app configured with one.
  it('does not follow another custom scheme when the app uses one', async () => {
    mockConfig.redirectURL = 'myapp://callback';
    try {
      await resetWith('evil://steal');
      expect(hrefSet).toEqual(['myapp://callback']);
    } finally {
      mockConfig.redirectURL = 'https://app.example.org/cb';
    }
  });
});
