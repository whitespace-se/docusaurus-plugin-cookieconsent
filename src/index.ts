import type { LoadContext, Plugin } from '@docusaurus/types';
import type { CookieConsentConfig, CookieConsentPluginOptions } from './types';
import * as path from 'path';

const PLUGIN_NAME = 'docusaurus-plugin-cookieconsent';

/** JSON that is safe to embed in an inline <script> (no premature </script>). */
function toInlineJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export default function pluginCookieConsent(
  _context: LoadContext,
  options: CookieConsentPluginOptions
): Plugin<void> {
  const {
    position = 'bottom-left',
    cookieExpiration = 365,
    consentCookieName = 'cookie_consent_accepted',
    deniedCookieName = 'cookie_consent_denied',
    autoHide = true,
    content,
    enabled = true,
    debug = false,
  } = options;

  if (!content) {
    console.warn('Cookie Consent plugin: content configuration is required');
    return { name: PLUGIN_NAME };
  }

  const isProd = process.env.NODE_ENV === 'production';
  if (!((isProd || debug) && enabled)) {
    return { name: PLUGIN_NAME };
  }

  const config: CookieConsentConfig = {
    position,
    cookieExpiration,
    consentCookieName,
    deniedCookieName,
    autoHide,
    content,
  };

  return {
    name: PLUGIN_NAME,

    getThemePath() {
      return path.resolve(__dirname, './theme');
    },

    injectHtmlTags() {
      return {
        headTags: [
          {
            tagName: 'script',
            innerHTML: `window.__COOKIE_CONSENT_CONFIG__=${toInlineJson(config)};`,
          },
        ],
      };
    },
  };
}

export type {
  CookieConsentConfig,
  CookieConsentContent,
  CookieConsentPluginOptions,
} from './types';
