// Checks the built site: broken internal links and files, missing translations, leaked local paths, long dashes, size limits.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const DIST = path.resolve('dist');
const MB = 1024 * 1024;
const files = (await readdir(DIST, { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => path.relative(DIST, path.join(e.parentPath, e.name)).replaceAll('\\', '/'));
const have = new Set(files);
const problems = [];

let total = 0;
for (const f of files) {
  const { size } = await stat(path.join(DIST, f));
  total += size;
  if (size > 50 * MB) problems.push(`${f}: ${(size / MB).toFixed(0)} MB, GitHub warns above 50 MB and rejects above 100 MB`);
}
if (total > 900 * MB) problems.push(`site is ${(total / MB).toFixed(0)} MB, the GitHub Pages limit is 1 GB`);

const pages = files.filter((f) => f.endsWith('.html'));
const html = new Map(await Promise.all(pages.map(async (f) => [f, await readFile(path.join(DIST, f), 'utf8')])));
const resolve = (p) => (p.endsWith('/') ? `${p}index.html` : p).replace(/^\//, '');

for (const [page, text] of html) {
  for (const [, , raw] of text.matchAll(/\s(href|src|poster)="([^"]+)"/g)) {
    const link = raw.replaceAll('&amp;', '&');
    if (/^(https?:|mailto:|data:)/.test(link)) continue;
    const [target, hash] = decodeURI(link).split('#');
    const file = target ? resolve(target.split('?')[0]) : page;
    if (!have.has(file)) problems.push(`${page}: no file for ${link}`);
    else if (hash && !html.get(file)?.includes(`id="${hash}"`)) problems.push(`${page}: no anchor ${link}`);
  }
  if (page !== '404.html') {
    const twin = page.startsWith('ru/') ? page.slice(3) : `ru/${page}`;
    if (!have.has(twin)) problems.push(`${page}: no translation`);
  }
  const body = text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  if (/[\u2013\u2014]/.test(body)) problems.push(`${page}: long dash near "${body.match(/.{0,30}[\u2013\u2014].{0,20}/)[0]}"`);
  if (/(?:^|[^\w/])(?:work|tools)\/[\w-]+\/[\w./-]+\.(?:mp4|zip|png)|\b[A-Z]:[\\/](?:Users|[\w-]+[\\/]work)\b/i.test(body)) problems.push(`${page}: local path left in the text`);
  if ((text.match(/<h1[\s>]/g) ?? []).length !== 1) problems.push(`${page}: needs exactly one h1`);
}

console.log(`${pages.length} pages, ${files.length} files, ${(total / MB).toFixed(0)} MB`);
if (problems.length) {
  console.error([...new Set(problems)].join('\n'));
  process.exit(1);
}
console.log('check passed');
