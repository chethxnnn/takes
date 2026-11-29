/**
 * Build-time SEO and GEO (generative engine optimisation).
 *
 * The site is a single page app, so search engines and AI crawlers that do not
 * run JavaScript would see an empty page. At build time this plugin reads the
 * live content (Supabase if the keys are set, otherwise src/data/seed.json),
 * fills the {tokens}, and writes into index.html:
 *   - title, description, canonical, Open Graph and Twitter cards
 *   - JSON-LD: ProfilePage + Person + WebSite + the projects
 *   - a readable copy of the whole portfolio inside #root (React replaces it on load)
 * and emits robots.txt, sitemap.xml and llms.txt.
 *
 * Content edits in /admin show up here on the next deploy (see DEPLOY.md, deploy hook).
 */
import { readFileSync, statSync } from 'node:fs';
import seed from '../src/data/seed.json' with { type: 'json' };
import { applyTokens, sortJobs, currentJob } from '../src/lib/facts.js';
import { projectScript } from '../src/lib/narrate.js';

const vis = (a = []) => a.filter((x) => x && x.visible !== false);
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s = '') => String(s).replace(/\*(.+?)\*/g, '$1');
const host = (u = '') => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

function normalise(data) {
  const out = { ...seed };
  for (const key of Object.keys(seed)) {
    const v = data?.[key];
    if (v === undefined || v === null) continue;
    out[key] = Array.isArray(seed[key]) ? (Array.isArray(v) ? v : seed[key]) : { ...seed[key], ...v };
  }
  return out;
}

async function loadContent(env) {
  const url = (env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const key = env.VITE_SUPABASE_ANON_KEY || '';
  if (!url || !key) return { content: normalise(null), source: 'seed' };
  try {
    const headers = key.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 8000);
    // The cleaned public copy (supabase/hardening.sql); the raw table only if it is not set up yet.
    let r = await fetch(`${url}/rest/v1/public_sections?select=key,data`, { headers, signal: ctrl.signal });
    if (r.status === 404) r = await fetch(`${url}/rest/v1/sections?select=key,data`, { headers, signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error(String(r.status));
    const rows = await r.json();
    const obj = {}; rows.forEach((x) => { if (!x.key.startsWith('_')) obj[x.key] = x.data; });
    return { content: normalise(obj), source: 'supabase' };
  } catch (e) {
    console.warn(`[seo] Supabase unreachable at build (${e.message}), using seed.json`);
    return { content: normalise(null), source: 'seed' };
  }
}

function siteUrl(env) {
  const raw = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '') || 'https://takes-ten.vercel.app';
  return raw.replace(/\/$/, '');
}

function jsonLd(c, url) {
  const p = c.profile; const f = c._facts; const job = currentJob(c);
  const person = {
    '@type': 'Person', '@id': `${url}/#person`, name: p.name, url,
    description: plain(p.bio || p.tagline || ''),
    jobTitle: f.role || undefined,
    worksFor: job ? { '@type': 'Organization', name: job.company } : undefined,
    address: p.location ? { '@type': 'PostalAddress', addressLocality: f.city, addressCountry: (p.location.split(',')[1] || '').trim() || undefined } : undefined,
    email: p.email ? `mailto:${p.email}` : undefined,
    alumniOf: vis(c.education).map((e) => ({ '@type': 'EducationalOrganization', name: e.school })),
    knowsAbout: [...new Set(vis(c.skills).flatMap((g) => g.items || []))],
    sameAs: (p.socials || []).map((s) => s.url).filter(Boolean),
  };
  const projects = vis(c.projects).map((x) => ({
    '@type': x.codeUrl ? 'SoftwareSourceCode' : 'CreativeWork',
    name: x.title, description: plain(x.summary), url: x.liveUrl || x.codeUrl || undefined,
    codeRepository: x.codeUrl || undefined, programmingLanguage: (x.stack || []).slice(0, 6),
    dateCreated: x.year ? String(x.year) : undefined, image: x.image || undefined, author: { '@id': `${url}/#person` },
  }));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${url}/#site`, url, name: `${p.name} · ${c.settings.appName || 'Takes'}`, inLanguage: 'en-IN', publisher: { '@id': `${url}/#person` } },
      { '@type': 'ProfilePage', '@id': `${url}/#page`, url, name: c.settings.siteTitle, about: { '@id': `${url}/#person` }, mainEntity: person, isPartOf: { '@id': `${url}/#site` } },
      { '@type': 'ItemList', name: `Projects by ${p.name}`, itemListElement: projects.map((item, i) => ({ '@type': 'ListItem', position: i + 1, item })) },
    ],
  };
}

