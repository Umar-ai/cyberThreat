import net from 'node:net';
import { finding, ruleScore, buildResult } from './result.js';
import { urlProbability } from '../ai/models.js';
import { extractFeatures, parseUrl } from '../ai/urlFeatures.js';

export function scanUrl(input) {
  const url = parseUrl(input);
  const { vector, info } = extractFeatures(url);
  const p = urlProbability(vector);
  const host = url.hostname;
  const f = [];

  if (url.username || url.password) f.push(finding('high', 'Hidden destination using "@"', 'Text before "@" is ignored by the browser and is used to disguise the real site.'));
  if (net.isIP(host.replace(/[[\]]/g, ''))) f.push(finding('high', 'IP address instead of a domain name', 'Real services rarely ask you to visit a bare IP address.'));
  if (info.lookalike) f.push(finding('high', `Possible imitation of "${info.lookalike}"`, `The domain ${info.domain} looks like ${info.lookalike} but is not its official domain.`));
  if (info.punycode) f.push(finding('high', 'Internationalised (punycode) domain', 'Characters from other alphabets can imitate familiar letters.'));
  if (info.badTld) f.push(finding('medium', `High-risk domain ending ".${info.tld}"`, 'This ending is frequently used in abuse campaigns.'));
  if (info.shortener) f.push(finding('medium', 'Shortened link', 'The final destination is hidden behind a link shortener.'));
  if (info.words.length) f.push(finding(info.words.length > 1 ? 'medium' : 'low', 'Pressure or login words in the link', `Found: ${info.words.join(', ')}`));
  if (url.protocol !== 'https:') f.push(finding('medium', 'No HTTPS encryption', 'Data sent to this address could be read in transit.'));
  if (info.subdomains > 2) f.push(finding('low', 'Many subdomains', 'Long chains of subdomains can bury the real domain.'));
  if (input.length > 90) f.push(finding('low', 'Unusually long link', `${input.length} characters.`));
  if (info.hyphens > 1) f.push(finding('low', 'Several hyphens in the domain', 'Common in throwaway phishing domains.'));

  // Final score: 60% machine-learning model, 40% explainable rules.
  let score = 0.6 * p * 100 + 0.4 * ruleScore(f);
  if (f.some((x) => x.severity === 'high')) score = Math.max(score, 72);
  if (info.official && !url.username) {
    score = Math.min(score, 20);
    f.push(finding('info', 'Recognised official domain', `${info.domain} is on the trusted list.`));
  }
  if (!f.length) f.push(finding('info', 'No warning signs found', 'This does not guarantee the site is safe.'));

  return buildResult({ type: 'url', target: input, score, findings: f, aiProbability: p, meta: { host, domain: info.domain, protocol: url.protocol.replace(':', '') } });
}
