/** Keeps the traced song across the round trip to TONE3000. One record, in IndexedDB. */
import type { Song, Stereo } from './store';

export interface Session { song: Song; stem: Stereo; region: { start: number; length: number } }

function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return new Promise((ok, no) => {
    const r = indexedDB.open('calco', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('session');
    r.onsuccess = () => ok(r.result.transaction('session', mode).objectStore('session'));
    r.onerror = () => no(r.error);
  });
}
const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => {
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
export async function saveSession(s: Session | null): Promise<void> {
  try {
    const os = await store('readwrite');
    await (s ? done(os.put(s, 'last')) : done(os.delete('last')));
  } catch {
    // Private windows may refuse storage; only the TONE3000 round trip needs it.
  }
}
export async function loadSession(): Promise<Session | null> {
  return (await done((await store('readonly')).get('last'))) ?? null;
}
