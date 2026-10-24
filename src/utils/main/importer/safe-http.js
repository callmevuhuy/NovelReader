const http = require('http');
const https = require('https');
const dns = require('dns').promises;
const net = require('net');
const { URL } = require('url');

const MAX_REDIRECTS = 5;
const MAX_RESPONSE_BYTES = 10 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 20000;

function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) {
    const octets = address.split('.').map(Number);
    const [a, b, c] = octets;
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 0 || b === 168)) ||
      (a === 198 && (b === 18 || b === 19 || b === 51) ) ||
      (a === 203 && b === 0 && c === 113));
  }
  if (family === 6) {
    const normalized = address.toLowerCase();
    const first = parseInt(normalized.split(':')[0] || '0', 16);
    return first >= 0x2000 && first <= 0x3fff &&
      !normalized.startsWith('2001:db8:') &&
      !normalized.startsWith('2001:10:') &&
      !normalized.startsWith('2002:');
  }
  return false;
}

async function resolvePublicAddress(hostname) {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (normalized === 'localhost' || normalized.endsWith('.localhost') ||
      normalized.endsWith('.local') || normalized.endsWith('.internal')) {
    throw new Error('Local and internal network URLs are not allowed.');
  }

  const literalFamily = net.isIP(normalized);
  if (literalFamily) {
    if (!isPublicAddress(normalized)) throw new Error('Private or reserved IP addresses are not allowed.');
    return { address: normalized, family: literalFamily };
  }

  let addresses = [];
  try {
    addresses = await dns.lookup(normalized, { all: true, verbatim: true });
  } catch (e) {
    // If system DNS lookup fails or errors, fallback to trusted public resolvers below
  }

  let publicAddress = addresses.find(item => item.family === 4 && isPublicAddress(item.address)) ||
    addresses.find(item => item.family === 6 && isPublicAddress(item.address));

  // If system DNS failed or returned only private/loopback IPs (e.g. 127.0.0.1 from ISP DNS sinkholing),
  // fallback to trusted public resolvers (Cloudflare 1.1.1.1, Google 8.8.8.8)
  if (!publicAddress || addresses.some(item => !isPublicAddress(item.address))) {
    try {
      const { Resolver } = require('dns').promises;
      const resolver = new Resolver();
      resolver.setServers(['1.1.1.1', '8.8.8.8', '1.0.0.1', '8.8.4.4']);
      const resolvedIpv4 = await resolver.resolve4(normalized);
      const validPublic = (resolvedIpv4 || []).filter(ip => isPublicAddress(ip));
      if (validPublic.length > 0) {
        publicAddress = { address: validPublic[0], family: 4 };
      }
    } catch (err) {
      // Ignore fallback resolver errors
    }
  }

  if (!publicAddress) {
    throw new Error('URL host does not resolve exclusively to public IP addresses.');
  }
  return publicAddress;
}

