import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { finding, buildResult } from './result.js';
import { parseUrl } from '../ai/urlFeatures.js';

// SSRF protection: the server must never be tricked into probing private networks.
const blocked = new net.BlockList();
for (const [ip, prefix] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 3]]) blocked.addSubnet(ip, prefix, 'ipv4');

export function isPublicAddress(address) {
  if (net.isIPv4(address)) return !blocked.check(address, 'ipv4');
  // For IPv6 allow only global unicast, excluding the 6to4 range.
  return net.isIPv6(address) && /^[23]/.test(address) && !address.startsWith('2002:');
}

const HEADERS = [
  ['strict-transport-security', 15, 'medium', 'Missing HSTS header', 'Browsers are not forced to use HTTPS.'],
  ['content-security-policy', 15, 'medium', 'Missing Content-Security-Policy', 'Less protection against cross-site scripting.'],
  ['x-frame-options', 8, 'low', 'Missing clickjacking protection', 'The page may be embedded inside another site.'],
  ['x-content-type-options', 6, 'low', 'Missing X-Content-Type-Options', 'The browser may guess file types.'],
  ['referrer-policy', 4, 'low', 'Missing Referrer-Policy', 'Addresses may leak to other sites.'],
  ['permissions-policy', 4, 'low', 'Missing Permissions-Policy', 'Camera, location and other features are not restricted.'],
];

async function request(url) {
  const host = url.hostname.replace(/[[\]]/g, '');
  const found = await dns.lookup(host, { all: true }).catch(() => []);
  if (!found.length) throw new Error('That website could not be found.');
  if (!found.every((a) => isPublicAddress(a.address))) throw new Error('Private or local network addresses cannot be scanned.');
  if (url.port && !['80', '443'].includes(url.port)) throw new Error('Only the standard web ports can be scanned.');
  const { address, family } = found[0];
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).request(
      url,
      {
        method: 'GET',
        rejectUnauthorized: false, // we want to report bad certificates, not crash on them
        headers: { 'User-Agent': 'AI-Threat-Scanner/1.0' },
        // Connect to the address that was just checked (prevents DNS rebinding).
        lookup: (_h, opts, cb) => (opts.all ? cb(null, [{ address, family }]) : cb(null, address, family)),
        agent: false,
      },
      (res) => {
        const socket = res.socket;
        const cert = url.protocol === 'https:' ? socket.getPeerCertificate() : null;
        resolve({ status: res.statusCode, headers: res.headers, cert, authorized: socket.authorized, authError: socket.authorizationError });
        res.destroy();
      }
    );
    req.setTimeout(8000, () => req.destroy(new Error('timeout')));
    req.on('error', () => reject(new Error('Could not connect to that website.')));
    req.end();
  });
}

export async function scanWebsite(input) {
  const url = parseUrl(input);
  if (!/^https?:\/\//i.test(input.trim())) url.protocol = 'https:';
  const res = await request(url);
  const f = [];
  let score = 0;
  const add = (points, ...args) => ((score += points), f.push(finding(...args)));
  let daysLeft;

  if (url.protocol !== 'https:') add(40, 'high', 'No HTTPS', 'Traffic is not encrypted.');
  else {
    if (!res.authorized) add(70, 'high', 'Invalid security certificate', String(res.authError));
    if (res.cert?.valid_to) {
      daysLeft = Math.floor((new Date(res.cert.valid_to) - Date.now()) / 86400000);
      if (daysLeft >= 0 && daysLeft < 14) add(10, 'medium', 'Certificate expires soon', `${daysLeft} days left.`);
    }
  }
  for (const [header, points, ...args] of HEADERS) {
    const framed = header === 'x-frame-options' && /frame-ancestors/.test(res.headers['content-security-policy'] || '');
    if (!res.headers[header] && !framed && !(header === 'strict-transport-security' && url.protocol !== 'https:')) add(points, ...args);
  }
  if (res.headers['x-powered-by']) add(4, 'low', 'Server technology exposed', String(res.headers['x-powered-by']));
  if (res.status >= 300 && res.status < 400) f.push(finding('info', 'The site redirects', `To ${res.headers.location}. Scan that address too.`));
  if (!f.length) f.push(finding('info', 'Good security configuration', 'All checked protections are present.'));

  return buildResult({ type: 'website', target: url.href, score, findings: f, meta: { status: res.status, certificateDaysLeft: daysLeft, issuer: res.cert?.issuer?.O } });
}
