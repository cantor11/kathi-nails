import { test } from 'node:test';
import assert from 'node:assert/strict';
import instagram from '../api/instagram.js';

const request = new Request('https://example.org/api/instagram');

test('the instance limit expires and keeps unrelated visitors separate', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const before = process.env.INSTAGRAM_ACCESS_TOKEN;
  delete process.env.INSTAGRAM_ACCESS_TOKEN;
  t.after(() => {
    if (before !== undefined) process.env.INSTAGRAM_ACCESS_TOKEN = before;
  });
  const visit = (address) => instagram.fetch(new Request(request.url, {
    headers: { 'x-vercel-forwarded-for': address },
  }));
  for (let n = 0; n < 30; n++) assert.equal((await visit('192.0.2.1')).status, 200);
  const limited = await visit('192.0.2.1');
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('Retry-After'), '60');
  assert.equal(limited.headers.get('Cache-Control'), 'no-store');
  assert.equal((await visit('192.0.2.2')).status, 200);
  t.mock.timers.tick(60000);
  assert.equal((await visit('192.0.2.1')).status, 200);
});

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
  t.mock.timers.enable({ apis: ['Date'], now: 100000 });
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
  data.unshift(null, { ...data[7], username: 'someone_else' }, { ...data[7], permalink: 'https://example.org' },
    { ...data[7], thumbnail_url: 'https://images.cdninstagram.com/cover.jpg?access_token=example-token' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({
    data, paging: { next: 'https://example.org/?access_token=example-token' },
  }));
  const [response, concurrent] = await Promise.all([instagram.fetch(request), instagram.fetch(request)]);
  const { posts } = await response.json();
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(await concurrent.json(), { posts });
  assert.equal(response.headers.get('Cross-Origin-Resource-Policy'), 'same-origin');
  assert.equal(response.headers.get('Vercel-CDN-Cache-Control'), 'public, max-age=900');
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url.host, 'graph.instagram.com');
  assert.equal(url.searchParams.has('access_token'), false);
  assert.equal(options.headers.Authorization, 'Bearer example-token');
  assert.equal(options.redirect, 'error');
  assert.equal(posts.length, 6);
  assert.deepEqual(posts[0], { url: 'https://www.instagram.com/p/item7/', image: 'https://images.cdninstagram.com/cover.jpg' });
  assert.equal(posts.at(-1).url, 'https://www.instagram.com/p/item2/');
  assert.equal(JSON.stringify(posts).includes('example-token'), false);
  fetch.mock.mockImplementation(async () => new Response('unavailable', { status: 401 }));
  t.mock.timers.tick(30001);
  assert.deepEqual(await (await instagram.fetch(request)).json(), { posts: [] });
  assert.deepEqual(await (await instagram.fetch(request)).json(), { posts: [] });
  assert.equal(fetch.mock.callCount(), 2);
});

test('unsupported requests are never cached or forwarded', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail());
  for (const [input, status] of [
    [new Request(request.url, { method: 'POST' }), 405],
    [new Request(request.url + '?page=2'), 400],
    [new Request(request.url, { headers: { 'Sec-Fetch-Site': 'cross-site' } }), 403],
  ]) {
    const response = await instagram.fetch(input);
    assert.equal(response.status, status);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.equal(await response.text(), '');
  }
  assert.equal(fetch.mock.callCount(), 0);
});
