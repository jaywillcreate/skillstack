// Keeps games in the GitHub repository. Each change is one commit, and Vercel deploys that commit.
import { CATALOG, Refused } from './catalog.mjs';

export function githubStore({ repo, token, branch = 'main', fetch: f = fetch }) {
  const api = async (path, body, method = body ? 'POST' : 'GET') => {
    const r = await f(`https://api.github.com/repos/${repo}/${path}`, {
      method, body: body && JSON.stringify(body),
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'skillstack' }
    });
    if (r.ok) return r.json();
    if (r.status === 401 || r.status === 403) throw new Refused('GitHub refused the token. Check GITHUB_TOKEN has Contents: read and write on this repository, and has not expired.');
    if (r.status === 404) throw new Refused('GitHub could not find the repository or branch. Check GITHUB_REPO and GITHUB_BRANCH.');
    if (r.status === 422 && method === 'PATCH') throw new Refused('Somebody changed the site at the same moment. Try again.');
    throw new Error(`GitHub answered ${r.status} for ${path}`);
  };
  return {
    kind: 'github',
    async read() {
      const at = (await api(`git/ref/heads/${branch}`)).object.sha;
      const file = await api(`contents/${CATALOG}?ref=${at}`);
      return { catalog: JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')), at };
    },
    async hold(bytes) { return (await api('git/blobs', { content: bytes.toString('base64'), encoding: 'base64' })).sha; },
    async commit({ files, catalog, message, at }) {
      const base = (await api(`git/commits/${at}`)).tree.sha;
      const tree = [...files.map(x => ({ path: x.path, mode: '100644', type: 'blob', sha: x.sha })), { path: CATALOG, mode: '100644', type: 'blob', content: catalog }];
      const t = await api('git/trees', { base_tree: base, tree });
      const c = await api('git/commits', { message, tree: t.sha, parents: [at] });
      await api(`git/refs/heads/${branch}`, { sha: c.sha, force: false }, 'PATCH');
    }
  };
}
