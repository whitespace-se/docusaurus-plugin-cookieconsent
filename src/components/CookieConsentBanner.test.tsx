import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import CookieConsentBanner from './CookieConsentBanner';
import CookieConsent from '../theme/CookieConsent';
import type { CookieConsentConfig } from '../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const content: CookieConsentConfig['content'] = {
  en: {
    title: 'We use cookies',
    description: 'English description',
    allowText: 'Accept',
    denyText: 'Decline',
    linkText: 'Privacy policy',
    linkUrl: '/privacy',
  },
  sv: {
    title: 'Vi använder cookies',
    description: 'Svensk beskrivning',
    allowText: 'Acceptera',
    denyText: 'Avvisa',
  },
};

const clearCookies = () => {
  document.cookie.split(';').forEach((cookie) => {
    const name = cookie.split('=')[0].trim();
    if (name) {
      document.cookie = `${name}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    }
  });
};

describe('CookieConsentBanner', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    clearCookies();
    document.documentElement.lang = 'en';
    delete window.cookieConsentCallbacks;
    delete window.__COOKIE_CONSENT_CONFIG__;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = (config: Partial<CookieConsentConfig> = {}) =>
    act(() => root.render(<CookieConsentBanner config={{ content, ...config }} />));

  const button = (text: string) =>
    Array.from(container.querySelectorAll('button')).find((b) => b.textContent === text);

  it('should show the banner when no decision has been stored', () => {
    render();

    expect(container.querySelector('h3')?.textContent).toBe('We use cookies');
    expect(container.querySelector('a')?.getAttribute('href')).toBe('/privacy');
  });

  it('should render on the first pass without an extra effect render', () => {
    render();

    expect(container.querySelector('[role="region"]')).not.toBeNull();
  });

  it.each(['cookie_consent_accepted', 'cookie_consent_denied'])(
    'should stay hidden when %s is already set',
    (name) => {
      document.cookie = `${name}=true;path=/`;

      render();

      expect(container.innerHTML).toBe('');
    }
  );

  it('should not confuse a cookie whose name merely ends with the consent name', () => {
    document.cookie = 'other_cookie_consent_accepted=true;path=/';

    render();

    expect(container.querySelector('h3')).not.toBeNull();
  });

  it('should store consent, call onAccept and hide when accepted', () => {
    const onAccept = vi.fn();
    const onDeny = vi.fn();
    window.cookieConsentCallbacks = { onAccept, onDeny };
    render();

    act(() => button('Accept')?.click());

    expect(document.cookie).toContain('cookie_consent_accepted=true');
    expect(document.cookie).not.toContain('cookie_consent_denied');
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onDeny).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe('');
  });

  it('should store denial, call onDeny and hide when declined', () => {
    const onDeny = vi.fn();
    window.cookieConsentCallbacks = { onDeny };
    render();

    act(() => button('Decline')?.click());

    expect(document.cookie).toContain('cookie_consent_denied=true');
    expect(onDeny).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).toBe('');
  });

  it('should work without registered callbacks', () => {
    render();

    expect(() => act(() => button('Accept')?.click())).not.toThrow();
  });

  it('should use custom cookie names', () => {
    render({ consentCookieName: 'my_yes', deniedCookieName: 'my_no' });

    act(() => button('Accept')?.click());

    expect(document.cookie).toContain('my_yes=true');
  });

  it('should use the content for the document language', () => {
    document.documentElement.lang = 'sv';

    render();

    expect(container.querySelector('h3')?.textContent).toBe('Vi använder cookies');
    expect(container.querySelector('a')).toBeNull();
  });

  it('should fall back to the base language for regional locales', () => {
    document.documentElement.lang = 'sv-SE';

    render();

    expect(container.querySelector('h3')?.textContent).toBe('Vi använder cookies');
  });

  it('should fall back to English for unknown locales', () => {
    document.documentElement.lang = 'fr';

    render();

    expect(container.querySelector('h3')?.textContent).toBe('We use cookies');
  });

  it('should render the theme component from the injected config', () => {
    window.__COOKIE_CONSENT_CONFIG__ = { content };

    act(() => root.render(<CookieConsent />));

    expect(container.querySelector('#cookie-consent-banner h3')?.textContent).toBe(
      'We use cookies'
    );
  });

  it('should render nothing from the theme component without config', () => {
    act(() => root.render(<CookieConsent />));

    expect(container.innerHTML).toBe('');
  });
});
