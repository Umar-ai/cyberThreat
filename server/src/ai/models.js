import fs from 'node:fs';
import { trainNaiveBayes } from './naiveBayes.js';
import { trainLogistic } from './logisticRegression.js';
import { extractFeatures, parseUrl } from './urlFeatures.js';

/** Reads a CSV with the header "label,text". label: 1 = threat, 0 = safe. */
function loadCsv(name) {
  return fs
    .readFileSync(new URL(`../../data/${name}`, import.meta.url), 'utf8')
    .split(/\r?\n/)
    .slice(1)
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf(',');
      return { label: Number(line.slice(0, i)), text: line.slice(i + 1).replace(/^"|"$/g, '').replace(/""/g, '"') };
    });
}

// Fixed-seed shuffle so the reported metrics are reproducible.
function shuffle(rows) {
  let seed = 42;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const a = [...rows];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function evaluate(rows, train) {
  const data = shuffle(rows);
  const cut = Math.floor(data.length * 0.8);
  const predict = train(data.slice(0, cut));
  const m = { tp: 0, tn: 0, fp: 0, fn: 0 };
  for (const row of data.slice(cut)) {
    const yes = predict(row.text) >= 0.5;
    m[yes ? (row.label ? 'tp' : 'fp') : row.label ? 'fn' : 'tn']++;
  }
  const precision = m.tp / (m.tp + m.fp || 1);
  const recall = m.tp / (m.tp + m.fn || 1);
  return {
    samples: rows.length,
    testSamples: data.length - cut,
    accuracy: (m.tp + m.tn) / (data.length - cut),
    precision,
    recall,
    f1: (2 * precision * recall) / (precision + recall || 1),
    confusion: m,
  };
}

const vec = (u) => extractFeatures(parseUrl(u)).vector;
const fitUrls = (rows) => {
  const model = trainLogistic(rows.map((r) => vec(r.text)), rows.map((r) => r.label));
  return (u) => model(vec(u));
};
const fitMessages = (rows) => {
  const model = trainNaiveBayes(rows);
  return (t) => model(t).probability;
};

const urlRows = loadCsv('urls.csv');
const messageRows = loadCsv('messages.csv');

export const metrics = {
  url: { algorithm: 'Logistic Regression (14 link features)', ...evaluate(urlRows, fitUrls) },
  message: { algorithm: 'Multinomial Naive Bayes (words and word pairs)', ...evaluate(messageRows, fitMessages) },
};

// The live models are trained on the full datasets.
export const urlProbability = trainLogistic(urlRows.map((r) => vec(r.text)), urlRows.map((r) => r.label));
export const classifyMessage = trainNaiveBayes(messageRows);
