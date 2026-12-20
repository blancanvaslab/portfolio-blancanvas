// Encrypt monitoring artifacts because this repository is public.
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const [operation, input, output] = process.argv.slice(2);
try {
  if (operation === 'summary') {
    const { report } = JSON.parse(readFileSync(input, 'utf8'));
    const rows = Object.values(report.urls);
    const errors = rows.filter(row => Object.keys(row).some(k => k.endsWith('_error'))).length;
    const google = rows.filter(row => row.google?.verdict === 'PASS').length;
    const bing = rows.filter(row => row.bing?.evidence === 'crawl_observed').length;
    const text = [
      '## Blancanvas USI monitoring',
      `- Public sitemap URLs: ${report.sitemap_count}`,
      `- Google PASS verdicts: ${google}`,
      `- Bing crawl evidence: ${bing}`,
      `- URL errors: ${errors}`,
      `- New / updated / removed: ${report.changes.new.length} / ${report.changes.updated.length} / ${Object.keys(report.changes.removed_from_sitemap).length}`,
      '- AI citations: unverified. Crawler probes are simulated.',
      '- Detailed results are in the encrypted artifact.'
    ].join('\n');
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n');
    else console.log(text);
  } else {
    const key = Buffer.from(process.env.USI_STATE_KEY || '', 'base64');
    if (key.length !== 32) throw new Error('Invalid key');
    if (operation === 'encrypt') {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      const data = Buffer.concat([cipher.update(gzipSync(readFileSync(input), { level: 9 })), cipher.final()]);
      writeFileSync(output, Buffer.concat([Buffer.from('USI2'), iv, cipher.getAuthTag(), data]), { mode: 0o600 });
    } else if (operation === 'decrypt') {
      const data = readFileSync(input);
      const version = data.subarray(0, 4).toString();
      if (!['USI1', 'USI2'].includes(version)) throw new Error('Invalid artifact');
      const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(4, 16));
      decipher.setAuthTag(data.subarray(16, 32));
      const plain = Buffer.concat([decipher.update(data.subarray(32)), decipher.final()]);
      writeFileSync(output, version === 'USI2' ? gunzipSync(plain) : plain, { mode: 0o600 });
    } else throw new Error('Unknown operation');
  }
} catch {
  console.error('USI artifact operation failed. Check the key and artifact.');
  process.exitCode = 1;
}
