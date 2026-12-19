import { useEffect } from 'react';
import { SITE_URL } from '../config/brand';

interface DocumentMetaOptions {
  title: string;
  description: string;
  path?: string;
}

export function useDocumentMeta({
  title,
  description,
  path = '/',
}: DocumentMetaOptions): void {
  useEffect(() => {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${SITE_URL.replace(/\/+$/, '')}${normalizedPath}`;

    document.title = title;
    document.head
      .querySelector('link[rel="canonical"]')
      ?.setAttribute('href', canonicalUrl);

    const metaContent = {
      'meta[name="description"]': description,
      'meta[property="og:title"]': title,
      'meta[property="og:description"]': description,
      'meta[property="og:url"]': canonicalUrl,
      'meta[name="twitter:title"]': title,
      'meta[name="twitter:description"]': description,
    };

    for (const [selector, content] of Object.entries(metaContent)) {
      document.head.querySelector(selector)?.setAttribute('content', content);
    }
  }, [title, description, path]);
}
