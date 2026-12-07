import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createStorefrontClient } from '../shopify.js';
import { adaptProducts, checkoutLines, optionsFor } from '../shopify-catalog.js';
import { applySocialMetadata, resolveSiteOrigin } from './metadata.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
execFileSync(process.execPath, ['--test', 'tests/campaigns.test.mjs', 'tests/favourites.test.mjs', 'tests/shopify.test.mjs'], {cwd:root,stdio:'inherit'});
for (const path of ['app.js','discovery.js','shopify.js','shopify-catalog.js']) execFileSync(process.execPath,['--check',path],{cwd:root,stdio:'inherit'});
const sourceFiles = ['index.html', 'app.js', 'favourites.js', 'catalog.js', 'shopify.js', 'shopify-catalog.js', 'campaigns.js', 'discovery.js', 'styles.css', 'discovery.css', 'storefront.css', 'favicon.ico'];
const { products } = await import(new URL('../catalog.js', import.meta.url));
const requiredAssets = ['femmora-film.mp4', 'film-poster.jpg', 'femmora-wide-film.mp4', 'wide-film-poster.jpg', 'femmora-logo.png', 'femmora-share-logo.jpg', 'favicon-16x16.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'fonts/dm-sans-400.woff', 'fonts/DM-Sans-OFL.txt', ...products.map((product) => product.image)];

for (const file of [...sourceFiles, ...requiredAssets.map((asset) => `assets/${asset}`)]) {
  const info = await stat(join(root, file));
  if (!info.isFile() || !info.size) throw new Error(`Missing or empty project file: ${file}`);
}
const html = await readFile(join(root, 'index.html'), 'utf8');
if (!html.includes('FEMMORA')) throw new Error('Unexpected entrypoint.');
const origin = resolveSiteOrigin();
const renderedHtml = applySocialMetadata(html, origin);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of sourceFiles) await cp(join(root, file), join(output, file));
await cp(join(root, 'assets'), join(output, 'assets'), { recursive: true });
await writeFile(join(output, 'index.html'), renderedHtml);
const domain = process.env.SHOPIFY_STORE_DOMAIN || '';
const publicToken = process.env.SHOPIFY_PUBLIC_STOREFRONT_TOKEN || '';
if (Boolean(domain) !== Boolean(publicToken)) throw new Error('Incomplete Shopify public configuration');
if (publicToken && (!/^[a-f0-9]{32}$/i.test(publicToken) || !/^[a-z0-9-]+\.myshopify\.com$/i.test(domain))) throw new Error('Invalid public Shopify configuration');
await writeFile(join(output, 'shopify-config.js'), 'export default ' + JSON.stringify({domain, publicToken}) + ';\n');
if (domain && publicToken) {
  const client = createStorefrontClient({domain,publicToken});
  const items = adaptProducts(await client.products());
  console.log('Shopify catalogue smoke check: ' + items.length + ' published products.');
  const sample = items.find(p=>p.id==='femmora-test-dot-halter-mini');
  if (process.env.VERCEL_GIT_COMMIT_REF === 'feat/shopify-integration') {
    if (!sample || !optionsFor(sample).length) throw new Error('Headless test product or variants are not available.');
    const lines = checkoutLines([{id:sample.id,size:optionsFor(sample)[0],quantity:1}], items);
    await client.checkout(lines);
    console.log('Shopify test cart and checkout URL verified; no order or payment submitted.');
  }
}
console.log(`Social preview origin: ${origin}`);
console.log('FEMMORA is ready. Deploy the dist folder, or run npm run preview.');
