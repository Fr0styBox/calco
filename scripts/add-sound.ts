/** Adds the sound linked in an approved issue to public/sounds.json. See .github/workflows/sounds.yml. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fromHash, slug, type LibrarySound } from '../src/share.ts';

const file = new URL('../public/sounds.json', import.meta.url);
const hash = process.env.ISSUE_BODY?.match(/https:\/\/leofdezzz\.github\.io\/calco\/(#song=[^\s)>\]]+)/)?.[1];
const sound = hash ? fromHash(hash) : null;
if (!sound) throw new Error('The issue has no working Calco link');
const list = JSON.parse(readFileSync(file, 'utf8')) as LibrarySound[];
const name = slug(sound.song);
let id = name;
for (let n = 2; list.some((x) => x.id === id); n++) id = `${name}-${n}`;
list.push({ id, by: process.env.ISSUE_USER ?? '', ...sound });
list.sort((a, b) => a.song.localeCompare(b.song));
writeFileSync(file, `${JSON.stringify(list, null, 1)}\n`);
console.log('added', id);
