// Shared by the server and the gallery. Keep only the two public fields.
export function readInstagramPost(post) {
  if (typeof post?.url !== 'string' || typeof post.image !== 'string') return null;
  const { url, image } = post;
  if (!/^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[\w-]{1,128}\/?$/.test(url)) return null;
  if (image.length > 4096 || !/^https:\/\/[\w.-]+\.(cdninstagram\.com|fbcdn\.net)\//.test(image)) return null;
  try {
    const src = new URL(image);
    for (const key of src.searchParams.keys()) {
      if (key.toLowerCase() === 'access_token') return null;
    }
    return { url, image: src.href };
  } catch {
    return null;
  }
}
