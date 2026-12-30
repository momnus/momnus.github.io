// Pulls published articles and demo clips from the private working repo into this site.
// Reads the committed version of each article (git HEAD), so drafts in progress never leak in.
// Usage: SC_SOURCE=<working repo> SC_WIND=<WindField clips> node scripts/import.mjs [--skip-video]
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile, copyFile, stat } from 'node:fs/promises';
import path from 'node:path';

const run = promisify(execFile);
const { SC_SOURCE: SRC, SC_WIND: WIND } = process.env;
if (!SRC || !WIND) throw new Error('Set SC_SOURCE and SC_WIND, see README.md');
const OUT = path.resolve('src/content/articles');
const IMG = path.join(OUT, 'images');
const MEDIA = path.resolve('public/media');
const POSTERS = path.join(MEDIA, 'posters');
const skipVideo = process.argv.includes('--skip-video');

// slug on the site -> [English file, Russian file, first published, updated, topic, related tool]
const ARTICLES = {
  'wwise-get-state-get-rtpc': ['wwise-get-state-get-rtpc-en', 'wwise-get-state-get-rtpc', '2026-12-30', null, 'wwise', 'music-state'],
  'wwise-multiposition-car-music': ['wwise-multiposition-car-music-en', 'wwise-multiposition-car-music', '2026-12-30', null, 'wwise', 'car-music'],
  'fmod-user-properties': ['fmod-user-properties-unity-ue-en', 'fmod-user-properties-unity-ue', '2026-12-29', null, 'fmod', 'fmod-user-properties'],
  'windfield-ue5-geometry-wind': ['windfield-ue5-geometry-wind-en', 'windfield-ue5-geometry-wind', '2026-12-09', '2026-12-30', 'unreal', 'windfield'],
  'windfield-ue5-under-the-hood': ['windfield-ue5-under-the-hood-en', 'windfield-ue5-under-the-hood', '2026-12-09', '2026-12-30', 'unreal', 'windfield'],
  'sc-lowclamp': ['low-end-punch-strip-en', 'low-end-punch-strip-ru', '2026-12-09', '2026-12-22', 'plugins', 'lowclamp'],
  'sc-voxslot': ['mix-unmask-dering-en', 'mix-unmask-dering-ru', '2026-12-09', '2026-12-22', 'plugins', 'voxslot'],
  'sc-aerostage': ['sc-aerostage-en', 'sc-aerostage-ru', '2026-12-09', '2026-12-22', 'plugins', 'aerostage'],
  'sc-trisnap': ['sc-trisnap-en', 'sc-trisnap-ru', '2026-12-09', '2026-12-22', 'plugins', 'trisnap'],
  'sc-endrise': ['sc-endrise-en', 'sc-endrise-ru', '2026-12-09', '2026-12-22', 'plugins', 'endrise'],
  'sc-liveness': ['sc-liveness-en', 'sc-liveness-ru', '2026-12-09', '2026-12-22', 'plugins', 'liveness'],
};

// Clips used by tool pages but not referenced from any article.
const EXTRA_CLIPS = [
  `${SRC}/work/showcase/video/out/sc-tonal-analyzer-1.1.0-en.mp4`,
  `${SRC}/work/showcase/video/out/sc-tonal-analyzer-1.1.0.mp4`,
  `${WIND}/windfield-gust-en.mp4`,
  `${WIND}/windfield-gust.mp4`,
];

const pageOf = new Map(Object.entries(ARTICLES).flatMap(([slug, [en, ru]]) => [[en, `/articles/${slug}/`], [ru, `/ru/articles/${slug}/`]]));
// Screenshots used by tool pages only.
const images = new Set(['fmod-user-properties-studio-panel.png']);
const clips = new Map(); // site file name -> source path
const loops = new Set(); // GIFs turned into silent MP4 loops

const siteName = (p) => path.basename(p).toLowerCase().replaceAll('_', '-');
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

