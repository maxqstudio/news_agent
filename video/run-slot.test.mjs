import assert from 'node:assert/strict';
import {afterEach, test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {getRunSlot} from './run-slot.mjs';

const tempBase = process.env.RUN_SLOT_TEST_TMP || path.join(os.tmpdir(), 'news-agent-run-slot-tests');
const roots = [];

function makeOutputRoot() {
  fs.mkdirSync(tempBase, {recursive: true});
  const root = fs.mkdtempSync(path.join(tempBase, 'case-'));
  roots.push(root);
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('uses the current WIB date and latest started HH00 slot when it is free', () => {
  const root = makeOutputRoot();
  const result = getRunSlot({now: new Date('2026-12-13T02:22:00Z'), outputRoot: root});

  assert.equal(result.currentWib, '2026-12-13 09:22:00 WIB');
  assert.equal(result.date, '2026-12-13');
  assert.equal(result.selectedSlot, '0900');
  assert.equal(result.status, 'ready');
  assert.equal(result.fallbackUsed, false);
  assert.equal(result.relativeFolder, 'output/2026-12-13/0900');
});

test('uses HH30 in the same hour when HH00 is already occupied', () => {
  const root = makeOutputRoot();
  fs.mkdirSync(path.join(root, '2026-12-13', '0900'), {recursive: true});
  const result = getRunSlot({now: new Date('2026-12-13T02:22:00Z'), outputRoot: root});

  assert.equal(result.selectedSlot, '0930');
  assert.equal(result.fallbackUsed, true);
  assert.equal(result.relativeFolder, 'output/2026-12-13/0930');
});

test('does not select another hour when HH00 and HH30 are occupied', () => {
  const root = makeOutputRoot();
  fs.mkdirSync(path.join(root, '2026-12-13', '0900'), {recursive: true});
  fs.mkdirSync(path.join(root, '2026-12-13', '0930'), {recursive: true});
  const result = getRunSlot({now: new Date('2026-12-13T02:22:00Z'), outputRoot: root});

  assert.equal(result.status, 'no_slot');
  assert.equal(result.selectedSlot, null);
  assert.equal(result.relativeFolder, null);
});

test('honours an explicit date and run slot with a same-hour fallback', () => {
  const root = makeOutputRoot();
  fs.mkdirSync(path.join(root, '2026-12-14', '1200'), {recursive: true});
  const result = getRunSlot({
    now: new Date('2026-12-13T02:22:00Z'),
    date: '2026-12-14',
    slot: '1200',
    outputRoot: root,
  });

  assert.equal(result.date, '2026-12-14');
  assert.equal(result.selectedSlot, '1230');
  assert.equal(result.fallbackUsed, true);
});

test('rejects slot identifiers outside HH00 and HH30', () => {
  const root = makeOutputRoot();
  assert.throws(
    () => getRunSlot({now: new Date('2026-12-13T02:22:00Z'), slot: '1205', outputRoot: root}),
    /HH00 or HH30/,
  );
});
