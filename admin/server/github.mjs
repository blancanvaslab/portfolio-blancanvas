/* The connection to GitHub: a GitHub App that is installed on the Blancanvas repository only (admin/README.md). Every token asked for is limited to
   that one repository and to the permissions below, lives for an hour, and never leaves the server. */
import { createAppAuth } from '@octokit/auth-app';

export const REPO = process.env.GITHUB_REPO || 'blancanvaslab/portfolio-blancanvas';
export const WORK = 'develop', LIVE = 'main';
const [OWNER, NAME] = REPO.split('/');
const outside = !process.env.VERCEL;   // the two addresses below can only be changed for tests on this computer
const API = (outside && process.env.GITHUB_API_URL) || 'https://api.github.com';
export const RAW = (outside && process.env.GITHUB_RAW_URL) || 'https://raw.githubusercontent.com';

export const configured = () => !!(process.env.GITHUB_APP_ID && process.env.GITHUB_APP_INSTALLATION_ID && process.env.GITHUB_APP_PRIVATE_KEY) || !!(outside && process.env.GITHUB_TEST_TOKEN);
let auth;
async function token() {
  if (outside && process.env.GITHUB_TEST_TOKEN) return process.env.GITHUB_TEST_TOKEN;
  auth ??= createAppAuth({ appId: process.env.GITHUB_APP_ID, installationId: process.env.GITHUB_APP_INSTALLATION_ID, privateKey: process.env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, '\n') });
  return (await auth({ type: 'installation', repositoryNames: [NAME], permissions: { contents: 'write', pull_requests: 'write', checks: 'read', statuses: 'read', actions: 'write', metadata: 'read' } })).token;
}

export class GitHubError extends Error {
  constructor(status, message, path) { super(`GitHub ${status}: ${message}`); this.code = status; this.path = path; this.said = message; }
}
async function send(method, address, body, accept = 'application/vnd.github+json') {
  const res = await fetch(address, { method, headers: { authorization: `Bearer ${await token()}`, accept, 'user-agent': 'blancanvas-admin', 'x-github-api-version': '2022-11-28', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(25000) });
  if (!res.ok) {
    const said = await res.json().then((j) => [j.message, ...(j.errors || []).map((e) => e.message || e.code)].filter(Boolean).join('; '), () => res.statusText);
    throw new GitHubError(res.status, said, address);
  }
  if (res.status === 204) return null;
  return accept.includes('raw') ? Buffer.from(await res.arrayBuffer()) : res.json();
}
const repo = (method, path, body, accept) => send(method, `${API}/repos/${OWNER}/${NAME}${path}`, body, accept);
const orNull = (promise) => promise.catch((e) => { if (e.code === 404) return null; throw e; });
const at = (path) => path.split('/').map(encodeURIComponent).join('/');

export const branch = (name) => repo('GET', `/branches/${name}`);
export const head = async (name) => (await repo('GET', `/git/ref/heads/${name}`)).object.sha;
export const fileAt = async (path, ref) => (await orNull(repo('GET', `/contents/${at(path)}?ref=${ref}`, undefined, 'application/vnd.github.raw+json')))?.toString('utf8') ?? null;
export const commit = (sha) => repo('GET', `/git/commits/${sha}`);
export const compare = (base, tip) => repo('GET', `/compare/${base}...${tip}?per_page=100`);
export const makeBlob = async (bytes) => (await repo('POST', '/git/blobs', { content: bytes.toString('base64'), encoding: 'base64' })).sha;
export const makeTree = async (base, tree) => (await repo('POST', '/git/trees', { base_tree: base, tree })).sha;
export const makeCommit = async (message, tree, parent) => (await repo('POST', '/git/commits', { message, tree, parents: [parent] })).sha;
/* never forced: GitHub refuses it when the branch has moved on */
export const moveBranch = (name, sha) => repo('PATCH', `/git/refs/heads/${name}`, { sha, force: false });

export const openPull = async () => (await repo('GET', `/pulls?state=open&head=${OWNER}:${WORK}&base=${LIVE}`))[0] || null;
export const makePull = (title, body) => repo('POST', '/pulls', { title, body, head: WORK, base: LIVE, maintainer_can_modify: false });
export const updatePull = (number) => repo('PUT', `/pulls/${number}/update-branch`, {});
export const mergePull = (number, sha, title) => repo('PUT', `/pulls/${number}/merge`, { sha, merge_method: 'merge', commit_title: title });
export async function pull(number) {
  const query = 'query($o:String!,$n:String!,$i:Int!){repository(owner:$o,name:$n){pullRequest(number:$i){number url state merged headRefOid reviewDecision mergeable mergeStateStatus mergeCommit{oid}}}}';
  const { data, errors } = await send('POST', `${API}/graphql`, { query, variables: { o: OWNER, n: NAME, i: number } });
  if (errors?.length) throw new GitHubError(502, errors.map((e) => e.message).join('; '), 'graphql');
  return data.repository.pullRequest;
}

/* what has reported on a commit, as { name, state: 'success' | 'pending' | 'failure', says, url, rerun } */
export async function reports(sha) {
  const [runs, status] = await Promise.all([repo('GET', `/commits/${sha}/check-runs?per_page=100&filter=latest`), repo('GET', `/commits/${sha}/status?per_page=100`)]);
  const good = ['success', 'neutral', 'skipped'];
  return [
    ...runs.check_runs.map((r) => ({ name: r.name, state: r.status !== 'completed' ? 'pending' : good.includes(r.conclusion) ? 'success' : 'failure', says: r.output?.title || r.conclusion || r.status, url: r.html_url, rerun: r.app?.slug === 'github-actions' ? r.id : null })),
    ...status.statuses.map((s) => ({ name: s.context, state: s.state === 'success' ? 'success' : s.state === 'pending' ? 'pending' : 'failure', says: s.description || s.state, url: s.target_url, rerun: null })),
  ];
}
export const rerun = (job) => repo('POST', `/actions/jobs/${job}/rerun`, {});
/* the checks the repository itself asks for on main: branch protection and rulesets */
export async function requiredChecks() {
  const [b, rules] = await Promise.all([branch(LIVE), orNull(repo('GET', `/rules/branches/${LIVE}`))]);
  return [...(b.protection?.required_status_checks?.contexts || []),
    ...(rules || []).filter((r) => r.type === 'required_status_checks').flatMap((r) => (r.parameters?.required_status_checks || []).map((c) => c.context))];
}
