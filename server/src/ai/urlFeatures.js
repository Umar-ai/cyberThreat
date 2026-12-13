const BRANDS = {
  google: ['google.com', 'google.com.pk'], facebook: ['facebook.com'], paypal: ['paypal.com'],
  microsoft: ['microsoft.com'], apple: ['apple.com'], amazon: ['amazon.com'], netflix: ['netflix.com'],
  instagram: ['instagram.com'], whatsapp: ['whatsapp.com'], linkedin: ['linkedin.com'],
  github: ['github.com'], daraz: ['daraz.pk'], easypaisa: ['easypaisa.com.pk'],
  jazzcash: ['jazzcash.com.pk'], hbl: ['hbl.com'],
};
const OTHER_TRUSTED = ['wikipedia.org', 'youtube.com', 'stackoverflow.com', 'mozilla.org', 'mongodb.com'];
const TRUSTED = new Set([...Object.values(BRANDS).flat(), ...OTHER_TRUSTED]);
const WORDS = ['login', 'signin', 'verify', 'secure', 'account', 'update', 'confirm', 'bank', 'password', 'free', 'bonus', 'gift', 'winner', 'claim', 'suspend', 'unlock', 'wallet', 'otp'];
const BAD_TLDS = new Set(['tk', 'ml', 'ga', 'cf', 'gq', 'xyz', 'top', 'click', 'work', 'zip', 'mov', 'buzz', 'icu', 'rest', 'cam']);
const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'ow.ly', 'cutt.ly', 'rebrand.ly', 'shorturl.at']);

export function parseUrl(input) {
  const text = String(input).trim();
  if (!text || /\s/.test(text) || text.length > 2000) throw new Error('Enter a single valid URL.');
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `http://${text}`);
  } catch {
    throw new Error('Enter a single valid URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only http and https links can be scanned.');
  if (!url.hostname.includes('.') && !url.hostname.startsWith('[')) throw new Error('Enter a full domain, such as example.com.');
  return url;
}

export function registeredDomain(host) {
  const p = host.replace(/\.$/, '').split('.');
  const twoPart = p.length > 2 && p.at(-1).length === 2 && ['com', 'co', 'org', 'net', 'edu', 'gov'].includes(p.at(-2));
  return p.slice(twoPart ? -3 : -2).join('.');
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

function findLookalike(host, domain) {
  if (TRUSTED.has(domain)) return null;
  const clean = (s) => s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm');
  const tokens = host.split(/[.-]/).map(clean);
  for (const brand of Object.keys(BRANDS)) {
    const b = clean(brand);
    if (tokens.some((t) => t === b || (b.length > 5 && (t.includes(b) || distance(t, b) === 1)))) return brand;
  }
  return null;
}

export function extractFeatures(url) {
  const host = url.hostname.toLowerCase();
  const isIp = /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.startsWith('[');
  const domain = isIp ? host : registeredDomain(host);
  const tld = isIp ? '' : host.split('.').at(-1);
  const full = url.href.toLowerCase();
  const info = {
    domain,
    tld,
    words: WORDS.filter((w) => full.includes(w)),
    lookalike: isIp ? null : findLookalike(host, domain),
    punycode: host.includes('xn--'),
    badTld: BAD_TLDS.has(tld),
    shortener: SHORTENERS.has(domain),
    subdomains: isIp ? 0 : Math.max(0, host.split('.').length - domain.split('.').length - (host.startsWith('www.') ? 1 : 0)),
    hyphens: (host.match(/-/g) || []).length,
    official: TRUSTED.has(domain),
  };
  const cap = (v, max) => Math.min(v, max) / max;
  const vector = [
    cap(url.href.length, 120),
    cap((host.match(/\./g) || []).length, 5),
    cap(info.hyphens, 4),
    cap((host.match(/\d/g) || []).length, 8),
    cap(info.subdomains, 4),
    cap(info.words.length, 4),
    isIp ? 1 : 0,
    url.username ? 1 : 0,
    url.protocol === 'https:' ? 0 : 1,
    info.badTld ? 1 : 0,
    info.shortener ? 1 : 0,
    info.lookalike ? 1 : 0,
    info.punycode ? 1 : 0,
    url.port ? 1 : 0,
  ];
  return { vector, info };
}
