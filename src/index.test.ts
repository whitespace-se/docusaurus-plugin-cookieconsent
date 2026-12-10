import { describe, it, expect, vi, afterEach } from 'vitest';
import type { LoadContext } from '@docusaurus/types';
import pluginCookieConsent from './index';
import type { CookieConsentPluginOptions } from './types';

const context = {} as LoadContext;

const content = {
  en: {
    title: 'We use cookies',
    description: 'Description',
    allowText: 'Accept',
    denyText: 'Decline',
  },
};

describe('pluginCookieConsent', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    vi.restoreAllMocks();
  });

  const load = (options: Partial<CookieConsentPluginOptions>, env = 'production') => {
    process.env.NODE_ENV = env;
    return pluginCookieConsent(context, options as CookieConsentPluginOptions);
  };

  const inlineScript = (options: Partial<CookieConsentPluginOptions>) =>
    load(options).injectHtmlTags?.({ content: undefined })?.headTags as
      | Array<{ tagName: string; innerHTML: string }>
      | undefined;

  it('should have the correct name', () => {
    expect(load({ content }).name).toBe('docusaurus-plugin-cookieconsent');
  });

  it('should warn and do nothing when content is missing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const plugin = load({});

    expect(warn).toHaveBeenCalledWith('Cookie Consent plugin: content configuration is required');
    expect(plugin.getThemePath).toBeUndefined();
    expect(plugin.injectHtmlTags).toBeUndefined();
  });

  it('should be inactive in development without debug', () => {
    const plugin = load({ content }, 'development');

    expect(plugin.getThemePath).toBeUndefined();
    expect(plugin.injectHtmlTags).toBeUndefined();
  });

  it('should be active in development with debug', () => {
    const plugin = load({ content, debug: true }, 'development');

    expect(plugin.getThemePath?.()).toMatch(/theme$/);
    expect(plugin.injectHtmlTags).toBeDefined();
  });

  it('should be inactive when disabled', () => {
    expect(load({ content, enabled: false }).injectHtmlTags).toBeUndefined();
  });

  it('should inject the config with defaults applied', () => {
    const tags = inlineScript({ content, position: 'top' });

    expect(tags).toHaveLength(1);
    expect(tags?.[0].tagName).toBe('script');

    const win: { __COOKIE_CONSENT_CONFIG__?: unknown } = {};
    new Function('window', tags?.[0].innerHTML as string)(win);

    expect(win.__COOKIE_CONSENT_CONFIG__).toEqual({
      position: 'top',
      cookieExpiration: 365,
      consentCookieName: 'cookie_consent_accepted',
      deniedCookieName: 'cookie_consent_denied',
      autoHide: true,
      content,
    });
  });

  it('should not let content close the inline script tag', () => {
    const title = '</script><script>alert(1)</script>';
    const tags = inlineScript({ content: { en: { ...content.en, title } } });
    const script = tags?.[0].innerHTML as string;

    expect(script).not.toContain('</script>');

    const win: { __COOKIE_CONSENT_CONFIG__?: { content: typeof content } } = {};
    new Function('window', script)(win);
    expect(win.__COOKIE_CONSENT_CONFIG__?.content.en.title).toBe(title);
  });
});
