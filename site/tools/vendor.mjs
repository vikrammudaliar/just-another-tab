// Builds the site's two libraries into site/web/vendor, as small ES modules the page imports directly (the site has
// no build step of its own; these two files are committed):
//   gsap.js   GSAP and its ScrollTrigger and CustomEase plugins (GSAP's standard no-charge licence, gsap.com/standard-license)
//   three.js  the part of three.js (MIT) the page's WebGL transitions use: a renderer, a camera, a plane and a shader
// The packages come from npm, at the versions below:
//   npm i --no-save esbuild@0.27.7 gsap@3.15.0 three@0.186.1 && node site/tools/vendor.mjs
// or, with them installed somewhere else:  node site/tools/vendor.mjs path/to/node_modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ext = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const modules = path.resolve(process.argv[2] || path.join(ext, 'node_modules'));
const require = createRequire(path.join(modules, 'x.js'));
const esbuild = require('esbuild');
const out = path.join(ext, 'site/web/vendor');
fs.mkdirSync(out, { recursive: true });
const version = name => JSON.parse(fs.readFileSync(path.join(modules, name, 'package.json'), 'utf8')).version;

const builds = {
  'gsap.js': {
    banner: `/*! GSAP ${version('gsap')} with ScrollTrigger and CustomEase · (c) GreenSock, Inc. (Webflow) · Standard "no charge" licence: https://gsap.com/standard-license */`,
    code: `import { gsap } from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { CustomEase } from 'gsap/CustomEase';
gsap.registerPlugin(ScrollTrigger, CustomEase);
export { gsap, ScrollTrigger, CustomEase };`,
  },
  'three.js': {
    banner: `/*! three.js r${version('three').split('.')[1]} (a subset: what the site's transitions use) · (c) 2010-2026 three.js authors · MIT licence: https://github.com/mrdoob/three.js/blob/dev/LICENSE */`,
    code: `export { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, Mesh, ShaderMaterial, Texture, Vector2, LinearFilter, LinearSRGBColorSpace, MirroredRepeatWrapping } from 'three';`,
  },
};
for (const [file, { banner, code }] of Object.entries(builds)) {
  await esbuild.build({
    stdin: { contents: code, resolveDir: ext, loader: 'js' },
    nodePaths: [modules],
    bundle: true, minify: true, format: 'esm', target: 'es2020', treeShaking: true, legalComments: 'none',
    banner: { js: banner },
    outfile: path.join(out, file),
  });
  console.log(`wrote site/web/vendor/${file}: ${(fs.statSync(path.join(out, file)).size / 1024).toFixed(0)} KB`);
}
