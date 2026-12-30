export type Lang = 'en' | 'ru';
export const LANGS: Lang[] = ['en', 'ru'];

// Move all clips to another host by changing this one line.
export const MEDIA = '/media';

export const LINKS = {
  boosty: 'https://boosty.to/silentcorner',
  /** One-time donation: cards in RUB, USD and EUR. */
  donate: 'https://boosty.to/silentcorner/donate',
  linkedin: 'https://www.linkedin.com/in/pavel-rybakov-96104883/',
  github: 'https://github.com/momnus',
  mail: 'momnus@gmail.com',
};

/** Page address in the given language: English lives at the root, Russian under /ru/. */
export const url = (lang: Lang, path = '') => `${lang === 'ru' ? '/ru' : ''}/${path ? `${path}/` : ''}`;

/** Same for [...lang] routes. */
export const langPaths = () => LANGS.map((lang) => ({ params: { lang: lang === 'en' ? undefined : lang }, props: { lang } }));

export const clip = (name: string) => ({
  src: `${MEDIA}/${name}.mp4`,
  poster: `/media/posters/${name}.webp`,
});
