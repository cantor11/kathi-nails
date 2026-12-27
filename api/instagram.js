import { createHmac, randomBytes } from 'node:crypto';
import { readInstagramPost } from '../src/lib/instagramPost.js';

const endpoint = new URL('https://graph.instagram.com/v26.0/me/media');
endpoint.searchParams.set('fields', 'username,media_type,media_url,thumbnail_url,permalink,timestamp');
endpoint.searchParams.set('limit', '12');

async function loadPosts(token) {
  try {
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}` },
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return [];
    const { data } = await response.json();
    if (!Array.isArray(data)) return [];
    const posts = [];
    for (const item of data.slice(0, 12).filter((item) => item?.username === 'kathi_nails__')
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))) {
      const post = readInstagramPost({
        url: item.permalink,
        image: item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url,
      });
      if (!post || post.url.includes(token) || post.image.includes(token)) continue;
      posts.push(post);
      if (posts.length === 6) break;
    }
    return posts;
  } catch {
    // Keep the public profile fallback without forwarding provider errors.
    return [];
  }
}

// Share one request per warm instance, even during an upstream outage.
let cached;
function recentPosts(token) {
  if (!cached || Date.now() >= cached.until) {
    cached = { until: Date.now() + 30_000, result: loadPosts(token) };
  }
  return cached.result;
}

// Secondary limit for requests that reach this instance after the CDN.
// Rotate the key with the counters and never store raw addresses.
const counters = new Map();
let windowEnd = 0;
let key;
function retryAfter(request) {
  const address = request.headers.get('x-vercel-forwarded-for');
  if (!address || address.length > 64) return 0;
  const now = Date.now();
  if (now >= windowEnd) {
    counters.clear();
    key = randomBytes(32);
    windowEnd = now + 60_000;
  }
  const id = createHmac('sha256', key).update(address).digest('base64');
  const count = counters.get(id) ?? 0;
  if (count >= 30) return Math.ceil((windowEnd - now) / 1000);
  // Bound memory under high cardinality without blocking new visitors.
  if (count || counters.size < 2048) counters.set(id, count + 1);
  return 0;
}

function reject(status, seconds) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (status === 405) headers.set('Allow', 'GET');
  if (seconds) headers.set('Retry-After', String(seconds));
  return new Response(null, { status, headers });
}

export default {
  async fetch(request) {
    if (request.method !== 'GET') return reject(405);
    if (new URL(request.url).search || request.body) return reject(400);
    if (request.headers.get('sec-fetch-site') === 'cross-site') return reject(403);
    const seconds = retryAfter(request);
    if (seconds) return reject(429, seconds);

    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const posts = token ? await recentPosts(token) : [];
    return Response.json({ posts }, {
      headers: {
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Cache-Control': 'public, max-age=60',
        'Vercel-CDN-Cache-Control': `public, max-age=${posts.length ? 900 : 120}`,
      },
    });
  },
};
