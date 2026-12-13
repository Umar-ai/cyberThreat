import { classifyMessage } from '../ai/models.js';
import { finding, ruleScore, buildResult } from './result.js';
import { scanUrl } from './url.js';

const RULES = [
  [/\b(urgent|immediately|within \d+ ?(hours?|minutes?)|act now|expires? (today|soon)|final warning|last chance)\b/i, 'medium', 'Creates urgency', 'Rushing you is a classic social-engineering tactic.'],
  [/\b(otp|one[- ]time (password|code)|pin code|cvv|password|card (number|details)|cnic)\b.{0,60}\b(send|share|reply|enter|confirm|verify|provide)|\b(send|share|reply|enter|confirm|verify|provide)\b.{0,60}\b(otp|one[- ]time (password|code)|pin|cvv|password|card (number|details)|cnic)\b/i, 'high', 'Asks for secret information', 'Banks and real services do not ask for passwords, PINs or OTPs by message.'],
  [/\b(you (have )?won|winner|lottery|prize|jackpot|free (gift|iphone|money)|inheritance)\b/i, 'medium', 'Too-good-to-be-true reward', 'Unexpected prizes are a common lure.'],
  [/\b(account|card|sim)\b.{0,40}\b(suspended|blocked|locked|closed|disabled)\b/i, 'medium', 'Threatens your account', 'Fear of losing access is used to make you click.'],
  [/\b(gift ?cards?|bitcoin|crypto|western union|processing fee|registration fee)\b/i, 'medium', 'Unusual payment request', 'These payment methods are hard to reverse.'],
  [/\bdear (customer|user|sir|madam|member)\b/i, 'low', 'Generic greeting', 'The sender may not know who you are.'],
];

export function scanMessage(text) {
  const { probability, words } = classifyMessage(text);
  const f = RULES.filter(([re]) => re.test(text)).map(([, ...args]) => finding(...args));

  const links = (text.match(/\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi) || []).slice(0, 5);
  let worstLink = 0;
  for (const link of links) {
    try {
      const r = scanUrl(link.replace(/[.,!?]+$/, ''));
      worstLink = Math.max(worstLink, r.score);
      if (r.verdict !== 'safe') f.push(finding(r.verdict === 'dangerous' ? 'high' : 'medium', `Risky link (${r.score}/100)`, r.target));
    } catch {
      /* text that only looks like a link */
    }
  }
  if (words.length && probability >= 0.5) f.push(finding('info', 'Words that influenced the AI', words.join(', ')));

  let score = 0.65 * probability * 100 + 0.35 * ruleScore(f);
  if (f.some((x) => x.severity === 'high')) score = Math.max(score, 70);
  score = Math.max(score, worstLink * 0.9);
  if (!f.length) f.push(finding('info', 'No warning signs found', 'Still check the sender before acting.'));

  return buildResult({ type: 'message', target: text.replace(/\s+/g, ' ').slice(0, 120), score, findings: f, aiProbability: probability, meta: { links: links.length, characters: text.length } });
}
