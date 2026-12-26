import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../src/search.js';
import { iconFor, formatClock } from '../src/ui.js';

test('search or wander: addresses go there, words are searched', () => {
  const url = t => classify(t)?.kind === 'url' ? classify(t).url : null;
  assert.equal(url('example.com'), 'https://example.com');
  assert.equal(url('github.com/vikram'), 'https://github.com/vikram');
  assert.equal(url('https://x.org/a b'), null);   // a space makes it words
  assert.equal(url('localhost:3000'), 'http://localhost:3000');
  assert.equal(url('192.168.1.1'), 'http://192.168.1.1');
  for (const words of ['weather in hyderabad', 'node.js', '3.14', 'what is 2+2', 'readme.md']) assert.equal(classify(words).kind, 'search', words);
  assert.equal(classify('   '), null);
});

test('shortcut icons for well-known places, a letter for the rest', () => {
  assert.equal(iconFor('https://mail.google.com/', 'Mail'), 'mail');
  assert.equal(iconFor('https://outlook.live.com/', 'Outlook'), 'mail');
  assert.equal(iconFor('https://calendar.google.com/', 'Calendar'), 'calendar');
  assert.equal(iconFor('https://keep.google.com/', 'Notes'), 'notebook-pen');
  assert.equal(iconFor('https://www.notion.so/', 'Notion'), 'notebook-pen');
  assert.equal(iconFor('https://maps.google.com/', 'Maps'), 'map');
  assert.equal(iconFor('https://github.com/vikram', 'GitHub'), 'github');
  assert.equal(iconFor('https://music.youtube.com/', 'Music'), 'music');   // not the YouTube mark
  assert.equal(iconFor('https://www.youtube.com/', 'YouTube'), 'youtube');
  assert.equal(iconFor('https://x.com/', 'X'), 'twitter');
  assert.equal(iconFor('https://www.dropbox.com/', 'Dropbox'), 'cloud');
  assert.equal(iconFor('https://example.org/', 'Example'), null);
});

test('every icon a shortcut can wear, and every one the page draws, is in the bundle', async () => {
  const { LUCIDE, PICKABLE } = await import('../src/icons.js');
  const fs = await import('node:fs');
  for (const [name] of PICKABLE) assert.ok(LUCIDE[name], name);
  const src = ['ui.js', 'settings.js', 'scenes.js'].map(f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
  for (const [, name] of src.matchAll(/icon\('([a-z0-9-]+)'/g)) assert.ok(LUCIDE[name], name);
  for (const [, name] of fs.readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8').matchAll(/, '([a-z0-9-]+)'\],/g)) assert.ok(LUCIDE[name], name);
});

test('the clock in 12 and 24 hours', () => {
  const d = new Date(2026, 9, 19, 13, 2);
  assert.deepEqual(formatClock(d, '24'), { main: '13:02', suffix: '' });
  assert.deepEqual(formatClock(d, '12'), { main: '1:02', suffix: 'pm' });
  assert.deepEqual(formatClock(new Date(2026, 9, 19, 0, 5), '12'), { main: '12:05', suffix: 'am' });
});

test('Surprise me never draws the scene the last tab drew', async () => {
  const { shuffleScene, SCENES } = await import('../src/scenes.js');
  for (const s of SCENES) for (const r of [0, 0.5, 0.999999]) assert.notEqual(shuffleScene(s.id, () => r), s.id);
  const seen = new Set(Array.from({ length: 400 }, (_, i) => shuffleScene(null, () => i / 400)));
  assert.equal(seen.size, SCENES.length);   // and every scene can come up
});
