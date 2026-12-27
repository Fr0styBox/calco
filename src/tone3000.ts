/**
 * TONE3000 Select flow: the user picks a tone on tone3000.com and comes back with
 * its id. Independent apps may use the prompt flows, not open search, so this is
 * the whole integration. https://www.tone3000.com/api
 */
const API = 'https://www.tone3000.com/api/v1';
const KEY = (import.meta.env.VITE_TONE3000_KEY as string | undefined) || '';
export const t3kEnabled = KEY !== '';

export interface T3kTone { id: number; title: string; gear: string; format: string; url: string; images: string[] | null; user: { username: string; display_name: string | null; avatar_url: string | null } }
export interface T3kModel { id: number; name: string; model_url: string; architecture_version: string | null }

const redirectUri = () => location.origin + location.pathname;
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
let token: string | null = null;

export async function openSelect(): Promise<void> {
  const verifier = b64(crypto.getRandomValues(new Uint8Array(32)));
  const state = b64(crypto.getRandomValues(new Uint8Array(16)));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  sessionStorage.setItem('t3k', JSON.stringify({ verifier, state }));
  location.href = `${API}/oauth/authorize?${new URLSearchParams({
    client_id: KEY, redirect_uri: redirectUri(), response_type: 'code', code_challenge: b64(hash), code_challenge_method: 'S256',
    state, prompt: 'select_tone', gears: 'amp_amp-cab', format: 'nam', architecture: '2', preview: 'true', menubar: 'true',
  })}`;
}

/** The tone id if this page load is a return from TONE3000; null when it is not, or was cancelled. */
export async function finishSelect(): Promise<string | null> {
  const q = new URLSearchParams(location.search);
  if (!q.has('state')) return null;
  const saved = JSON.parse(sessionStorage.getItem('t3k') ?? 'null') as { verifier: string; state: string } | null;
  sessionStorage.removeItem('t3k');
  history.replaceState(null, '', redirectUri());
  if (!saved || saved.state !== q.get('state')) throw new Error('state mismatch');
  if (q.get('canceled') === 'true') return null;
  const code = q.get('code');
  if (q.get('error') || !code) throw new Error(q.get('error') ?? 'no code');
  const res = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, code_verifier: saved.verifier, redirect_uri: redirectUri(), client_id: KEY }),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  token = ((await res.json()) as { access_token: string }).access_token;
  return q.get('tone_id');
}

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`tone3000 ${res.status}`);
  return res;
}
export async function fetchTone(id: string): Promise<{ tone: T3kTone; models: T3kModel[] }> {
  const [tone, models] = await Promise.all([
    get(`${API}/tones/${encodeURIComponent(id)}`).then((r) => r.json() as Promise<T3kTone>),
    get(`${API}/models?${new URLSearchParams({ tone_id: id, architecture: '2', page_size: '25' })}`).then((r) => r.json() as Promise<{ data: T3kModel[] }>),
  ]);
  return { tone, models: models.data };
}
export const fetchModelJson = (m: T3kModel) => get(m.model_url).then((r) => r.text());
