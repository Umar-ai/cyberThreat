const WEIGHTS = { high: 30, medium: 15, low: 6, info: 0 };

export const finding = (severity, title, detail) => ({ severity, title, detail });
export const ruleScore = (findings) => Math.min(100, findings.reduce((s, f) => s + WEIGHTS[f.severity], 0));
export const verdictFor = (score) => (score >= 70 ? 'dangerous' : score >= 35 ? 'suspicious' : 'safe');

export function buildResult({ type, target, score, findings, aiProbability, meta }) {
  const s = Math.round(Math.max(0, Math.min(100, score)));
  const order = { high: 0, medium: 1, low: 2, info: 3 };
  return {
    type,
    target: target.slice(0, 300),
    score: s,
    verdict: verdictFor(s),
    aiProbability,
    findings: [...findings].sort((a, b) => order[a.severity] - order[b.severity]),
    meta,
  };
}
