import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const SSR_DIR = path.join(ROOT_DIR, 'dist-ssr');
const SITE_ORIGIN = 'https://mailscopedns.com';

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function extractRoutesFromSitemap(sitemapXml) {
  const routes = [];
  const matches = sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g);
  for (const match of matches) {
    const loc = match[1].trim();
    const url = new URL(loc);
    routes.push(url.pathname === '/' ? '/' : url.pathname.replace(/\/+$/, ''));
  }
  return [...new Set(routes)];
}

function injectMetadata(template, routePath, { html, title, description, jsonLd }) {
  const canonicalUrl = `${SITE_ORIGIN}${routePath === '/' ? '/' : routePath}`;
  let output = template;

  // Replace root placeholder content with pre-rendered HTML
  output = output.replace(
    /<div id="root">[\s\S]*?<\/div>(?=\s*<\/body>)/,
    `<div id="root">${html}</div>`
  );

  if (title) {
    output = output.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
    output = output.replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeAttr(title)}" />`
    );
  }

  if (description) {
    output = output.replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/s,
      `<meta name="description" content="${escapeAttr(description)}" />`
    );
    output = output.replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/s,
      `<meta property="og:description" content="${escapeAttr(description)}" />`
    );
  }

  output = output.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`
  );
  output = output.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`
  );

  if (jsonLd) {
    const jsonLdTag = `<script id="mailscope-jsonld" type="application/ld+json">${JSON.stringify(jsonLd)}</script>`;
    output = output.replace('</head>', `    ${jsonLdTag}\n  </head>`);
  }

  return output;
}

async function main() {
  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  const templatePath = path.join(DIST_DIR, 'index.html');
  const ssrEntryPath = path.join(SSR_DIR, 'entry-server.js');

  const sitemapXml = fs.readFileSync(sitemapPath, 'utf-8');
  const template = fs.readFileSync(templatePath, 'utf-8');
  const { render } = await import(pathToFileURL(ssrEntryPath).href);

  const routes = extractRoutesFromSitemap(sitemapXml);

  for (const routePath of routes) {
    const rendered = render(routePath);
    const pageHtml = injectMetadata(template, routePath, rendered);

    // GitHub Pages serves /foo.html at /foo with HTTP 200 and no trailing-slash 301 redirect
    const relativeTarget = routePath === '/' ? 'index.html' : `${routePath.slice(1)}.html`;
    const outputPath = path.join(DIST_DIR, relativeTarget);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, pageHtml, 'utf-8');
    console.log(`Prerendered ${routePath} -> ${relativeTarget}`);
  }

  fs.rmSync(SSR_DIR, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
