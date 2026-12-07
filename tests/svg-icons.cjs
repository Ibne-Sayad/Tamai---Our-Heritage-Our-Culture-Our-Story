const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');

function load(file, dependencies = {}) {
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022},
  }).outputText;
  vm.runInNewContext(source, {exports, require: id => dependencies[id] ?? require(id), Intl});
  return exports;
}

const icons = load('src/components/icon.tsx');
for (const name of ['arrow-up-right', 'arrow-up', 'arrow-down', 'arrow-left', 'arrow-right', 'asterisk', 'diamond', 'weave', 'plus', 'close', 'menu', 'document', 'circle', 'more']) {
  const html = renderToStaticMarkup(React.createElement(icons.SymbolIcon, {name}));
  assert.match(html, /stroke="currentColor"/);
  assert.match(html, /width="1em" height="1em"/);
  assert.match(html, /aria-hidden="true" focusable="false"/);
  assert.match(html, /<(path|circle) /);
  assert.doesNotMatch(html, /<text|[\u2190-\u2199\u25a4\u25a5\u25c7\u25cc\u2630\u2733\uff0b]/u);
}
assert.match(renderToStaticMarkup(React.createElement(icons.Arrow)), /<span aria-hidden="true"><svg/);

// Decorative UI glyphs must not regress to platform-dependent font/emoji rendering.
for (const file of fs.readdirSync('src/components').filter(file => file.endsWith('.tsx'))) {
  assert.doesNotMatch(fs.readFileSync('src/components/' + file, 'utf8'), /[\u2190-\u2199\u25a4\u25a5\u25c7\u25cc\u2630\u2733\uff0b]/u, file);
}
const landmark = {src: '/landmark.png', width: 1200, height: 900};
for (const locale of ['en', 'bn']) {
  const copy = {
    name: locale === 'en' ? 'Tamai' : '\u09a4\u09be\u09ae\u09be\u0987',
    share: locale === 'en' ? 'Contribute Your Story' : '\u0986\u09aa\u09a8\u09be\u09b0 \u0997\u09b2\u09cd\u09aa \u09a6\u09bf\u09a8',
    motifCaption: locale === 'en' ? 'Woven into our identity' : '\u0986\u09ae\u09be\u09a6\u09c7\u09b0 \u09aa\u09b0\u09bf\u099a\u09af\u09bc',
    strip: ['Village', 'Textile', 'Community'], categories: [], institutions: [], contributions: [], gallery: [],
    community: {landmarkAlt: 'Landmark'}, institutionPage: {}, public: {gallery: {}},
    homeTextileSourceNames: ['Source one', 'Source two'], homeTextileLabels: ['Weaving', 'Heritage'], textile: {statistics: Array.from({length: 4}, () => ({value: 'Sourced value'}))},
  };
  const {Home} = load('src/components/home.tsx', {
    react: {...React, useEffect() {}, useState: () => [false, () => {}]},
    'next/link': {default: ({children, ...props}) => React.createElement('a', props, children)},
    'next/image': {default: ({src, alt, sizes}) => React.createElement('img', {src: src.src, alt, sizes})},
    '@/content/editorial-media': {optimizedEditorialMedia: {landmark}},
    '@/content/editorial': {editorialImages: [{description: {en: 'Landmark', bn: 'Landmark'}}], homepageGalleryImages: []},
    '@/content/textile': {textileReferences: Object.fromEntries(['prothom', 'jago'].map(id => [id, {href: 'https://example.org', title: {en: id, bn: id}}]))},
    '@/content/institutions': {institutionNames: {}},
    './featured-community': {FeaturedCommunity: () => null},
    './announcements-public': {AnnouncementFeed: () => null},
    './language-provider': {useLanguage: () => ({copy, locale})},
    './icon': icons, './site-shell': {Header: () => null, Footer: () => null},
    './section-heading': {SectionHeading: () => null},
  });
  const html = renderToStaticMarkup(React.createElement(Home));
  assert.ok(html.includes(copy.share));
  assert.match(html, /href="\/contribute"[^>]*>[^<]+<span aria-hidden="true"><svg/);
  assert.match(html, /class="small-diamond" aria-hidden="true"><svg/);
  assert.match(html, /class="values-strip"[\s\S]*?<svg/);
  assert.match(html, /class="hero-art hero-memorial"/);
  assert.match(html, /src="\/landmark.png"/);
  assert.ok(html.includes(copy.motifCaption));
}
const css = fs.readFileSync('src/app/v2.css', 'utf8');
assert.match(css, /\.symbol-icon\{[^}]*width:1em;[^}]*height:1em;[^}]*flex-shrink:0/);
assert.doesNotMatch(fs.readFileSync('src/app/public-pages.css', 'utf8'), /content:"\u2192"/u);
console.log('PASS: font-independent SVG symbols, inherited sizing/color, decorative accessibility, no Unicode icon regressions, EN/BN hero arrows/motifs and unchanged landmark asset.');