function staticBody(c) {
  const p = c.profile;
  const li = (s) => `<li>${s}</li>`;
  const link = (href, text) => (href ? `<a href="${esc(href)}">${esc(text)}</a>` : esc(text));
  return `<main class="seo" id="seo">
<h1>${esc(p.name)}</h1>
<p class="seo-k">${esc(p.headline)} · ${esc(p.location)} · ${esc(p.status)}</p>
<p>${esc(plain(p.lede))}</p>
<p>${esc(plain(p.bio))}</p>
<nav><a href="/edit/${esc(c.settings.defaultSequence || 'pilot')}">Play the portfolio</a> · <a href="/cinema">Watch the film</a> · <a href="/read">Read the screenplay</a> · <a href="/read/resume">Résumé</a> · <a href="/press">Press kit</a> · <a href="/cut">Cut it for a job</a> · <a href="/feed.xml">Podcast</a></nav>
<h2>Projects</h2>
<ul>${vis(c.projects).map((x) => li(`<b>${link(x.liveUrl || x.codeUrl, x.title)}</b> (${esc(x.year)}, ${esc(x.status)}): ${esc(plain(projectScript(x)))} <i>Stack: ${esc((x.stack || []).join(', '))}.</i>${x.codeUrl ? ` ${link(x.codeUrl, 'Source code')}` : ''}`)).join('')}</ul>
<h2>Experience</h2>
<ul>${sortJobs(vis(c.experience)).map((j) => li(`<b>${esc(j.role)}, ${esc(j.company)}</b> (${esc(j.start)} to ${esc(j.end || 'present')}, ${esc(j.location)}). ${esc(j.summary)} ${(j.points || []).map(esc).join(' ')}`)).join('')}</ul>
<h2>Education</h2>
<ul>${vis(c.education).map((e) => li(`<b>${esc(e.degree)}</b>, ${esc(e.school)}, ${esc(e.years)}. ${esc(e.score)} ${esc(e.scoreLabel)}. ${esc(e.notes)}`)).join('')}</ul>
<h2>Skills</h2>
<ul>${vis(c.skills).map((g) => li(`<b>${esc(g.group)}:</b> ${esc((g.items || []).join(', '))}`)).join('')}</ul>
<h2>The story</h2>
${vis(c.chapters).map((ch) => `<h3>${esc(ch.title)} <small>${esc(ch.when)}</small></h3><p>${esc(ch.text)}</p>`).join('\n')}
<h2>Channels</h2>
<ul>${vis(c.channels).map((x) => li(`${link(x.url, `${x.name} (${x.platform}, ${x.handle})`)}: ${esc(x.description)}`)).join('')}</ul>
<h2>Contact</h2>
<p>${p.email ? `${link(`mailto:${p.email}`, p.email)} · ` : ''}${(p.socials || []).map((s) => link(s.url, s.label)).join(' · ')}</p>
</main>`;
}

