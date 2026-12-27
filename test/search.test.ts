import { expect, it } from 'vitest';
import { distinct } from '../src/search';

const track = (trackName: string, artistName: string, year: string) => ({ trackName, artistName, releaseDate: `${year}-01-01T00:00:00Z`, trackViewUrl: 'https://music.apple.com/x' });

it('lists each song once, keeps live versions apart and finds the first year', () => {
  const out = distinct([
    track('De Música Ligera (Remasterizado)', 'Soda Stereo', '2007'),
    track('De Música Ligera', 'Soda Stereo', '1990'),
    track('De Música Ligera (En Vivo)', 'Soda Stereo', '1997'),
    { artistName: 'No title' },
  ]);
  expect(out.map((f) => [f.title, f.year])).toEqual([['De Música Ligera', '1990'], ['De Música Ligera (En Vivo)', '1997']]);
});
