# Silent Corner - site

Static site of [Silent Corner](https://boosty.to/silentcorner): technical game audio, tools and articles. English at `/`, Russian at `/ru/`.
Built with [Astro](https://astro.build), hosted on GitHub Pages.

```
npm ci
npm run dev      # local preview with live reload
npm run build    # build into dist/ and check links, translations and size limits
```

| What | Where |
|---|---|
| Tools: names, texts, download links | `src/data/tools.ts` |
| Portfolio (the page appears with the first entry) | `src/data/work.ts` |
| Interface texts, "About" | `src/data/ui.ts` |
| Links, address of the video folder | `src/data/site.ts` |
| Articles | `src/content/articles/en`, `src/content/articles/ru` |
| Clips and posters | `public/media` |
| Look | `src/styles/site.css` |

Articles are imported, so edit the originals and run the import again:

```
SC_SOURCE=<working repo> SC_WIND=<WindField clips> npm run import
```

Existing clips are not overwritten: delete the old file from `public/media` first. Git keeps every version of a clip, so add finished ones only.

The address is set by `site` in `astro.config.mjs`. On a `github.io` address every page carries `noindex`; with an own domain this goes away by itself.
