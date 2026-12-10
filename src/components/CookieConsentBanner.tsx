import React, { useState, type ReactNode } from 'react';
import type { CookieConsentConfig, CookieConsentContent, CookieConsentPosition } from '../types';
import styles from './CookieConsentBanner.module.css';

interface CookieConsentBannerProps {
  config: CookieConsentConfig;
}

const positionClasses: Record<CookieConsentPosition, string> = {
  'top': styles.cookieConsentPositionTop,
  'bottom': styles.cookieConsentPositionBottom,
  'top-left': styles.cookieConsentPositionTopLeft,
  'top-right': styles.cookieConsentPositionTopRight,
  'bottom-left': styles.cookieConsentPositionBottomLeft,
  'bottom-right': styles.cookieConsentPositionBottomRight,
};

function hasCookie(name: string): boolean {
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith(`${name}=`));
}

function setCookie(name: string, value: string, days: number): void {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${value};path=/;expires=${expires};SameSite=Lax`;
}

/** Exact locale, then its base language ("en-US" -> "en"), then English, then the first one. */
function pickContent(
  content: CookieConsentConfig['content'],
  locale: string
): CookieConsentContent | undefined {
  return (
    content[locale] ||
    content[locale.split('-')[0]] ||
    content['en'] ||
    content[Object.keys(content)[0]]
  );
}

/**
 * Only ever rendered in the browser (the parent mounts it after hydration),
 * so cookies and the document language can be read during the first render.
 */
export default function CookieConsentBanner({ config }: CookieConsentBannerProps): ReactNode {
  const {
    position = 'bottom-left',
    cookieExpiration = 365,
    consentCookieName = 'cookie_consent_accepted',
    deniedCookieName = 'cookie_consent_denied',
    content,
  } = config;

  const [isVisible, setIsVisible] = useState(
    () => !hasCookie(consentCookieName) && !hasCookie(deniedCookieName)
  );

  if (!isVisible) {
    return null;
  }

  const locale = document.documentElement.lang || 'en';
  const localeContent = pickContent(content, locale);

  if (!localeContent) {
    console.warn('Cookie consent: No content found for locale', locale);
    return null;
  }

  const handleAccept = (): void => {
    setCookie(consentCookieName, 'true', cookieExpiration);
    window.cookieConsentCallbacks?.onAccept?.();
    setIsVisible(false);
  };

  const handleDeny = (): void => {
    setCookie(deniedCookieName, 'true', cookieExpiration);
    window.cookieConsentCallbacks?.onDeny?.();
    setIsVisible(false);
  };

  const positionClass = positionClasses[position] || styles.cookieConsentPositionBottomLeft;

  return (
    <div
      className={`card ${styles.cookieConsentBanner} ${positionClass}`}
      role="region"
      aria-live="polite"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-description"
    >
      <div role="document" className="card__body" tabIndex={0}>
        <h3 id="cookie-consent-title">{localeContent.title}</h3>

        <div id="cookie-consent-description">
          <p className={styles.cookieConsentDescription}>
            {localeContent.description}
            {localeContent.linkUrl && localeContent.linkText && (
              <>
                {' '}
                <a href={localeContent.linkUrl}>{localeContent.linkText}</a>
              </>
            )}
          </p>
        </div>

        <div className={styles.cookieConsentButtonGroup}>
          <button className="button button--secondary button--sm" type="button" onClick={handleDeny}>
            {localeContent.denyText}
          </button>

          <button className="button button--primary button--sm" type="button" onClick={handleAccept}>
            {localeContent.allowText}
          </button>
        </div>
      </div>
    </div>
  );
}
