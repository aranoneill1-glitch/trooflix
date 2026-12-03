// Build-time: fetch 50 verified Unsplash images per tab from the SAME source
// (images.unsplash.com) and generate a local pack. Run: node scripts/fetch-themes.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

function loadKey() {
  if (process.env.UNSPLASH_ACCESS_KEY) return process.env.UNSPLASH_ACCESS_KEY.trim();
  for (const f of ['.env.local', '.env']) {
    if (existsSync(f)) {
      const m = readFileSync(f, 'utf8').match(/^\s*UNSPLASH_ACCESS_KEY\s*=\s*(.+)\s*$/m);
      if (m) return m[1].trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

const KEY = loadKey();
if (!KEY) { console.error('UNSPLASH_ACCESS_KEY not found'); process.exit(1); }

// 4 tab sections. query terms -> Unsplash search.
const TABS = [
  { category: 'nature', label: 'Nature', query: 'nature' },
  { category: 'animals', label: 'Animals', query: 'animals' },
  { category: 'cities', label: 'Cities', query: 'city skyline' },
  { category: 'abstract', label: 'Abstract', query: 'abstract' },
];
const PER_TAB = 100;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function fetchPage(query, page, perPage) {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}&page=${page}&orientation=landscape&content_filter=high&client_id=${KEY}`;
  const res = await fetch(url, { headers: { 'Accept-Version': 'v1' } });
  if (!res.ok) { console.error('Unsplash', res.status, (await res.text()).slice(0, 200)); throw new Error('unsplash ' + res.status); }
  return res.json();
}

const out = { tabs: TABS.map(t => ({ category: t.category, label: t.label })), patterns: [] };
const seen = new Set();

for (const tab of TABS) {
  let got = 0; let page = 1; const perPage = 30; // Unsplash per_page cap = 30
  while (got < PER_TAB) {
    const data = await fetchPage(tab.query, page, perPage);
    const results = data.results || [];
    if (!results.length) break;
    for (const p of results) {
      if (got >= PER_TAB) break;
      const id = `${tab.category}-${p.id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const raw = p.urls?.raw || p.urls?.regular || p.urls?.full;
      if (!raw) continue;
      const image = raw.includes('?') ? raw.split('?')[0] + '?q=80&w=1600&auto=format&fit=crop' : raw + '?q=80&w=1600&auto=format&fit=crop';
      out.patterns.push({
        id,
        label: (p.alt_description || p.description || `${tab.label} ${got + 1}`).slice(0, 60),
        image,
        category: tab.category,
        credit: p.user?.name || '',
        creditUrl: p.user?.links?.html || '',
      });
      got++;
    }
    if (page >= (data.total_pages || 1)) break;
    page++;
    await sleep(1100); // stay within Demo rate limit
  }
  console.log(tab.label, '->', got, 'images');
  await sleep(1100);
}

writeFileSync('public/theme-packs.json', JSON.stringify(out, null, 2));
console.log('wrote public/theme-packs.json total', out.patterns.length);
