import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The address the site is built for. While it is a temporary github.io one, pages ask search engines not to index them.
const site = process.env.SITE_URL ?? 'https://momnus.github.io';

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en', ru: 'ru' } } })],
  markdown: { shikiConfig: { theme: 'github-dark-dimmed' } },
  devToolbar: { enabled: false },
});
