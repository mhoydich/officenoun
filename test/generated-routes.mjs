import { statSync, readFileSync } from 'node:fs';
// Only these absent source pages are intentional build products.
export const generatedRoutes = { '/badge/': 'badge', '/desk/': 'desk' };
export function assertSourceRoute(href) {
  const name = generatedRoutes[href];
  const file = name ? `src/${name}.template.html` : `public${href}index.html`;
  if (!statSync(new URL('../' + file, import.meta.url)).isFile()) throw new Error(`Missing route: ${href}`);
  if (name) {
    const build = readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
    if (!build.includes(name)) throw new Error(`Missing generator: ${href}`);
  }
}
