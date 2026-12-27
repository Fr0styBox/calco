import { beforeEach, expect, it, vi } from 'vitest';

const session = new Map<string, string>();
beforeEach(() => {
  session.clear();
  vi.resetModules();
  vi.stubEnv('VITE_TONE3000_KEY', 't3k_pub_test');
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => session.get(k) ?? null, setItem: (k: string, v: string) => session.set(k, v), removeItem: (k: string) => session.delete(k) });
  vi.stubGlobal('location', { origin: 'https://x.test', pathname: '/calco/', search: '', href: '' });
  vi.stubGlobal('history', { replaceState: vi.fn() });
});

async function start() {
  const m = await import('../src/tone3000');
  await m.openSelect();
  return { m, sent: new URL(location.href).searchParams };
}

it('asks for A2 amps with PKCE and trades the code for a tone', async () => {
  const { m, sent } = await start();
  expect(Object.fromEntries(sent)).toMatchObject({ prompt: 'select_tone', architecture: '2', code_challenge_method: 'S256', redirect_uri: 'https://x.test/calco/' });
  const fetcher = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ access_token: 'abc' })));
  vi.stubGlobal('fetch', fetcher);
  location.search = `?code=c&tone_id=42&state=${sent.get('state')}`;
  expect(await m.finishSelect()).toBe('42');
  const body = fetcher.mock.calls[0][1]!.body as URLSearchParams;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body.get('code_verifier')!));
  expect(Buffer.from(hash).toString('base64url')).toBe(sent.get('code_challenge'));
});
it('rejects a callback it did not start', async () => {
  const { m } = await start();
  location.search = '?code=c&tone_id=42&state=forged';
  await expect(m.finishSelect()).rejects.toThrow('state');
});
it('treats closing TONE3000 as a cancel', async () => {
  const { m, sent } = await start();
  location.search = `?canceled=true&state=${sent.get('state')}`;
  expect(await m.finishSelect()).toBeNull();
});
