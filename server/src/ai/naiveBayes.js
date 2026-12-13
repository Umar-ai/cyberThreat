export const tokenize = (text) => {
  const words = text
    .toLowerCase()
    .replace(/https?:\/\/\S+|www\.\S+/g, ' linktoken ')
    .replace(/(rs\.?|pkr|\$|€|£)\s?[\d,]+/g, ' moneytoken ')
    .match(/[a-z']{2,}/g) || [];
  // Single words plus word pairs, so phrases such as "click here" count.
  return [...words, ...words.slice(1).map((w, i) => `${words[i]}_${w}`)];
};

/** Multinomial Naive Bayes text classifier with Laplace smoothing. Label 1 = threat. */
export function trainNaiveBayes(rows) {
  const counts = [new Map(), new Map()];
  const totals = [0, 0];
  const docs = [0, 0];
  const vocab = new Set();
  for (const { text, label } of rows) {
    docs[label]++;
    for (const t of tokenize(text)) {
      counts[label].set(t, (counts[label].get(t) || 0) + 1);
      totals[label]++;
      vocab.add(t);
    }
  }
  const logLikelihood = (t, c) => Math.log(((counts[c].get(t) || 0) + 1) / (totals[c] + vocab.size));

  return (text) => {
    const tokens = tokenize(text).filter((t) => vocab.has(t));
    if (!tokens.length) return { probability: 0.5, words: [] };
    const weights = tokens.map((t) => ({ t, w: logLikelihood(t, 1) - logLikelihood(t, 0) }));
    // Averaging by sqrt(n) stops long messages from always reaching 0% or 100%.
    const z = Math.log(docs[1] / docs[0]) + (2 * weights.reduce((s, x) => s + x.w, 0)) / Math.sqrt(tokens.length);
    const words = [...new Set(weights.filter((x) => x.w > 0.7).sort((a, b) => b.w - a.w).map((x) => x.t.replace('_', ' ')))].slice(0, 6);
    return { probability: 1 / (1 + Math.exp(-z)), words: words.filter((w) => !w.includes('token')) };
  };
}
