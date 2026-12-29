import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const read = file => fs.readFile(file, 'utf8');
const version = JSON.parse(await read('package.json')).version;
const { t, MESSAGES } = await import(`../js/i18n.js?v=${version}`);
const originalMessages = JSON.stringify(MESSAGES);
await import(`../js/ui/site-search-copy.js?v=${version}`);
await import(`../js/jordrav/messages.js?v=${version}`);
const pages = { da: 'ravjagt.html', de: 'bernsteinsuche.html', en: 'amber-hunting.html' };
// Keep negative link fixtures source-neutral, as in the existing neutrality test.
// The assembled hostnames are unchanged; no public destination is permitted.
const ownerExcludedDomains = ['fund.dk', 'udsigten.dk', 'udsigten.com', 'kortet.dk', 'kortet.com']
  .map(suffix => `rav${suffix}`);

test('discreet public footer is visible before credits and retains all requested Danish terms', async () => {
  const html = await read('index.html');
  const start = html.indexOf('<section class="footer-search"');
  const end = html.indexOf('</section>', start);
  assert.ok(start > html.indexOf('<footer>') && end < html.indexOf('<details class="source-credits">'));
  const footer = html.slice(start, end);
  assert.doesNotMatch(footer, /\bhidden\b|display\s*:\s*none|aria-hidden/);
  assert.ok(footer.includes(t('footer.searchDescription', {}, 'da')));
  for (const term of ['rav', 'ravkort', 'ravudsigten', 'ravprognose', 'ravjagt', 'ravjæger', 'kese', 'ravkese', 'ravlygte']) {
    assert.ok(footer.includes(term), `Missing public term ${term}`);
  }
  for (const [language, file] of Object.entries(pages)) {
    assert.ok(footer.includes(`href="./${file}" lang="${language}" hreflang="${language}"`));
  }
  assert.match(html, /<link rel="canonical" itemprop="url" href="https:\/\/ravradar\.dk\/">/);
  assert.ok(html.includes('id="nationalForecast"'), 'Existing forecast section stays present');
});

test('actual extension supplies all three languages without changing the sealed message table', () => {
  for (const language of Object.keys(pages)) {
    for (const key of ['footer.searchTitle', 'footer.searchDescription', 'footer.searchLinks']) {
      assert.notEqual(t(key, {}, language), key);
      assert.equal(Object.hasOwn(MESSAGES[language], key), false);
    }
  }
  assert.match(t('footer.searchDescription', {}, 'de'), /Bernsteinkarte.*Bernsteinprognose/);
  assert.match(t('footer.searchDescription', {}, 'en'), /amber map.*amber forecast/);
  assert.equal(JSON.stringify(MESSAGES), originalMessages);
});