function llmsTxt(c, url) {
  const p = c.profile;
  const L = [];
  L.push(`# ${p.name}`, '', `> ${plain(p.headline)}. ${plain(p.tagline || '')} Based in ${p.location}. ${p.status}.`, '');
  L.push(plain(p.bio), '');
  L.push('This site (Takes) is an interactive portfolio presented as a video editor: each "edit" plays the portfolio like a film, and /read shows it as a screenplay.', '');
  L.push('## Key pages', `- [Home: all edits](${url}/)`, `- [The film: an animated short of the whole story](${url}/cinema)`, `- [Screenplay, full text](${url}/read)`, `- [Résumé](${url}/read/resume)`, `- [Interview, Q&A format](${url}/read/interview)`, `- [Newspaper format](${url}/read/newspaper)`, `- [Press kit: fact sheet, synopsis, Q&A](${url}/press)`, `- [Cut it for a job: paste a job description, get a matching edit](${url}/cut)`, `- [The Making Of: the site's own source code and git history as an edit](${url}/edit/making)`, `- [Podcast feed: every chapter narrated](${url}/feed.xml)`, ...vis(c.sequences).map((s) => `- [${s.name}](${url}/edit/${s.id}): ${plain(s.logline)}`), '');
  L.push('## Experience', ...sortJobs(vis(c.experience)).map((j) => `- ${j.role}, ${j.company} (${j.start} to ${j.end || 'present'}, ${j.location}). ${j.summary}`), '');
  L.push('## Projects', ...vis(c.projects).map((x) => `- [${x.title}](${x.liveUrl || x.codeUrl || url}) (${x.year}, ${x.status}): ${plain(x.summary)} Stack: ${(x.stack || []).join(', ')}.${x.codeUrl ? ` Code: ${x.codeUrl}` : ''}`), '');
  L.push('## Education', ...vis(c.education).map((e) => `- ${e.degree}, ${e.school} (${e.years}). ${e.score} ${e.scoreLabel}.`), '');
  L.push('## Skills', ...vis(c.skills).map((g) => `- ${g.group}: ${(g.items || []).join(', ')}`), '');
  L.push('## Story', ...vis(c.chapters).map((ch) => `### ${ch.title} (${ch.when})\n${ch.text}\n`), '');
  L.push('## Contact', ...(p.email ? [`- Email: ${p.email}`] : []), ...(p.socials || []).map((s) => `- ${s.label}: ${s.url}`), `- Résumé: ${p.resumeUrl}`, '');
  return L.join('\n');
}

/**
 * The story as a podcast: every narrated chapter is an episode, with its MP3 as the
 * enclosure. Subscribe in any podcast app with /feed.xml.
 */
