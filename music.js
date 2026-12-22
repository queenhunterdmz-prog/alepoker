'use strict';
// ALEPOKER · buscador de canciones en YouTube (con clave de API si existe; si no, lee la página de resultados)
const cache = new Map();
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const parseDur = t => {
  if (!t) return 0;
  const p = String(t).split(':').map(Number);
  return p.reduce((a, b) => a * 60 + b, 0);
};
const isoDur = s => {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '');
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
};
const clean = s => String(s || '').replace(/[<>]/g, '').slice(0, 90);

async function viaApi(q, key) {
  const u = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=10&q=${encodeURIComponent(q)}&key=${key}`;
  const r = await fetch(u); const j = await r.json();
  if (!j.items) throw new Error(j.error ? j.error.message : 'sin resultados');
  const ids = j.items.map(i => i.id.videoId).join(',');
  const d = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${ids}&key=${key}`)).json();
  const dur = Object.fromEntries((d.items || []).map(i => [i.id, isoDur(i.contentDetails.duration)]));
  return j.items.map(i => ({ vid: i.id.videoId, title: clean(i.snippet.title), ch: clean(i.snippet.channelTitle), dur: dur[i.id.videoId] || 0 }));
}

function walk(o, out) {
  if (!o || typeof o !== 'object' || out.length >= 12) return;
  if (o.videoRenderer && o.videoRenderer.videoId) {
    const v = o.videoRenderer;
    const title = v.title && (v.title.runs ? v.title.runs.map(r => r.text).join('') : v.title.simpleText);
    const ch = v.ownerText && v.ownerText.runs ? v.ownerText.runs[0].text : '';
    const len = v.lengthText && (v.lengthText.simpleText || (v.lengthText.accessibility && ''));
    const dur = parseDur(len);
    if (dur > 0) out.push({ vid: v.videoId, title: clean(title), ch: clean(ch), dur });
    return;
  }
  for (const k in o) walk(o[k], out);
}

async function viaPage(q) {
  const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgIQAQ%253D%253D&hl=es&gl=MX`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'es-MX,es;q=0.9', Cookie: 'CONSENT=YES+1' },
  });
  const html = await r.text();
  const m = /var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s.exec(html) || /ytInitialData"\]\s*=\s*(\{.+?\});/s.exec(html);
  if (!m) throw new Error('YouTube no respondió');
  const out = [];
  walk(JSON.parse(m[1]), out);
  return out;
}

async function search(q) {
  q = String(q || '').trim().slice(0, 80);
  if (q.length < 2) return [];
  const k = q.toLowerCase();
  const c = cache.get(k);
  if (c && Date.now() - c.t < 15 * 60e3) return c.r;
  let r;
  if (process.env.YT_API_KEY) { try { r = await viaApi(q, process.env.YT_API_KEY); } catch (e) { r = null; } }
  if (!r) r = await viaPage(q);
  r = r.filter(x => x.dur > 0 && x.dur <= 15 * 60).slice(0, 10);
  cache.set(k, { t: Date.now(), r });
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  return r;
}

module.exports = { search };
