import crypto from 'node:crypto';
import path from 'node:path';
import { finding, ruleScore, buildResult } from './result.js';

const RUNNABLE = new Set(['exe', 'dll', 'scr', 'bat', 'cmd', 'com', 'msi', 'ps1', 'vbs', 'js', 'jar', 'apk', 'sh', 'hta', 'lnk']);
const MACRO = new Set(['docm', 'xlsm', 'pptm']);
const MAGIC = { pdf: '25504446', png: '89504e47', jpg: 'ffd8ff', jpeg: 'ffd8ff', gif: '47494638', zip: '504b', docx: '504b', xlsx: '504b', pptx: '504b' };
const PATTERNS = [
  [/powershell(\.exe)?\s+[^\n]{0,80}-(enc|encodedcommand|nop|w\s+hidden)/i, 'high', 'Hidden PowerShell command'],
  [/(WScript\.Shell|CreateObject\(|ActiveXObject)/i, 'medium', 'Windows scripting objects'],
  [/\b(eval|exec)\s*\(\s*(atob|base64_decode|unescape|Buffer\.from)/i, 'high', 'Runs decoded (obfuscated) code'],
  [/(rm\s+-rf\s+\/|del\s+\/[sfq]\s|format\s+c:)/i, 'high', 'Destructive system command'],
  [/(AutoOpen|Document_Open|vbaProject)/i, 'medium', 'Auto-running macro'],
  [/\/(JavaScript|OpenAction|Launch)\b/, 'medium', 'PDF with active content'],
];

function entropy(buf) {
  const freq = new Array(256).fill(0);
  for (const byte of buf) freq[byte]++;
  return freq.reduce((h, n) => (n ? h - (n / buf.length) * Math.log2(n / buf.length) : h), 0);
}

/** Static analysis only: the file is never executed or saved to disk. */
export function scanFile(name, buf) {
  const parts = name.toLowerCase().split('.');
  const ext = parts.length > 1 ? parts.at(-1) : '';
  const head = buf.subarray(0, 8).toString('hex');
  const text = buf.toString('latin1');
  const bits = buf.length ? entropy(buf) : 0;
  const f = [];

  const eicar = text.includes('EICAR-STANDARD-ANTIVIRUS-TEST-FILE');
  if (eicar) f.push(finding('high', 'EICAR antivirus test signature', 'The standard harmless file used to test malware scanners.'));
  if (RUNNABLE.has(ext)) f.push(finding('medium', `Runnable file type ".${ext}"`, 'Opening it can execute code on your computer.'));
  if (RUNNABLE.has(ext) && parts.length > 2) f.push(finding('high', 'Double file extension', `"${path.basename(name)}" may be posing as a document.`));
  if (MACRO.has(ext)) f.push(finding('medium', 'Macro-enabled Office file', 'Macros are a common way to deliver malware.'));
  const isProgram = head.startsWith('4d5a') || head.startsWith('7f454c46');
  if (isProgram && !RUNNABLE.has(ext)) f.push(finding('high', 'Program disguised as another file', 'The contents are an executable but the name says otherwise.'));
  else if (MAGIC[ext] && !head.startsWith(MAGIC[ext])) f.push(finding('medium', 'Contents do not match the extension', `This does not look like a real .${ext} file.`));
  for (const [re, severity, title] of PATTERNS) if (re.test(text)) f.push(finding(severity, title, 'Matching text was found inside the file.'));
  if (bits > 7.2 && (RUNNABLE.has(ext) || isProgram)) f.push(finding('medium', 'Packed or encrypted program', `Entropy is ${bits.toFixed(2)} out of 8.`));

  let score = ruleScore(f);
  if (f.some((x) => x.severity === 'high')) score = Math.max(score, 75);
  if (eicar) score = 100;
  if (!f.length) f.push(finding('info', 'No warning signs found', 'This is not a full antivirus check.'));

  return buildResult({
    type: 'file', target: name, score, findings: f,
    meta: { sha256: crypto.createHash('sha256').update(buf).digest('hex'), size: buf.length, entropy: Number(bits.toFixed(2)) },
  });
}