function requestText(rawUrl, options = {}, retries = 2, redirects = 0, deadlineAt) {
  const deadline = deadlineAt || Date.now() + (options.totalTimeout || REQUEST_TIMEOUT_MS);
  const timeoutError = () => new Error('Request exceeded its total time limit.');
  if (Date.now() >= deadline) return Promise.reject(timeoutError());

  let request;
  let timedOut = false;
  const operation = new Promise((resolve, reject) => {
    (async () => {
      let parsed;
      try {
        parsed = new URL(rawUrl);
        if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
          throw new Error('Only public HTTP/HTTPS URLs without embedded credentials are allowed.');
        }
        const address = await resolvePublicAddress(parsed.hostname);
        if (timedOut || Date.now() >= deadline) throw timeoutError();

        // If running inside Electron main process, prefer Chromium's net.fetch for TLS fingerprint and Cloudflare resilience
        let electronNet = null;
        try {
          const electron = require('electron');
          if (electron && electron.net && typeof electron.net.fetch === 'function') {
            electronNet = electron.net;
          }
        } catch (e) {}

        if (electronNet) {
          try {
            const controller = new AbortController();
            const fetchTimeout = Math.min(options.timeout || REQUEST_TIMEOUT_MS, deadline - Date.now());
            const timer = setTimeout(() => controller.abort(), fetchTimeout);
            const fetchRes = await electronNet.fetch(rawUrl, {
              method: options.method || 'GET',
              headers: options.headers || {},
              signal: controller.signal
            });
            clearTimeout(timer);
            const status = fetchRes.status || 0;
            if (status >= 300 && status < 400 && fetchRes.headers.get('location')) {
              if (redirects >= MAX_REDIRECTS) return reject(new Error('Too many redirects; request stopped.'));
              const destination = new URL(fetchRes.headers.get('location'), parsed).href;
              return resolve(requestText(destination, options, retries, redirects + 1, deadline));
            }
            if (status === 403 || status === 429) {
              return reject(new Error(`Blocked by server: HTTP ${status}. Operation stopped.`));
            }
            if (status !== 200) {
              return reject(new Error(`Server returned HTTP ${status} for ${parsed.href}`));
            }
            const text = await fetchRes.text();
            if (text.length > (options.maxBytes || MAX_RESPONSE_BYTES)) {
              return reject(new Error('Response exceeded the 10 MB safety limit.'));
            }
            return resolve(text);
          } catch (netErr) {
            if (timedOut || Date.now() >= deadline) return reject(timeoutError());
            // If net.fetch failed with something other than abort, continue to fallback below
          }
        }

        const transport = parsed.protocol === 'https:' ? https : http;
        const requestTimeout = Math.min(options.timeout || REQUEST_TIMEOUT_MS, deadline - Date.now());
        request = transport.request(parsed, {
          method: options.method || 'GET',
          headers: options.headers || {},
          timeout: requestTimeout,
          lookup: (_hostname, lookupOptions, callback) => lookupOptions.all
            ? callback(null, [address])
            : callback(null, address.address, address.family)
        }, response => {
          const status = response.statusCode || 0;
          if (status >= 300 && status < 400 && response.headers.location) {
            response.resume();
            if (redirects >= MAX_REDIRECTS) return reject(new Error('Too many redirects; request stopped.'));
            const destination = new URL(response.headers.location, parsed).href;
            const nextOptions = { ...options };
            if ([301, 302, 303].includes(status) && nextOptions.method && nextOptions.method !== 'GET') {
              nextOptions.method = 'GET';
              delete nextOptions.body;
            }
            return resolve(requestText(destination, nextOptions, retries, redirects + 1, deadline));
          }
          if (status === 403 || status === 429) {
            response.resume();
            return reject(new Error(`Blocked by server: HTTP ${status}. Operation stopped.`));
          }
          if (status !== 200) {
            response.resume();
            return reject(new Error(`Server returned HTTP ${status} for ${parsed.href}`));
          }

          const chunks = [];
          let size = 0;
          response.on('data', chunk => {
            size += chunk.length;
            if (size > (options.maxBytes || MAX_RESPONSE_BYTES)) {
              request.destroy(new Error('Response exceeded the 10 MB safety limit.'));
              return;
            }
            chunks.push(chunk);
          });
          response.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        });

        request.on('timeout', () => request.destroy(new Error(`Request timed out after ${requestTimeout}ms.`)));
        request.on('error', async error => {
          if (timedOut) return reject(timeoutError());
          if (retries > 0 && ['ECONNRESET', 'ETIMEDOUT', 'EPIPE'].includes(error.code)) {
            if (Date.now() + 1000 >= deadline) return reject(timeoutError());
            await new Promise(done => setTimeout(done, 1000));
            if (timedOut || Date.now() >= deadline) return reject(timeoutError());
            try { resolve(await requestText(rawUrl, options, retries - 1, redirects, deadline)); }
            catch (retryError) { reject(retryError); }
          } else reject(error);
        });
        if (options.body) request.write(options.body);
        request.end();
      } catch (error) {
        reject(error);
      }
    })();
  });

  let timer;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      if (request) request.destroy(timeoutError());
      reject(timeoutError());
    }, deadline - Date.now());
  });
  return Promise.race([operation, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { requestText, isPublicAddress };