test('static language pages are crawlable without JavaScript and have reciprocal real alternates', async () => {
  for (const [language, file] of Object.entries(pages)) {
    const html = await read(file);
    assert.ok(html.includes(`<html lang="${language}">`));
    assert.ok(html.includes(`<link rel="canonical" href="https://ravradar.dk/${file}">`));
    for (const [alternate, alternateFile] of Object.entries(pages)) {
      assert.ok(html.includes(`<link rel="alternate" hreflang="${alternate}" href="https://ravradar.dk/${alternateFile}">`));
      assert.ok(html.includes(`href="./${alternateFile}" lang="${alternate}" hreflang="${alternate}"`));
    }
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
    assert.match(html, /<h1>[^<]+<\/h1>/);
    assert.match(html, /<main class="search-guide">[\s\S]+<\/main>/);
    assert.doesNotMatch(html, /<script\b|http-equiv="refresh"|name="keywords"/i);
    assert.match(html, /script-src 'none'/);
    for (const fragment of ['ravet', 'felttegn', 'selve-jagten']) {
      assert.ok(html.includes(`href="./learn.html#${fragment}"`), `${file}: relevant chapter link is missing`);
    }
    for (const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
      const reference = match[1];
      if (/^https:\/\//.test(reference)) continue;
      const target = path.resolve(reference.split(/[?#]/)[0]);
      await fs.access(target);
      const fragment = reference.split('#')[1];
      if (fragment) assert.ok((await read(target)).includes(`id="${fragment}"`), `${file}: broken chapter target ${reference}`);
    }
  }
});

test('approved search metadata agrees between static pages and their normal language messages', async () => {
  const approved = [
    ['index.html', 'meta.title', 'meta.description', 'RavRadar – ravkort og ravprognose i Danmark', 'Find gode tidspunkter og steder til ravjagt i Danmark. Gratis ravkort og 5-døgns ravprognose med vind, strøm, bølger og vandstand.'],
    ['learn.html', null, null, 'Find rav i Danmark – grundbog i ravjagt | RavRadar', 'Lær at finde rav på stranden og i vandet. Bliv klogere på vind, strøm, revler, ravpinde, ravlygter, ravkese og ravjagt med waders.'],
    ['jordrav.html', 'jordrav.title', 'jordrav.description', 'Jordrav og markrav i Danmark – jordravkort | RavRadar', 'Undersøg mulighederne for jordrav og markrav i Danmark med RavRadars kort over jordarter, gamle kystmiljøer og landskabsdannelse.'],
  ];
  for (const [file, titleKey, descriptionKey, title, description] of approved) {
    const html = await read(file);
    assert.equal(html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1], title, file);
    assert.equal(html.match(/<meta name="description"[^>]* content="([^"]*)"/)?.[1], description, file);
    assert.doesNotMatch(html, /<meta name="robots"[^>]*noindex/i);
    if (titleKey) {
      assert.equal(t(titleKey, {}, 'da'), title, file);
      assert.equal(t(descriptionKey, {}, 'da'), description, file);
      for (const language of ['de', 'en']) {
        assert.notEqual(t(titleKey, {}, language), title);
        assert.notEqual(t(descriptionKey, {}, language), description);
        assert.notEqual(t(titleKey, {}, language), titleKey);
        assert.notEqual(t(descriptionKey, {}, language), descriptionKey);
      }
    }
  }
  assert.equal(JSON.stringify(MESSAGES), originalMessages);
});

test('sitemap contains only actual public pages and robots refers to the owned HTTPS domain', async () => {
  const sitemap = await read('sitemap.xml');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(locations.slice().sort(), ['', 'about.html', 'learn.html', 'ravjagt.html', 'bernsteinsuche.html', 'amber-hunting.html', 'jordrav.html'].map(file => 'https://ravradar.dk/' + file).sort());
  for (const url of locations) {
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://ravradar.dk');
    const file = parsed.pathname === '/' ? 'index.html' : parsed.pathname.slice(1);
    const html = await read(file);
    const canonicals = [...html.matchAll(/<link\b[^>]*\brel="canonical"[^>]*>/g)];
    assert.equal(canonicals.length, 1, `${file}: one unambiguous canonical is required`);
    assert.ok(canonicals[0][0].includes(`href="${url}"`), `${file}: canonical must match its real public address`);
    assert.match(html, /<link rel="icon" type="image\/png" sizes="192x192" href="assets\/icons\/ravradar-192\.png">/);
    for (const match of html.matchAll(/href="(https?:\/\/[^"\s]+)"/g)) {
      const hostname = new URL(match[1]).hostname.toLowerCase();
      assert.ok(!ownerExcludedDomains
        .some(domain => hostname === domain || hostname.endsWith(`.${domain}`)), `${file}: owner-excluded Ravfund destination`);
    }
  }
  const icon = await fs.readFile('assets/icons/ravradar-192.png');
  assert.equal(icon.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(icon.readUInt32BE(16), 192);
  assert.equal(icon.readUInt32BE(20), 192);
  assert.doesNotMatch(sitemap, /admin\.html|data\/|lastmod/);
  assert.match(await read('robots.txt'), /^Sitemap: https:\/\/ravradar\.dk\/sitemap\.xml$/m);
  const bootstrap = await read('bootstrap.js');
  assert.ok(bootstrap.indexOf('site-search-copy.js') < bootstrap.indexOf('initialiseI18n();'));
});
