// Nakon builda napravi gotov HTML za svaku javnu stranicu, na hrvatskom i
// engleskom, s njezinim naslovom, opisom i tekstom. Usput složi sitemap,
// stranicu 404 i praznu ljusku app.html za stranice koje trebaju podatke.
// Firebase se ovdje ne učitava: umjesto njega ide prazna zamjena.

const fs = require('fs');
const os = require('os');
const path = require('path');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
const BUILD = path.join(ROOT, 'build');

const firebaseStub = {
  name: 'firebase-stub',
  setup(build) {
    build.onResolve({ filter: /(^firebase\/|\/firebase$)/ }, () => ({ path: 'firebase', namespace: 'stub' }));
    build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: 'module.exports = new Proxy({}, { get: () => () => ({}) });',
      loader: 'js',
    }));
  },
};

const bundle = async () => {
  const outfile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'prerender-')), 'pages.js');
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'src', 'prerenderEntry.js')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    jsx: 'transform',
    loader: { '.js': 'jsx', '.css': 'empty', '.woff2': 'empty', '.svg': 'empty' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [firebaseStub],
    logLevel: 'warning',
  });
  return require(outfile);
};

const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const head = ({ title, description, canonical, robots, alternates, jsonLd: data = [] }, language) => {
  const meta = (key, name, content) => content && `<meta ${key}="${name}" content="${escapeAttr(content)}" />`;
  return [
    `<title>${escapeAttr(title)}</title>`,
    meta('name', 'description', description),
    meta('name', 'robots', robots),
    canonical && `<link rel="canonical" href="${canonical}" />`,
    ...Object.entries(alternates || {}).map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${href}" />`),
    meta('property', 'og:locale', language === 'en' ? 'en_US' : 'hr_HR'),
    meta('property', 'og:url', canonical),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', description),
    ...data.map(jsonLd),
  ].filter(Boolean).join('\n');
};

const replaceOnce = (html, from, to) => {
  if (html.split(from).length !== 2) throw new Error(`U index.html očekujem točno jedan: ${from}`);
  return html.replace(from, () => to);
};

const write = (file, content) => {
  const target = path.join(BUILD, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
};

const fontPreloads = () => {
  const files = fs.readdirSync(path.join(BUILD, 'static', 'media'));
  return ['barlow-condensed-latin', 'inter-latin'].map((name) => {
    const file = files.find((f) => new RegExp(`^${name}\\.[0-9a-f]+\\.woff2$`).test(f));
    if (!file) throw new Error(`Nema fonta ${name}`);
    return `<link rel="preload" as="font" type="font/woff2" href="/static/media/${file}" crossorigin />`;
  }).join('\n');
};

const sitemap = (pages) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map(({ canonical, alternates }) => `  <url>
    <loc>${canonical}</loc>
${Object.entries(alternates).map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}" />`).join('\n')}
  </url>`).join('\n')}
</urlset>
`;

const main = async () => {
  const { PATHS, renderPage, renderNotFound, siteJsonLd } = await bundle();
  const template = replaceOnce(
    fs.readFileSync(path.join(BUILD, 'index.html'), 'utf8'),
    '</title>',
    `</title>${fontPreloads()}`
  );
  const page = (html, seo, language) => {
    let out = replaceOnce(template, '<title>StatArena</title>', head(seo, language));
    out = replaceOnce(out, '<html lang="hr">', `<html lang="${language}">`);
    return replaceOnce(out, '<div id="root"></div>', `<div id="root">${html}</div>`);
  };

  // Ljuska prva: index.html se poslije prepisuje naslovnom.
  write('app.html', replaceOnce(template, '<div id="root"></div>', '<div id="root"><div class="loading-screen">Učitavanje...</div></div>'));

  const done = [];
  for (const language of ['hr', 'en']) {
    for (const route of PATHS) {
      const { html, seo } = await renderPage(route, language);
      if (!html.includes('<h1')) throw new Error(`${language} ${route}: stranica se nije iscrtala`);
      if (route === '/') seo.jsonLd.push(...siteJsonLd(language));
      const folder = path.join(language === 'en' ? 'en' : '', route.slice(1));
      write(path.join(folder, 'index.html'), page(html, seo, language));
      done.push(seo);
    }
  }

  const missing = await renderNotFound();
  write('404.html', page(missing.html, missing.seo, 'hr'));
  write('sitemap.xml', sitemap(done));
  console.log(`Gotov HTML: ${done.length} stranica, 404, sitemap.`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
