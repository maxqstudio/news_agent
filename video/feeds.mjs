import {setTimeout as delay} from 'node:timers/promises';
import {XMLParser, XMLValidator} from 'fast-xml-parser';

const feeds = [
  {name: 'ANTARA Terkini', url: 'https://www.antaranews.com/rss/terkini.xml'},
  {name: 'ANTARA Top News', url: 'https://www.antaranews.com/rss/top-news.xml'},
  {name: 'ANTARA Video', url: 'https://www.antaranews.com/rss/video.xml'},
  {name: 'ANTARA Dunia', url: 'https://www.antaranews.com/rss/dunia.xml'},
  {name: 'CNN Indonesia Nasional', url: 'https://www.cnnindonesia.com/nasional/rss'},
  {name: 'CNN Indonesia Internasional', url: 'https://www.cnnindonesia.com/internasional/rss'},
  {name: 'CNA Indonesia', url: 'https://www.cna.id/api/v1/rss-outbound-feed?_format=xml'},
];
const parser = new XMLParser({parseTagValue: false, ignoreAttributes: false, processEntities: false, isArray: (name) => name === 'item'});
const fields = new Map([['&amp;', '&'], ['&quot;', '"'], ['&apos;', "'"], ['&lt;', '<'], ['&gt;', '>'], ['&#39;', "'"]]);

function text(value) {
  const raw = typeof value === 'object' ? value?.['#text'] : value;
  return String(raw ?? '').replace(/&(?:amp|quot|apos|lt|gt|#39);/g, matched => fields.get(matched)).trim();
}

function readItems(xml) {
  if (XMLValidator.validate(xml) !== true) throw new Error('RSS terpotong atau format XML tidak valid');
  const channel = parser.parse(xml).rss?.channel;
  if (!channel) throw new Error('Elemen RSS channel tidak ditemukan');
  return (channel.item ?? []).flatMap(item => {
    const title = text(item.title);
    const links = (Array.isArray(item.link) ? item.link : [item.link]).map(text);
    const guid = text(item.guid);
    const url = links.includes(guid) ? guid : links.find(link => /^https?:\/\//i.test(link));
    const published = text(item.pubDate ?? item['dc:date']);
    const ms = Date.parse(published);
    if (!title || !url) return [];
    return [{title, url, published, publishedAt: Number.isFinite(ms) ? new Date(ms).toISOString() : null}];
  });
}

async function fetchFeed(feed) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(feed.url, {
        signal: AbortSignal.timeout(10000),
        headers: {'User-Agent': 'NewsAgentRSS/1.0', Accept: 'application/rss+xml, application/xml, text/xml'},
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const items = readItems(await response.text());
      items.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
      return {...feed, status: 'berhasil', items: items.slice(0, 18)};
    } catch (error) {
      if (attempt === 1) return {...feed, status: 'gagal', error: error.message, items: []};
      await delay(1500);
    }
  }
}

const result = await Promise.all(feeds.map(fetchFeed));
console.log(JSON.stringify({checkedAt: new Date().toISOString(), feeds: result}, null, 2));
if (result.every(feed => feed.status === 'gagal')) process.exitCode = 1;
