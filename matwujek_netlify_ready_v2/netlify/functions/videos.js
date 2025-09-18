const https = require('https');
const CHANNEL_ID = process.env.CHANNEL_ID || 'UCLJqcnN62sYwxu6qgQdwbqw'; // MatWujek

function fetchText(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function parseFeed(xml) {
  const items = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let m;
  while ((m = entryRegex.exec(xml))) {
    const entry = m[1];
    const id = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = (entry.match(/<title>([^<]+)<\/title>/) || [])[1];
    const desc = (entry.match(/<media:description[^>]*>([\s\S]*?)<\/media:description>/) || [])[1] || "";
    if (!id || !title) continue;
    const url = `https://www.youtube.com/watch?v=${id}`;
    let chapter = null, topic = null;
    const dline = desc.replace(/\r/g,'').split("\n");
    for (const line of dline) {
      const l = line.trim();
      const dz = l.match(/\b(?:Dzia[łl]|Chapter)\s*[:\-–]\s*(.+)$/i);
      if (dz && !chapter) chapter = dz[1].trim();
      const tp = l.match(/\b(?:Temat|Topic)\s*[:\-–]\s*(.+)$/i);
      if (tp && !topic) topic = tp[1].trim();
    }
    items.push({ yt_id:id, title, url, chapter, topic });
  }
  return items;
}

exports.handler = async () => {
  try {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
    const xml = await fetchText(feedUrl);
    const items = parseFeed(xml);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify(items)
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message || String(err) })
    };
  }
};
