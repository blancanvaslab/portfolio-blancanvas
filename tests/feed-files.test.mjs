import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { order } = createRequire(import.meta.url)('../js/feed-files.js');
const names = (list) => list.map((f) => f.name);

test('numbers are compared as numbers and capital letters do not matter', () => {
  const got = order(['FEED 10.jpg', 'feed 03.webp', 'Feed 02.png', 'FEED 01.jpg', 'feed 9.jpg']);
  assert.deepEqual(names(got), ['FEED 01.jpg', 'Feed 02.png', 'feed 03.webp', 'feed 9.jpg', 'FEED 10.jpg']);
});
test('the slides of a carousel stay together, in slide order', () => {
  const got = order(['Feed 04.jpg', 'FEED 03 - 2.jpg', 'feed_03_3.jpg', 'FEED 03 - 1.jpg', 'Feed 02.jpg']);
  assert.deepEqual(names(got), ['Feed 02.jpg', 'FEED 03 - 1.jpg', 'FEED 03 - 2.jpg', 'feed_03_3.jpg', 'Feed 04.jpg']);
  assert.deepEqual(got.filter((f) => f.post === 3).map((f) => [f.slide, f.slides]), [[1, 3], [2, 3], [3, 3]]);
  assert.equal(got[1].label, 'Post 03 · slide 1 of 3');
  assert.equal(got[0].label, 'Post 02');
});
test('a name without a number goes last', () => {
  assert.deepEqual(names(order(['bonus.jpg', 'Feed 02.jpg', 'FEED 01.jpg'])), ['FEED 01.jpg', 'Feed 02.jpg', 'bonus.jpg']);
});
test('an Instagram Story set uses its own words and any prefix', () => {
  const got = order(['IGS 03 - 2.webp', 'igs 03 - 1.webp', 'IGS 10.webp', 'Igs 02.webp'], { post: 'Story', slide: 'frame' });
  assert.deepEqual(names(got), ['Igs 02.webp', 'igs 03 - 1.webp', 'IGS 03 - 2.webp', 'IGS 10.webp']);
  assert.deepEqual(got.map((f) => f.label), ['Story 02', 'Story 03 · frame 1 of 2', 'Story 03 · frame 2 of 2', 'Story 10']);
});
