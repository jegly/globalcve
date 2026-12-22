import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CVE_ID, matches, parseQuery, upstreamKeywords } from '../src/lib/query.ts';

const hit = (query, text) => matches(text, parseQuery(query));

test('words must all match, in any order and case', () => {
  assert.ok(hit('heap OpenSSL', 'OpenSSL heap overflow'));
  assert.ok(!hit('openssl heap', 'OpenSSL stack overflow'));
});

test('quotes match a phrase', () => {
  assert.ok(hit('"buffer overflow"', 'a buffer overflow in x'));
  assert.ok(!hit('"buffer overflow"', 'overflow of a buffer'));
});

test('minus excludes words and phrases', () => {
  assert.ok(!hit('linux -android', 'Linux on Android'));
  assert.ok(!hit('linux -"use after free"', 'linux use after free'));
  assert.ok(hit('linux -', 'linux'));
});

test('pipe matches either, and each group must match', () => {
  assert.ok(hit('nginx|apache', 'Apache httpd'));
  assert.ok(!hit('nginx|apache rce|xss', 'Apache httpd'));
});

test('hyphens inside a word are not exclusions', () => {
  assert.deepEqual(parseQuery('mod-security').all, ['mod-security']);
});

test('alternatives become separate upstream searches', () => {
  assert.deepEqual(upstreamKeywords(parseQuery('http nginx|apache')), ['http nginx', 'http apache']);
  assert.deepEqual(upstreamKeywords(parseQuery('-only')), []);
});

test('CVE IDs are recognised in any case', () => {
  assert.ok(CVE_ID.test('cve-2021-44228'));
  assert.ok(!CVE_ID.test('CVE-2021-1'));
});