function front(raw, key) {
  const m = raw.match(new RegExp(`^${key}:\\s*"?(.*?)"?\\s*$`, 'm'));
  return m ? m[1] : null;
}

// On Boosty the articles send readers to other posts there. On the site the same places lead to the site's own pages.
const PLUGINS = [['SC LOWCLAMP', 'lowclamp'], ['SC VOXSLOT', 'voxslot'], ['SC AEROSTAGE', 'aerostage'], ['SC TRISNAP', 'trisnap'], ['SC ENDRISE', 'endrise'], ['SC LIVENESS', 'liveness'], ['SC Tonal Analyzer', 'tonal-analyzer']];
const B = String.raw`\(https://boosty\.to/silentcorner[^)]*\)`;
// Boosty posts that are articles on the site as well: a link to the post becomes a link to the article.
const POSTS = {
  'fb2460fe-a2ca-473e-bfd0-bb4210d5fd2f': '/ru/articles/wwise-multiposition-car-music/', 'a0ef74a7-4020-4352-9bfe-3ff26ce406fe': '/articles/wwise-multiposition-car-music/',
  '33e64bed-1b8b-4cb1-b87a-ce0ef0c07067': '/ru/articles/fmod-user-properties/', '01c8a323-84a8-45d7-97f3-0a86acdeab5a': '/articles/fmod-user-properties/',
  '750fbb2d-9dad-4d16-ad47-21d02247b449': '/ru/articles/windfield-ue5-geometry-wind/', 'b0f3d271-1771-4f95-ac40-d59e3d84a8ee': '/articles/windfield-ue5-geometry-wind/',
  '5e1f45c6-be99-4c8e-90a3-5739b996968b': '/ru/articles/windfield-ue5-under-the-hood/', '38d07ead-6e23-456c-82dc-e0ebb965baef': '/articles/windfield-ue5-under-the-hood/',
  'f0161a87-f7ff-4f31-8939-9163579c21cf': '/ru/articles/wwise-get-state-get-rtpc/', 'a92d8602-ec17-4949-86cb-c4b7f6cb2068': '/articles/wwise-get-state-get-rtpc/',
};
function ownLinks(body, lang, tool) {
  const root = lang === 'ru' ? '/ru' : '', page = `${root}/tools/${tool}/`;
  const line = PLUGINS.filter(([, slug]) => slug !== tool).map(([name, slug]) => `[${name}](${root}/tools/${slug}/)`).join(', ');
  const rules = lang === 'ru' ? [
    [`Релизный архив(?:, исходники)? и вся линейка \\*\\*Silent Corner\\*\\* \\([^)]*\\) доступны на \\[Boosty\\]${B}\\.`, `Скачать плагин можно на [его странице](${page}). Остальная линейка **Silent Corner**: ${line}.`],
    [`в архиве к \\[посту на Boosty\\]${B}`, `в [архиве](${page})`],
    [`приложен к \\[посту на Boosty\\]${B}\\. Там же лежат остальные мои инструменты, включая`, `лежит на [странице примеров](${page}). Рядом остальные мои [инструменты](${root}/tools/), включая`],
    [`в \\[посте релиза на Boosty \\(Silent Corner\\)\\]${B}`, `на [странице WindField](${page})`],
    [`технические разборы я выкладываю на \\[Silent Corner\\]${B}`, `технические разборы лежат в разделах [Инструменты](${root}/tools/) и [Статьи](${root}/articles/)`],
    [`\\[архиве(?: на Boosty)?\\]${B}`, `[архиве](${page})`],
    [' А вы читаете что-нибудь из Wwise обратно в игру\\? Расскажите в комментариях[^\\n]*', ''],
    [' А если у вас музыка в движущемся объекте устроена иначе, расскажите в комментариях[^\\n]*', ''],
    [' И отдельно интересно, что на User Properties вешают у вас[^\\n]*', ''],
  ] : [
    [`The release archive(?:, source code,)? and the whole \\*\\*Silent Corner\\*\\* line \\([^)]*\\) are available on \\[Boosty\\]${B}\\.`, `Download the plugin on [its page](${page}). The rest of the **Silent Corner** line: ${line}.`],
    [`in the archive attached to the \\[Boosty post\\]${B}`, `in the [archive](${page})`],
    [`is attached to the \\[Boosty post\\]${B}\\. The rest of my tools live there too, including`, `is on the [examples page](${page}). The rest of my [tools](${root}/tools/) are next to it, including`],
    [`from the \\[WindField v[\\d.]+ release post on Boosty \\(Silent Corner\\)\\]${B}`, `on the [WindField page](${page})`],
    [`technical breakdowns are on \\[Silent Corner\\]${B}`, `technical breakdowns are in [Tools](${root}/tools/) and [Articles](${root}/articles/)`],
    [`\\[archive(?: on Boosty)?\\]${B}`, `[archive](${page})`],
    [' Do you read anything from Wwise back into the game\\? Tell me in the comments[^\\n]*', ''],
    [' And if you handle music in a moving object differently, tell me in the comments[^\\n]*', ''],
    [' And I am genuinely curious what you hang on User Properties[^\\n]*', ''],
  ];
  for (const [from, to] of rules) body = body.replace(new RegExp(from, 'g'), to);
  body = body.replace(/\]\(https:\/\/boosty\.to\/silentcorner\/posts\/([\w-]+)[^)]*\)/g, (all, id) => (POSTS[id] ? `](${POSTS[id]})` : all));
  const left = body.match(/.{0,80}boosty.{0,60}/i);
  if (left) throw new Error(`${lang}/${tool}: a Boosty link is left, add a rule for it: ${left[0]}`);
  // The site has no comments, so the articles do not ask for them here.
  const call = body.match(/.{0,80}(?:в комментариях|in the comments).{0,60}/i);
  if (call) throw new Error(`${lang}/${tool}: the text asks for comments, add a rule for it: ${call[0]}`);
  return body;
}

