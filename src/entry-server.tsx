import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { SsrMetaContext, type SsrMetaCollector } from './hooks/useDocumentMeta';

export interface PrerenderResult {
  html: string;
  title?: string;
  description?: string;
  jsonLd?: Record<string, unknown> | null;
}

/** Render a route to static HTML and collect its document metadata for pre-rendering. */
export function render(url: string): PrerenderResult {
  const meta: SsrMetaCollector = {};
  const html = renderToString(
    <SsrMetaContext.Provider value={meta}>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </SsrMetaContext.Provider>
  );

  return {
    html,
    title: meta.title,
    description: meta.description,
    jsonLd: meta.jsonLd ?? null,
  };
}
