import { test } from 'node:test';
import assert from 'node:assert/strict';
import { completedSteps, pageUrl } from './logic.js';

test('each demo step completes after 800 milliseconds, with all five done at 4 seconds', () => {
  assert.equal(completedSteps(799), 0);
  assert.equal(completedSteps(800), 1);
  assert.equal(completedSteps(1600), 2);
  assert.equal(completedSteps(4000), 5);
  assert.equal(completedSteps(8000), 5);
});

test('QR links encode only the current origin and pathname, never query tracking or fragments', () => {
  assert.equal(pageUrl(new URL('https://nhrms.com/scout-lite/?utm_source=qr#demo')), 'https://nhrms.com/scout-lite/');
  assert.equal(pageUrl(new URL('http://localhost:8080/scout-lite')), 'http://localhost:8080/scout-lite');
});