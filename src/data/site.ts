export type Lang = 'en' | 'ru';
export const LANGS: Lang[] = ['en', 'ru'];

// Move all clips to another host by changing this one line.
export const MEDIA = '/media';

export const LINKS = {
  boosty: 'https://boosty.to/silentcorner',
  patreon: 'https://www.patreon.com/c/SilentCorner',
  github: 'https://github.com/momnus',
  mail: 'momnus@gmail.com',
  allTools: {
    en: 'https://boosty.to/silentcorner/posts/bb112b7c-b448-4b73-af8a-5d83098516b8',
    ru: 'https://boosty.to/silentcorner/posts/0e3cfba8-32db-4efa-9087-ac3002bc6da1',
  },
};

/** Page address in the given language: English lives at the root, Russian under /ru/. */
export const url = (lang: Lang, path = '') => `${lang === 'ru' ? '/ru' : ''}/${path ? `${path}/` : ''}`;

/** Same for [...lang] routes. */
export const langPaths = () => LANGS.map((lang) => ({ params: { lang: lang === 'en' ? undefined : lang }, props: { lang } }));

export const clip = (name: string) => ({
  src: `${MEDIA}/${name}.mp4`,
  poster: `/media/posters/${name}.webp`,
});
