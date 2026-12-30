import type { ImageMetadata } from 'astro';
import type { Tool } from './tools';

const files = import.meta.glob<{ default: ImageMetadata }>('../content/articles/images/*.png', { eager: true });

/** Interface screenshot of a tool, if it has one. A wrong file name stops the build. */
export function shotOf(tool: Tool): ImageMetadata | undefined {
  if (!tool.image) return undefined;
  const file = files[`../content/articles/images/${tool.image}`];
  if (!file) throw new Error(`No screenshot ${tool.image} for ${tool.slug}`);
  return file.default;
}