function convert(text) {
  text = text.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = fm ? fm[1] : '';
  let body = fm ? text.slice(fm[0].length) : text;
  const title = front(meta, 'title') ?? body.match(/^# (.+)$/m)?.[1];
  const description = front(meta, 'meta_description');
  body = body.replace(/^\s*# .+\n/, '');
  // The site has its own language switch.
  body = body.replace(/^\*[^\n]*(?:also available|на английском)[^\n]*\*\n/im, '');
  // "**Video: caption** `work/.../clip.mp4`" becomes a player.
  body = body.replace(/^\*\*(?:Video|Видео):\s*(.+?)\*\*\s*`([^`]+\.mp4)`[ \t]*$/gm, (_, caption, p) => {
    const name = siteName(p);
    // Prefer the master with the higher audio bitrate over the copy squeezed under 10 MB.
    clips.set(name, `${SRC}/${p.replace('/out/boosty/', '/out/')}`);
    const poster = name.replace('.mp4', '.webp');
    const cap = caption.trim().replace(/^./, (c) => c.toUpperCase());
    return `<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/${poster}" src="/media/${name}"></video><figcaption>${esc(cap)}</figcaption></figure>`;
  });
  // "<!-- Boosty, ролик clip.mp4 с подводкой: text -->" marks a clip that was added to the post: the text, then a player.
  body = body.replace(/^<!-- Boosty, ролик ([\w-]+\.mp4) с подводкой: ([\s\S]*?) -->[ \t]*$/gm, (_, file, text) => {
    clips.set(file, `${WIND}/${file}`);
    return `${text}\n\n<figure class="clip"><video controls preload="none" playsinline poster="/media/posters/${file.replace('.mp4', '.webp')}" src="/media/${file}" aria-label="${esc(text.replaceAll('**', ''))}"></video></figure>`;
  });
  // Other comments are notes to self and stay out of the pages.
  body = body.replace(/^<!--[\s\S]*?-->[ \t]*\n+/gm, '');
  body = body.replace(/!\[([^\]]*)\]\(\.\/images\/([^)]+)\)/g, (_, alt, file) => {
    if (file.endsWith('.gif')) {
      loops.add(file);
      return `<figure class="clip"><video class="loop" muted loop playsinline controls preload="metadata" aria-label="${esc(alt)}" src="/media/${file.replace('.gif', '.mp4')}"></video></figure>`;
    }
    images.add(file);
    return `![${alt}](../images/${file})`;
  });
  // Links between articles point at their pages on the site.
  body = body.replace(/\]\(\.\/([\w-]+)\.md(#[^)]*)?\)/g, (all, file, hash = '') => (pageOf.has(file) ? `](${pageOf.get(file)}${hash})` : all));
  return { title, description, body: body.trim() + '\n' };
}

async function pool(items, size, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    while (queue.length) await fn(queue.shift());
  }));
}