function podcast(c, url) {
  let pack = {};
  try { pack = JSON.parse(readFileSync(new URL('../public/voice/voice-pack.json', import.meta.url), 'utf8')); } catch { /* no voices yet */ }
  const p = c.profile; const name = c.settings.appName || 'Takes';
  const base = new Date(`${new Date().getFullYear()}-01-01T09:00:00+05:30`);
  const items = vis(c.chapters).map((ch, i) => {
    const v = pack[ch.id] || (ch.voice?.url ? ch.voice : null);
    if (!v?.url) return null;
    const file = v.url.split('?')[0];
    let size = 0; try { size = statSync(new URL(`../public${file}`, import.meta.url)).size; } catch { /* hosted elsewhere */ }
    const d = Math.round(v.duration || 0);
    const date = new Date(base.getTime() + i * 86400000).toUTCString();
    return `    <item>
      <title>${esc(`${i + 1}. ${ch.title.replace(/\.$/, '')}`)}</title>
      <description>${esc(ch.text)}</description>
      <itunes:summary>${esc(ch.text)}</itunes:summary>
      <enclosure url="${url}${esc(v.url.startsWith('http') ? '' : v.url)}" length="${size}" type="audio/mpeg" />
      <guid isPermaLink="false">${esc(`${ch.id}-${(v.url.split('v=')[1] || '').slice(0, 8)}`)}</guid>
      <pubDate>${date}</pubDate>
      <itunes:duration>${d}</itunes:duration>
      <itunes:episode>${i + 1}</itunes:episode>
      <itunes:explicit>false</itunes:explicit>
      <link>${url}/edit/origin</link>
    </item>`;
  }).filter(Boolean);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${name}: the story of ${p.name}`)}</title>
    <link>${url}/</link>
    <atom:link href="${url}/feed.xml" rel="self" type="application/rss+xml" />
    <description>${esc(`${plain(p.tagline)} The chapters of ${p.name}'s portfolio, narrated. One episode per chapter.`)}</description>
    <language>en-in</language>
    <itunes:author>${esc(p.name)}</itunes:author>
    <itunes:image href="${url}/og.png" />
    <itunes:category text="Technology" />
    <itunes:explicit>false</itunes:explicit>
    <itunes:type>serial</itunes:type>
${items.join('\n')}
  </channel>
</rss>
`;
}

const EXTRA_PAGES = ['/cut', '/multiverse', '/lab', '/press', '/card', '/edit/making'];

export default function seo(env) {
  let content; let url;
  return {
    name: 'takes-seo',
    async buildStart() {
      const { content: raw, source } = await loadContent(env);
      content = applyTokens(raw);
      url = siteUrl(env);
      console.log(`[seo] content from ${source}, site ${url}`);
    },
    async transformIndexHtml(html) {
      if (!content) { content = applyTokens(normalise(null)); url = siteUrl(env); }
      const c = content; const p = c.profile;
      const title = plain(c.settings.siteTitle || `${p.name} · Takes`);
      const desc = plain(c.settings.metaDescription || p.tagline || '');
      const img = `${url}/og.png`;
      const head = [
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(desc)}" />`,
        `<meta name="author" content="${esc(p.name)}" />`,
        `<meta name="robots" content="index, follow, max-image-preview:large" />`,
        `<link rel="canonical" href="${url}/" />`,
        `<link rel="alternate" type="text/plain" title="LLM summary" href="/llms.txt" />`,
        `<link rel="alternate" type="application/rss+xml" title="${esc(`${c.settings.appName || 'Takes'}, the story as a podcast`)}" href="/feed.xml" />`,
        `<meta property="og:type" content="profile" />`,
        `<meta property="og:site_name" content="${esc(c.settings.appName || 'Takes')}" />`,
        `<meta property="og:url" content="${url}/" />`,
        `<meta property="og:title" content="${esc(title)}" />`,
        `<meta property="og:description" content="${esc(desc)}" />`,
        `<meta property="og:image" content="${img}" />`,
        `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="${esc(`${p.name}, ${p.headline}`)}" />`,
        `<meta property="og:locale" content="en_IN" />`,
        `<meta property="profile:first_name" content="${esc(c._facts.firstName)}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${esc(title)}" />`,
        `<meta name="twitter:description" content="${esc(desc)}" />`,
        `<meta name="twitter:image" content="${img}" />`,
        `<script type="application/ld+json">${JSON.stringify(jsonLd(c, url)).replace(/</g, '\\u003c')}</script>`,
      ].join('\n    ');
      return html
        .replace(/<!--seo:head-->[\s\S]*?<!--\/seo:head-->/, head)
        .replace('<div id="root"></div>', `<div id="root">${staticBody(c)}</div>`);
    },
    generateBundle() {
      const c = content; if (!c) return;
      const pages = [...new Set(['/', '/cinema', '/read', '/read/resume', '/read/interview', '/read/newspaper', '/read/comic', '/read/letter', '/read/radio', ...EXTRA_PAGES, ...vis(c.sequences).map((s) => `/edit/${s.id}`)])];
      const today = new Date().toISOString().slice(0, 10);
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((u, i) => `  <url><loc>${url}${u}</loc><lastmod>${today}</lastmod><priority>${i === 0 ? '1.0' : i < 4 ? '0.9' : '0.7'}</priority></url>`).join('\n')}\n</urlset>\n` });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `# Everyone is welcome, search engines and AI assistants alike.\nUser-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /remote/\nDisallow: /for/\n\nSitemap: ${url}/sitemap.xml\n` });
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt(c, url) });
      this.emitFile({ type: 'asset', fileName: 'feed.xml', source: podcast(c, url) });
    },
  };
}
