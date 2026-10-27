const { URL } = require('url');
const { JSDOM } = require('jsdom');
const { requestText } = require('./safe-http');

const DDG_LITE_URL = 'https://lite.duckduckgo.com/lite/';
const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8',
};

function normalizeText(str) {
  if (!str) return '';
  return str.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

function calcConfidence(title, query, bonus = 0.05) {
  const normTitle = normalizeText(title);
  const normQuery = normalizeText(query);
  if (!normTitle || !normQuery) return 0.2;

  let base = 0.3;
  if (normTitle === normQuery) {
    base = 0.95;
  } else if (normTitle.includes(normQuery)) {
    const ratio = normQuery.length / normTitle.length;
    base = ratio >= 0.6 ? 0.90 : 0.82;
  } else {
    const qTokens = normQuery.split(' ').filter(Boolean);
    const tTokens = new Set(normTitle.split(' ').filter(Boolean));
    const matched = qTokens.filter(t => tTokens.has(t)).length;
    const overlapRatio = qTokens.length > 0 ? matched / qTokens.length : 0;
    base = 0.35 + (overlapRatio * 0.45);
  }

  const finalScore = Math.min(1.0, Math.max(0.1, Number((base + bonus).toFixed(2))));
  return finalScore;
}

async function searchWattpad(keyword) {
  try {
    const url = `https://www.wattpad.com/api/v3/stories?query=${encodeURIComponent(keyword)}&limit=5`;
    const jsonStr = await requestText(url, { headers: DEFAULT_HEADERS, timeout: 8000 });
    const data = JSON.parse(jsonStr);
    const stories = data && Array.isArray(data.stories) ? data.stories : [];
    return stories.map(story => {
      const title = story.title || 'Untitled Wattpad Story';
      const conf = calcConfidence(title, keyword, 0.08);
      return {
        title,
        url: story.url || `https://www.wattpad.com/story/${story.id}`,
        source: 'Wattpad',
        confidence: conf,
        author: story.user ? story.user.name : undefined,
        snippet: story.description ? story.description.slice(0, 160) + '...' : undefined,
      };
    });
  } catch (err) {
    return [];
  }
}

async function parseDdgLiteOrganic(postBody, sourceLabel, keyword, bonus = 0.05, filterPredicate = null) {
  try {
    const html = await requestText(DDG_LITE_URL, {
      method: 'POST',
      headers: {
        ...DEFAULT_HEADERS,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: postBody,
      timeout: 10000,
    });

    const dom = new JSDOM(html);
    const doc = dom.window.document;
    const rows = Array.from(doc.querySelectorAll('table:last-of-type tr'));
    const results = [];

    for (let i = 0; i < rows.length; i++) {
      const link = rows[i].querySelector('a.result-link');
      if (link) {
        let rawUrl = link.getAttribute('href') || '';
        // shortcut: unwrap DDG click redirect if present, upgrade if format changes
        if (rawUrl.includes('duckduckgo.com/y.js')) continue;
        const title = link.textContent.trim();
        const snippetRow = rows[i + 1];
        const snippet = snippetRow ? snippetRow.querySelector('.result-snippet')?.textContent?.trim() : '';

        if (filterPredicate && !filterPredicate(rawUrl, title)) continue;

        const conf = calcConfidence(title, keyword, bonus);
        results.push({
          title,
          url: rawUrl,
          source: sourceLabel,
          confidence: conf,
          snippet: snippet ? snippet.slice(0, 160) : undefined,
        });
      }
    }
    return results;
  } catch (err) {
    return [];
  }
}

async function searchAO3(keyword) {
  // Query AO3 works via DDG Lite to reliably avoid AO3 direct 403 anti-bot barrier
  const body = `q=${encodeURIComponent(`site:archiveofourown.org/works ${keyword}`)}`;
  return parseDdgLiteOrganic(body, 'AO3', keyword, 0.08, (url) => url.includes('archiveofourown.org/works/'));
}

async function searchDomainHistory(keyword, domains) {
  if (!domains || domains.length === 0) return [];
  const validDomains = domains.slice(0, 2); // Limit to top 2 recent domains for speed
  const combined = [];
  for (const dom of validDomains) {
    const body = `q=${encodeURIComponent(`site:${dom} ${keyword}`)}`;
    const res = await parseDdgLiteOrganic(body, dom, keyword, 0.06);
    combined.push(...res);
  }
  return combined;
}

async function searchWebGeneric(keyword) {
  const body = `q=${encodeURIComponent(`${keyword} truyen novel`)}`;
  return parseDdgLiteOrganic(body, 'Web', keyword, 0.02, (url) => {
    // Exclude noise/social networks
    return !url.includes('facebook.com') && !url.includes('youtube.com') && !url.includes('wikipedia.org');
  });
}

/**
 * Waterfall Smart Omni-Search with early exit when confidence >= 0.85
 */
async function omniSearch(keyword, options = {}) {
  const kw = (keyword || '').trim();
  if (!kw) return { success: true, keyword: '', results: [] };

  const historyDomains = Array.isArray(options.historyDomains) ? options.historyDomains : [];
  let allResults = [];
  const seenUrls = new Set();

  function addResults(list) {
    for (const item of list) {
      if (item.url && !seenUrls.has(item.url)) {
        seenUrls.add(item.url);
        allResults.push(item);
      }
    }
  }

  // 1. Wattpad API
  const wattpadRes = await searchWattpad(kw);
  addResults(wattpadRes);
  if (allResults.length > 0 && Math.max(...allResults.map(r => r.confidence)) >= 0.85) {
    return { success: true, keyword: kw, results: topN(allResults, 5) };
  }

  // 2. AO3 Search
  const ao3Res = await searchAO3(kw);
  addResults(ao3Res);
  if (allResults.length > 0 && Math.max(...allResults.map(r => r.confidence)) >= 0.85) {
    return { success: true, keyword: kw, results: topN(allResults, 5) };
  }

  // 3. Known Domain History
  if (historyDomains.length > 0) {
    const histRes = await searchDomainHistory(kw, historyDomains);
    addResults(histRes);
    if (allResults.length > 0 && Math.max(...allResults.map(r => r.confidence)) >= 0.85) {
      return { success: true, keyword: kw, results: topN(allResults, 5) };
    }
  }

  // 4. Web generic fallback if best score is still moderate
  const bestScore = allResults.length > 0 ? Math.max(...allResults.map(r => r.confidence)) : 0;
  if (bestScore < 0.75) {
    const webRes = await searchWebGeneric(kw);
    addResults(webRes);
  }

  return { success: true, keyword: kw, results: topN(allResults, 5) };
}

function topN(list, n = 5) {
  return list.sort((a, b) => (b.confidence || 0) - (a.confidence || 0)).slice(0, n);
}

module.exports = {
  omniSearch,
  calcConfidence,
  normalizeText,
};
