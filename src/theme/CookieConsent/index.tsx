import React, { useEffect, useState, type ReactNode } from 'react';
import CookieConsentBanner from '../../components/CookieConsentBanner';
import type { CookieConsentConfig } from '../../types';

export default function CookieConsent(): ReactNode {
  const [config, setConfig] = useState<CookieConsentConfig | undefined>();

  // Read the config after hydration so server and client markup match
  useEffect(() => {
    setConfig(window.__COOKIE_CONSENT_CONFIG__);
  }, []);

  if (!config) {
    return null;
  }

  return (
    <div id="cookie-consent-banner">
      <CookieConsentBanner config={config} />
    </div>
  );
}
