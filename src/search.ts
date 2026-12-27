/**
 * Song search by name, on Apple's public catalogue search. Calco takes the title,
 * artist and year and links back to the store. It does not use the audio previews:
 * their terms only allow them for promoting the store.
 */
export interface Found { title: string; artist: string; year: string; store: string }

export interface Track { trackName?: string; artistName?: string; releaseDate?: string; trackViewUrl?: string }
const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export async function searchSongs(text: string, signal?: AbortSignal): Promise<Found[]> {
  const res = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term: text.trim(), media: 'music', entity: 'song', limit: '40' })}`, { signal });
  if (!res.ok) throw new Error(`search ${res.status}`);
  return distinct(((await res.json()) as { results: Track[] }).results);
}

/** The catalogue lists every remaster and compilation; keep the first of each song, with its earliest year. */
export function distinct(tracks: Track[]): Found[] {
  const songs = new Map<string, Found>();
  for (const r of tracks) {
    if (!r.trackName || !r.artistName) continue;
    const title = r.trackName.replace(/\s*[([](?!.*\b(live|en vivo|en directo|acoustic|ac[uú]stic[oa])\b).*$/i, '') || r.trackName;
    const key = `${plain(title)}|${plain(r.artistName)}`;
    const year = r.releaseDate?.slice(0, 4) ?? '';
    const old = songs.get(key);
    if (!old) songs.set(key, { title, artist: r.artistName, year, store: r.trackViewUrl ?? '' });
    else if (year && year < old.year) old.year = year;
  }
  return [...songs.values()].slice(0, 6);
}
export const youtubeUrl = (f: Found) => `https://www.youtube.com/results?${new URLSearchParams({ search_query: `${f.artist} ${f.title}` })}`;
