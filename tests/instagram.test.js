import { test } from 'node:test';
import assert from 'node:assert/strict';
import instagram from '../api/instagram.js';

const request = new Request('https://example.org/api/instagram');

test('an unconnected account does not call Meta', async (t) => {
  const before = process.env.INSTAGRAM_ACCESS_TOKEN;
  t.after(() => {
    if (before === undefined) delete process.env.INSTAGRAM_ACCESS_TOKEN;
    else process.env.INSTAGRAM_ACCESS_TOKEN = before;
  });
  delete process.env.INSTAGRAM_ACCESS_TOKEN;
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail());
  assert.deepEqual(await (await instagram.fetch(request)).json(), { posts: [] });
  assert.equal(fetch.mock.callCount(), 0);
});

test('only the latest six public previews are returned, including video covers', async (t) => {
  const before = process.env.INSTAGRAM_ACCESS_TOKEN;
  process.env.INSTAGRAM_ACCESS_TOKEN = 'example-token';
  t.after(() => {
    if (before === undefined) delete process.env.INSTAGRAM_ACCESS_TOKEN;
    else process.env.INSTAGRAM_ACCESS_TOKEN = before;
  });
  const data = Array.from({ length: 8 }, (_, i) => ({
    username: 'kathi_nails__',
    timestamp: `2026-12-0${i + 1}T00:00:00Z`,
    media_url: `https://images.cdninstagram.com/${i}.jpg`,
    media_type: i === 7 ? 'VIDEO' : 'IMAGE',
    thumbnail_url: 'https://images.cdninstagram.com/cover.jpg',
    permalink: `https://www.instagram.com/p/item${i}/`,
  }));
  data.unshift({ ...data[7], username: 'someone_else' }, { ...data[7], permalink: 'https://example.org' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({
    data, paging: { next: 'https://example.org/?access_token=example-token' },
  }));
  const response = await instagram.fetch(request);
  const { posts } = await response.json();
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url.host, 'graph.instagram.com');
  assert.equal(url.searchParams.has('access_token'), false);
  assert.equal(options.headers.Authorization, 'Bearer example-token');
  assert.equal(posts.length, 6);
  assert.deepEqual(posts[0], { url: 'https://www.instagram.com/p/item7/', image: 'https://images.cdninstagram.com/cover.jpg' });
  assert.equal(posts.at(-1).url, 'https://www.instagram.com/p/item2/');
  assert.equal(JSON.stringify(posts).includes('example-token'), false);
  fetch.mock.mockImplementation(async () => new Response('unavailable', { status: 401 }));
  assert.deepEqual(await (await instagram.fetch(request)).json(), { posts: [] });
});
