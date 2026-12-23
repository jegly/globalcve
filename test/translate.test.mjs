import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toEnglish } from '../src/lib/translate.ts';

const CASES = [
  ['de', 'OpenSSL: Mehrere Schwachstellen ermöglichen Denial of Service', 'OpenSSL: Multiple vulnerabilities allow denial of service'],
  ['de', 'Camunda: Schwachstelle ermöglicht Umgehen von Sicherheitsvorkehrungen', 'Camunda: Vulnerability allows security bypass'],
  ['fr', 'Multiples vulnérabilités dans les produits Mitel (19 novembre 2026)', 'Multiple vulnerabilities in Mitel products'],
  ['fr', "Multiples vulnérabilités dans le noyau Linux d'Ubuntu (11 décembre 2026)", 'Multiple vulnerabilities in the Ubuntu Linux kernel'],
  ['nl', 'NCSC-2026-0584 [1.00] [M/H]  Kwetsbaarheden verholpen in Apple iOS en iPadOS', 'Vulnerabilities fixed in Apple iOS and iPadOS'],
  ['it', 'Risolte vulnerabilità in prodotti Elastic', 'Vulnerabilities fixed in Elastic products'],
  ['sv', 'Kritisk sårbarhet i FortiManager och FortiAnalyzer', 'Critical vulnerability in FortiManager and FortiAnalyzer'],
  ['zh', 'WAVLINK WN536AX6-A OS命令注入漏洞', 'WAVLINK WN536AX6-A OS command injection vulnerability'],
];

for (const [language, original, english] of CASES) {
  test(`${language}: ${english}`, () => assert.equal(toEnglish(original, language), english));
}

test('a title that is only partly understood is left alone', () => {
  assert.equal(toEnglish("Compromission de l'environnement de développement Redis", 'fr'), null);
});
