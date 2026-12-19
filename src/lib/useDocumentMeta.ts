import { useEffect } from 'react';
import { SITE_URL } from '../config/brand';

interface DocumentMetaOptions {
  title: string;
  description: string;
  path?: string;
}

export function useDocumentMeta({ title, description, path = '/' }: DocumentMetaOptions): void {
  useEffect(() => {
    document.title = title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      const normalizedPath = path.startsWith('/') ? path : `/${path}`;
      canonical.setAttribute('href', `${SITE_URL}${normalizedPath}`);
    }
  }, [title, description, path]);
}
