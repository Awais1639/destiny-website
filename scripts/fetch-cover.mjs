#!/usr/bin/env node
/** Used only by .github/workflows/blog-cover.yml: downloads one exported Canva cover and checks it. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const tmp = process.env.RUNNER_TEMP;
const sharp = createRequire(join(tmp, 's', 'x.js'))('sharp');
const slug = (process.env.BRANCH ?? '').replace(/^cover\//, '');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error('The branch must be called cover/<slug>');
const link = new URL(readFileSync(`cover-inbox/${slug}.txt`, 'utf8').trim());
if (link.protocol !== 'https:' || link.hostname !== 'export-download.canva.com') throw new Error('Only download links of export-download.canva.com are accepted');
const res = await fetch(link, { redirect: 'error', signal: AbortSignal.timeout(60000) });
if (!res.ok) throw new Error(`Canva answered ${res.status}: export the cover again, the link may be too old`);
const buf = Buffer.from(await res.arrayBuffer());
const { width, height } = await sharp(buf).metadata();
if (width < 1280 || Math.abs(width / height - 16 / 9) > 0.02) throw new Error(`The cover must be 16:9 and at least 1280 wide; this one is ${width}x${height}`);
writeFileSync(join(tmp, 'cover.jpg'), await sharp(buf).resize(1920, 1080, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true }).toBuffer());
console.log(`Cover for ${slug}: ${width}x${height} saved`);
