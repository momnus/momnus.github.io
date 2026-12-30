import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The address the site is built for. On a temporary github.io address (SITE_URL) pages ask search engines not to index them.
const site = process.env.SITE_URL ?? 'https://silentcorner.dev';

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en', ru: 'ru' } } })],
  markdown: { shikiConfig: { theme: 'github-dark-dimmed' } },
  devToolbar: { enabled: false },
});
