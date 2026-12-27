// The online workshop. It stays off until the four settings in .env.example exist in Vercel.
import { workshop } from '../lib/workshop.mjs';
import { githubStore } from '../lib/store-github.mjs';

const send = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function POST(request) {
  const { WORKSHOP_PASSWORD: password = '', GITHUB_TOKEN: token, GITHUB_REPO: repo, GITHUB_BRANCH: branch = 'main' } = process.env;
  const missing = [password.length < 16 && 'WORKSHOP_PASSWORD (16 characters or more)', !token && 'GITHUB_TOKEN', !/^[\w.-]+\/[\w.-]+$/.test(repo || '') && 'GITHUB_REPO'].filter(Boolean);
  if (missing.length) return send(503, { error: `The online workshop is off. Add these in Vercel, then redeploy: ${missing.join(', ')}.` });
  if (!(request.headers.get('content-type') || '').startsWith('application/json')) return send(415, { error: 'Send JSON.' });
  const body = await request.json().catch(() => null);
  const pass = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  const r = await workshop({ body, pass, password, store: githubStore({ repo, token, branch }) });
  return send(r.status, r.body);
}
