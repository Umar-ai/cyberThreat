// Rebuilds the sample datasets:  node data/generate.js
// Replace the CSV files with a larger public dataset (same "label,text" header) for stronger results.
import fs from 'node:fs';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

const good = ['google.com', 'github.com', 'wikipedia.org', 'microsoft.com', 'apple.com', 'amazon.com', 'daraz.pk', 'hbl.com', 'bbc.com', 'nytimes.com', 'nust.edu.pk', 'lums.edu.pk', 'hec.gov.pk', 'stackoverflow.com', 'mongodb.com', 'nodejs.org', 'react.dev', 'dawn.com', 'coursera.org', 'dev-community.io', 'my-school.edu', 'openai.com', 'linkedin.com', 'zoom.us'];
const paths = ['', '/', '/about', '/products/shoes', '/docs/getting-started', '/news/2026/technology', '/search?q=laptop', '/courses/web-development', '/contact', '/login', '/account/settings', '/blog/how-to-learn-react', '/en-us/help'];
const brands = ['paypal', 'google', 'facebook', 'apple', 'netflix', 'amazon', 'easypaisa', 'jazzcash', 'hbl', 'microsoft', 'paypa1', 'g00gle', 'faceb00k'];
const words = ['login', 'verify', 'secure', 'account', 'update', 'confirm', 'free', 'bonus', 'claim', 'unlock'];
const tlds = ['tk', 'xyz', 'top', 'click', 'ml', 'cf', 'info', 'com', 'net', 'online'];
const rand = () => Math.floor(rnd() * 36 ** 6).toString(36);

const urls = new Set();
while (urls.size < 300) urls.add(`0,${rnd() < 0.93 ? 'https' : 'http'}://${pick(['', 'www.'])}${pick(good)}${pick(paths)}`);
const bad = [
  () => `http://${pick(brands)}-${pick(words)}.${pick(tlds)}/${pick(words)}`,
  () => `http://${1 + Math.floor(rnd() * 220)}.${Math.floor(rnd() * 255)}.${Math.floor(rnd() * 255)}.${Math.floor(rnd() * 255)}/${pick(brands)}/${pick(words)}.php`,
  () => `https://${pick(words)}.${pick(brands)}.com.${rand()}.${pick(tlds)}/${pick(words)}`,
  () => `http://www.${pick(good)}@${rand()}.${pick(tlds)}/${pick(words)}`,
  () => `https://bit.ly/${rand()}`,
  () => `http://${pick(words)}-${pick(words)}-${rand()}.${pick(tlds)}/index.php?id=${rand()}${rand()}`,
  () => `https://${rand()}.${pick(['tk', 'xyz', 'top', 'click'])}/${pick(words)}`,
];
while (urls.size < 600) urls.add(`1,${pick(bad)()}`);
fs.writeFileSync(new URL('./urls.csv', import.meta.url), `label,text\n${[...urls].join('\n')}\n`);
