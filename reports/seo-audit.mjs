import { writeFileSync, mkdirSync } from 'node:fs';

// Read-only requests to public pages. Never submits forms or orders.
const bases = ['https://maskezaklimu.rs', 'https://maskezaradijatore.rs'];
const allPages = [];
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
const strip = s => decode(s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => decode(tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'))?.[1] ?? '');
async function request(url) {
  const chain = [];
  let current = url;
  try {
    for (let i = 0; i < 7; i++) {
      const start = Date.now();
      const res = await fetch(current, { redirect: 'manual', signal: AbortSignal.timeout(25000) });
      chain.push({ url: current, status: res.status, location: res.headers.get('location') });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        current = new URL(res.headers.get('location'), current).href;
        await res.body?.cancel();
        continue;
      }
      const html = await res.text();
      return { url, finalUrl: current, status: res.status, chain, ms: Date.now() - start, bytes: Buffer.byteLength(html), contentType: res.headers.get('content-type'), xRobotsTag: res.headers.get('x-robots-tag'), cacheControl: res.headers.get('cache-control'), html };
    }
    return { url, error: 'Too many redirects', chain };
  } catch (err) { return { url, error: String(err), chain }; }
}
function analyze(result) {
  const { html = '', ...record } = result;
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => ({ name: attr(m[0], 'name') || attr(m[0], 'property'), content: attr(m[0], 'content') }));
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m => ({ href: decode(m[1]), text: strip(m[2]) }));
  const schemas = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m => { try { return JSON.parse(m[1]); } catch { return { parseError: true }; } });
  return { ...record, documentBase: new URL(attr(html.match(/<base\b[^>]*>/i)?.[0] ?? '', 'href') || result.finalUrl, result.finalUrl).href, title: strip(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ''), canonical: attr([...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).find(t => attr(t, 'rel') === 'canonical') ?? '', 'href'), lang: attr(html.match(/<html\b[^>]*>/i)?.[0] ?? '', 'lang'), robots: metas.filter(m => /^(robots|googlebot)$/i.test(m.name)), description: metas.filter(m => m.name === 'description'), headings: [...html.matchAll(/<h([12])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m => ({ level: +m[1], text: strip(m[2]) })), textWords: strip(html).split(' ').length, phones: links.filter(l => l.href.startsWith('tel:')), emails: links.filter(l => l.href.startsWith('mailto:')), links, images: [...html.matchAll(/<img\b[^>]*>/gi)].map(m => ({ src: attr(m[0], 'src'), alt: attr(m[0], 'alt'), loading: attr(m[0], 'loading'), width: attr(m[0], 'width'), height: attr(m[0], 'height'), fetchpriority: attr(m[0], 'fetchpriority') })), schemas, analytics: [...new Set(html.match(/(?:GTM-[A-Z0-9]+|G-[A-Z0-9]{6,})/g) ?? [])] };
}
async function pool(items, task, concurrency = 4) {
  const output = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => { while (cursor < items.length) { const i = cursor++; output[i] = await task(items[i]); } }));
  return output;
}
const sites = [];
for (const base of bases) {
  const [sitemap, robots] = await Promise.all([request(base + '/sitemap.xml'), request(base + '/robots.txt')]);
  const urls = [...(sitemap.html ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => decode(m[1]));
  const pages = await pool(urls, async url => analyze(await request(url)));
  allPages.push(...pages);
  const variants = [base.replace('https:', 'http:') + '/', base.replace('https://', 'https://www.') + '/', base + '/seo-provera-nepostojeca-stranica-20261103', base + '/?s=%7Bsearch_term_string%7D'];
  const path = new URL(urls.find(u => new URL(u).pathname !== '/') ?? base).pathname.replace(/\/$/, '');
  variants.push(base + path + '/', base + path + '.html');
  const checks = await pool(variants, async url => analyze(await request(url)));
  sites.push({ base, sitemap: { status: sitemap.status, finalUrl: sitemap.finalUrl, count: urls.length }, robots: { status: robots.status, text: robots.html }, pages, checks });
  console.log(JSON.stringify({ base, pages: pages.length, issues: pages.filter(p => p.status !== 200 || p.chain.length > 1 || p.headings.filter(h => h.level === 1).length !== 1).map(p => ({ url: p.url, status: p.status, chain: p.chain, h1: p.headings.filter(h => h.level === 1) })), variants: checks.map(p => ({ url: p.url, status: p.status, finalUrl: p.finalUrl, title: p.title, canonical: p.canonical, chain: p.chain })) }));
}
const assetUrls = [...new Set(allPages.flatMap(p => p.images.map(i => { try { return new URL(i.src, p.documentBase).href; } catch { return null; } })).filter(Boolean))];
const assets = await pool(assetUrls, async url => {
  try { const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20000) }); return { url, finalUrl: res.url, status: res.status, type: res.headers.get('content-type'), bytes: res.headers.get('content-length') }; }
  catch (err) { return { url, error: String(err) }; }
});
mkdirSync('reports', { recursive: true });
writeFileSync('reports/seo-evidence-2026-11-03.json', JSON.stringify({ checkedAt: new Date().toISOString(), note: 'Single external request timings are not Core Web Vitals. No live rank tracking or Search Console account access.', sites, assets }, null, 2));
console.log(JSON.stringify({ assetCount: assets.length, brokenAssets: assets.filter(a => a.status !== 200 || !a.type?.startsWith('image/')), output: 'reports/seo-evidence-2026-11-03.json' }));
