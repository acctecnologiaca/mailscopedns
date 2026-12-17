import { createContext, useContext, useEffect } from 'react';

export interface DocumentMetaOptions {
  title: string;
  description: string;
  jsonLd?: Record<string, unknown> | null;
}

export interface SsrMetaCollector {
  title?: string;
  description?: string;
  jsonLd?: Record<string, unknown> | null;
}

export const SsrMetaContext = createContext<SsrMetaCollector | null>(null);

export function useDocumentMeta({ title, description, jsonLd }: DocumentMetaOptions) {
  const ssrCollector = useContext(SsrMetaContext);
  if (ssrCollector) {
    ssrCollector.title = title;
    ssrCollector.description = description;
    ssrCollector.jsonLd = jsonLd ?? null;
  }

  useEffect(() => {
    document.title = title;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);

    const existingScript = document.getElementById('mailscope-jsonld');
    if (existingScript) {
      existingScript.remove();
    }

    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'mailscope-jsonld';
      script.type = 'application/ld+json';
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      const s = document.getElementById('mailscope-jsonld');
      if (s) s.remove();
    };
  }, [title, description, jsonLd]);
}
