'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('TC-FS-01 the comic and transcript are available without JavaScript', () => {
  const section = html.match(/<section class="block" id="fun-stuff"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, 'Fun Stuff is a static section');
  assert.match(section, /aria-labelledby="h-fun-stuff"/);
  const image = section.match(/<img[^>]+src="assets\/bolts-to-bots\.png"[^>]*>/)?.[0];
  assert.ok(image, 'self-hosted comic is embedded');
  assert.match(image, /alt="[^"]{40,}"/);
  assert.match(image, /width="1024" height="1536"/);
  assert.match(image, /loading="lazy"/);
  assert.match(section, /<a[^>]+href="assets\/bolts-to-bots\.png"[^>]*>View full-size comic<\/a>/);
  assert.match(section, /<details[^>]*>[\s\S]*<summary>Read the comic as text<\/summary>/);
  assert.equal((section.match(/<h4>/g) || []).length, 8);
  assert.match(section, /Three bullets\. Include the outcome\./);
  assert.match(section, /Real career milestones\. Imagined dialogue\./);
  assert.ok(!/<script|<iframe|style=|\son[a-z]+=/i.test(section));
});

test('TC-FS-02 the full-size asset is a real PNG with the declared dimensions', () => {
  const data = fs.readFileSync(path.join(root, 'assets/bolts-to-bots.png'));
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(data.readUInt32BE(16), 1024);
  assert.equal(data.readUInt32BE(20), 1536);
});
