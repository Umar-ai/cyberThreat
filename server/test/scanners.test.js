import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanUrl } from '../src/scanners/url.js';
import { scanMessage } from '../src/scanners/message.js';
import { scanFile } from '../src/scanners/file.js';
import { isPublicAddress } from '../src/scanners/website.js';

test('normal links are safe', () => {
  for (const u of ['https://www.google.com', 'https://github.com/login', 'https://en.wikipedia.org/wiki/Malware', 'https://example.com', 'nust.edu.pk'])
    assert.equal(scanUrl(u).verdict, 'safe', u);
});
test('phishing links are dangerous', () => {
  for (const u of ['http://paypa1-secure-login.tk/verify', 'http://192.168.10.5/bank/login.php', 'http://www.google.com@evil.xyz/x'])
    assert.equal(scanUrl(u).verdict, 'dangerous', u);
});
test('invalid links are rejected', () => {
  for (const u of ['hello', 'javascript:alert(1)', 'two words.com']) assert.throws(() => scanUrl(u), u);
});
test('messages', () => {
  assert.equal(scanMessage('URGENT: your account is blocked. Send your PIN and OTP now to http://hbl-verify.tk').verdict, 'dangerous');
  assert.equal(scanMessage('Hey, are we meeting at the library tomorrow to finish the assignment?').verdict, 'safe');
});
test('files', () => {
  assert.equal(scanFile('notes.txt', Buffer.from('shopping list')).verdict, 'safe');
  assert.equal(scanFile('invoice.pdf.exe', Buffer.from('MZ....')).verdict, 'dangerous');
  assert.equal(scanFile('photo.jpg', Buffer.from('MZ....')).verdict, 'dangerous');
});
test('private addresses are blocked', () => {
  for (const ip of ['127.0.0.1', '10.0.0.1', '169.254.169.254', '192.168.1.1', '::1', '::ffff:127.0.0.1', 'fe80::1']) assert.equal(isPublicAddress(ip), false, ip);
  assert.equal(isPublicAddress('8.8.8.8'), true);
});
