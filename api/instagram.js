const endpoint = new URL('https://graph.instagram.com/v26.0/me/media');
endpoint.searchParams.set('fields', 'username,media_type,media_url,thumbnail_url,permalink,timestamp');
endpoint.searchParams.set('limit', '12');

function publicPost(item) {
  if (item.username !== 'kathi_nails__') return false;
  if (!/^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[\w-]+\/?$/.test(item.permalink)) return false;
  const image = item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url;
  return /^https:\/\/[\w.-]+\.(cdninstagram\.com|fbcdn\.net)\//.test(image);
}

export default {
  async fetch(request) {
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    let posts = [];
    if (token) {
      try {
        const response = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(4500),
        });
        if (!response.ok) throw new Error('Instagram unavailable');
        const { data } = await response.json();
        // Only expose public links and thumbnails, never Graph pagination URLs or credentials.
        posts = data.filter(publicPost)
          .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
          .slice(0, 6)
          .map((item) => ({
            url: item.permalink,
            image: item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url,
          }));
      } catch {
        // The client can still load the public profile if access is revoked or Meta is offline.
      }
    }
    return Response.json({ posts }, {
      headers: {
        'Cache-Control': 'public, max-age=60',
        'Vercel-CDN-Cache-Control': `public, max-age=${posts.length ? 900 : 120}`,
      },
    });
  },
};