const exists = (p) => stat(p).then(() => true, () => false);

await Promise.all([IMG, POSTERS, path.join(OUT, 'en'), path.join(OUT, 'ru')].map((d) => mkdir(d, { recursive: true })));

const jobs = Object.entries(ARTICLES).flatMap(([slug, [en, ru, ...rest]]) => [[slug, 'en', en, rest], [slug, 'ru', ru, rest]]);
await pool(jobs, 6, async ([slug, lang, file, [date, updated, topic, tool]]) => {
  const { stdout } = await run('git', ['-C', SRC, 'show', `HEAD:published/${file}.md`], { maxBuffer: 8e6 });
  const { title, description, body } = convert(stdout);
  if (!title || !description) throw new Error(`${file}: no title or description`);
  const head = { title, description, lang, slug, date, ...(updated && { updated }), topic, tool };
  const yaml = Object.entries(head).map(([k, v]) => `${k === 'slug' ? 'key' : k}: ${JSON.stringify(v)}`).join('\n');
  await writeFile(path.join(OUT, lang, `${slug}.md`), `---\n${yaml}\n---\n\n${ownLinks(body, lang, tool)}`);
});
await Promise.all([...images].map((f) => copyFile(`${SRC}/published/images/${f}`, path.join(IMG, f))));
console.log(`articles: ${jobs.length}, images: ${images.size}, clips: ${clips.size}, loops: ${loops.size}`);

if (!skipVideo) {
  for (const p of EXTRA_CLIPS) clips.set(siteName(p), p);
  const ff = (args) => run('ffmpeg', ['-v', 'error', '-y', ...args]);
  await pool([...clips], 4, async ([name, src]) => {
    const out = path.join(MEDIA, name);
    const poster = path.join(POSTERS, name.replace('.mp4', '.webp'));
    if (!(await exists(src))) { console.error(`MISSING ${src}`); process.exitCode = 1; return; }
    // Streams are copied untouched; only the index moves to the front so playback starts at once.
    if (!(await exists(out))) await ff(['-i', src, '-c', 'copy', '-movflags', '+faststart', out]);
    if (!(await exists(poster))) await ff(['-ss', name.startsWith('sc-') ? '30' : '4', '-i', src, '-frames:v', '1', '-vf', 'scale=1280:-2', '-quality', '82', poster]);
  });
  await pool([...loops], 4, async (file) => {
    const out = path.join(MEDIA, file.replace('.gif', '.mp4'));
    if (await exists(out)) return;
    await ff(['-i', `${SRC}/published/images/${file}`, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', out]);
  });
  // The analyzer has no article yet, so its screenshot is cut out of the clip.
  await ff(['-ss', '30', '-i', path.join(MEDIA, 'sc-tonal-analyzer-1.1.0-en.mp4'), '-frames:v', '1', '-vf', 'crop=1320:824:300:28', path.join(IMG, 'sc-tonal-analyzer-ui.png')]);
  console.log('media ready');
}
