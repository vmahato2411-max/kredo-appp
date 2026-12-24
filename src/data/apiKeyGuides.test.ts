import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { API_KEY_GUIDES } from './apiKeyGuides';

test('API_KEY_GUIDES defines valid sequential YouTube steps with existing local images', () => {
  const yt = API_KEY_GUIDES.youtube;
  assert.equal(yt.id, 'youtube');
  assert.equal(yt.steps.length, 9);

  yt.steps.forEach((step, idx) => {
    assert.equal(step.stepNumber, idx + 1);
    assert.ok(step.title.trim().length > 0);
    assert.ok(step.instruction.trim().length > 0);
    assert.ok(step.actionUrl.startsWith('https://console.cloud.google.com/'));
    assert.ok(step.expectedFilename.endsWith('.png'));
    assert.ok(step.imageUrl && step.imageUrl.startsWith('/assets/aistudio/'));

    const diskPath = path.join(process.cwd(), 'public', step.imageUrl.replace(/^\//, ''));
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Expected screenshot asset to exist at ${diskPath}`
    );
  });
});

test('API_KEY_GUIDES defines valid RapidAPI Instagram steps with uploaded screenshots', () => {
  const ig = API_KEY_GUIDES.instagram;
  assert.equal(ig.id, 'instagram');
  assert.equal(ig.steps.length, 3);

  ig.steps.forEach((step, idx) => {
    assert.equal(step.stepNumber, idx + 1);
    assert.ok(step.actionUrl.startsWith('https://rapidapi.com/'));
    assert.ok(step.expectedFilename.startsWith('ig-'));
    if (step.stepNumber === 2) {
      assert.equal(step.imageUrl, null);
    } else {
      assert.ok(step.imageUrl && step.imageUrl.startsWith('/assets/aistudio/'));
      const diskPath = path.join(process.cwd(), 'public', step.imageUrl.replace(/^\//, ''));
      assert.equal(
        fs.existsSync(diskPath),
        true,
        `Expected screenshot asset to exist at ${diskPath}`
      );
    }
  });
});
