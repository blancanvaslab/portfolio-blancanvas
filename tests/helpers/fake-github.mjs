/* A small GitHub that lives in memory, for the dashboard's tests: one repository with develop and main, pull requests, checks, reviews and conflicts.
   It answers only the calls admin/server/github.mjs makes, and refuses what GitHub refuses (moving a branch backwards, merging another commit). */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';

export async function fakeGitHub(files, port = 0) {
  const sha = (x) => createHash('sha1').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : JSON.stringify(x)).digest('hex');
  const blobs = new Map(), trees = new Map(), commits = new Map(), refs = {}, pulls = [], calls = [];
  const gh = { refs, commits, pulls, calls, checks: {}, required: [], review: null, blocked: false, behind: false, reruns: [], site: null, served: null, down: false, onMerge: null };
  const blob = (b) => { const id = sha(b); blobs.set(id, Buffer.from(b)); return id; };
  const tree = (t) => { const id = sha(Object.entries(t).sort()); trees.set(id, t); return id; };
  const commit = (message, t, parents) => { const id = sha({ message, t, parents, n: commits.size }); commits.set(id, { message, tree: t, parents, at: new Date().toISOString() }); return id; };
  const history = (id, seen = new Set()) => { const todo = [id]; while (todo.length) { const c = todo.pop(); if (!c || seen.has(c)) continue; seen.add(c); todo.push(...commits.get(c).parents); } return seen; };
  const tip = (ref) => refs[ref] || (commits.has(ref) ? ref : null);
  const filesOf = (ref) => trees.get(commits.get(tip(ref)).tree);
  const mergeBase = (a, b) => { const A = history(a); let todo = [b]; const seen = new Set(); while (todo.length) { const c = todo.shift(); if (A.has(c)) return c; if (!seen.has(c)) { seen.add(c); todo.push(...commits.get(c).parents); } } return null; };
  const changed = (a, b) => { const x = filesOf(a), y = filesOf(b); return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((k) => x[k] !== y[k]).map((k) => ({ filename: k, status: !x[k] ? 'added' : !y[k] ? 'removed' : 'modified' })); };
  const clash = () => { const b = mergeBase(refs.main, refs.develop), m = new Set(changed(b, refs.main).map((f) => f.filename)); return changed(b, refs.develop).some((f) => m.has(f.filename) && filesOf('main')[f.filename] !== filesOf('develop')[f.filename]); };
  Object.assign(gh, {
    text: (path, ref = 'main') => { const id = filesOf(ref)[path]; return id ? blobs.get(id).toString('utf8') : null; },
    bytes: (path, ref = 'main') => blobs.get(filesOf(ref)[path]),
    push(ref, message, edits) { const t = { ...filesOf(ref) }; for (const [p, c] of Object.entries(edits)) t[p] = blob(c); refs[ref] = commit(message, tree(t), [refs[ref]]); return refs[ref]; },
    log: (ref) => { const out = []; for (let c = refs[ref]; c; c = commits.get(c).parents[0]) out.push(commits.get(c).message); return out; },
    pass(ref = 'develop') { gh.checks[refs[ref]] = { checks: 'success', Vercel: 'success' }; },
  });
  refs.main = refs.develop = commit('start', tree(Object.fromEntries(Object.entries(files).map(([p, c]) => [p, blob(c)]))), []);
  const server = createServer(async (req, res) => {
    const parts = []; for await (const p of req) parts.push(p);
    const body = parts.length ? JSON.parse(Buffer.concat(parts)) : null, url = new URL(req.url, 'http://x'), path = decodeURIComponent(url.pathname);
    const say = (status, out) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(Buffer.isBuffer(out) ? out : JSON.stringify(out)); };
    if (path === '/version.json') return say(200, { commit: gh.site });
    if (path === '/js/projects-data.js') return gh.served === null ? say(404, {}) : say(200, Buffer.from(gh.served));
    calls.push(`${req.method} ${path}`);
    if (gh.down) return say(503, { message: 'down' });
    if (req.headers.authorization !== 'Bearer test-token') return say(401, { message: 'Bad credentials' });
    if (path.startsWith('/raw/')) { const m = path.match(/^\/raw\/[^/]+\/[^/]+\/([0-9a-f]{40})\/(.+)$/), b = m && blobs.get(filesOf(m[1])[m[2]]); return b ? say(200, b) : say(404, {}); }
    const view = (p) => ({ number: p.number, html_url: `https://github.com/o/r/pull/${p.number}`, state: p.state });
    if (path === '/graphql') {
      const p = pulls.find((x) => x.number === body.variables.i);
      return say(200, { data: { repository: { pullRequest: { number: p.number, state: p.merged ? 'MERGED' : p.state.toUpperCase(), merged: !!p.merged, headRefOid: p.merged ? p.head : refs.develop, reviewDecision: gh.review, mergeable: !p.merged && clash() ? 'CONFLICTING' : 'MERGEABLE',
        mergeStateStatus: gh.behind ? 'BEHIND' : gh.blocked ? 'BLOCKED' : 'CLEAN', mergeCommit: p.merged ? { oid: p.merged } : null } } } });
    }
    const r = path.replace(/^\/repos\/[^/]+\/[^/]+/, ''), at = `${req.method} ${r}`;
    let m;
    if ((m = at.match(/^GET \/branches\/(\w+)$/))) return say(200, { name: m[1], protection: { required_status_checks: { contexts: gh.required } } });
    if (at === 'GET /rules/branches/main') return say(200, []);
    if ((m = at.match(/^GET \/git\/ref\/heads\/(\w+)$/))) return say(200, { object: { sha: refs[m[1]] } });
    if ((m = at.match(/^GET \/contents\/(.+)$/))) { const id = filesOf(url.searchParams.get('ref'))[m[1]]; return id ? say(200, blobs.get(id)) : say(404, { message: 'Not Found' }); }
    if ((m = at.match(/^GET \/git\/commits\/(\w+)$/))) { const c = commits.get(m[1]); return say(200, { sha: m[1], message: c.message, tree: { sha: c.tree }, parents: c.parents }); }
    if ((m = at.match(/^GET \/compare\/(\w+)\.\.\.(\w+)$/))) {
      const a = tip(m[1]), b = tip(m[2]), A = history(a), B = history(b), list = [...B].filter((c) => !A.has(c)).reverse(), base = mergeBase(a, b), behind = [...A].filter((c) => !B.has(c)).length;
      return say(200, { status: a === b ? 'identical' : !behind ? 'ahead' : !list.length ? 'behind' : 'diverged', ahead_by: list.length, behind_by: behind, total_commits: list.length, merge_base_commit: { sha: base },
        commits: list.map((c) => ({ sha: c, html_url: `https://github.com/o/r/commit/${c}`, commit: { message: commits.get(c).message, author: { name: 'Tes', date: commits.get(c).at } } })), files: changed(base, b) });
    }
    if (at === 'POST /git/blobs') return say(201, { sha: blob(Buffer.from(body.content, 'base64')) });
    if (at === 'POST /git/trees') { const t = { ...trees.get(body.base_tree) }; for (const f of body.tree) t[f.path] = f.sha || blob(f.content); return say(201, { sha: tree(t) }); }
    if (at === 'POST /git/commits') return say(201, { sha: commit(body.message, body.tree, body.parents) });
    if ((m = at.match(/^PATCH \/git\/refs\/heads\/(\w+)$/))) { gh.beforeMove?.(); if (!history(body.sha).has(refs[m[1]])) return say(422, { message: 'Update is not a fast forward' }); refs[m[1]] = body.sha; return say(200, {}); }
    if (at === 'GET /pulls') return say(200, pulls.filter((p) => p.state === 'open').map(view));
    if (at === 'POST /pulls') { if (pulls.some((p) => p.state === 'open')) return say(422, { message: 'Validation Failed', errors: [{ message: 'A pull request already exists' }] }); const p = { number: pulls.length + 1, state: 'open', title: body.title }; pulls.push(p); return say(201, view(p)); }
    if ((m = at.match(/^PUT \/pulls\/(\d+)\/merge$/))) {
      const p = pulls[m[1] - 1];
      if (body.sha !== refs.develop) return say(409, { message: 'Head branch was modified' });
      if (gh.blocked || gh.review === 'REVIEW_REQUIRED' || clash()) return say(405, { message: 'Pull Request is not mergeable' });
      const t = { ...filesOf('main') }; for (const f of changed(mergeBase(refs.main, refs.develop), refs.develop)) t[f.filename] = filesOf('develop')[f.filename];
      p.head = refs.develop; refs.main = p.merged = commit(body.commit_title, tree(t), [refs.main, refs.develop]); p.state = 'closed'; gh.onMerge?.(p.merged); return say(200, { sha: p.merged, merged: true });
    }
    if ((m = at.match(/^PUT \/pulls\/(\d+)\/update-branch$/))) { refs.develop = commit('Merge main into develop', tree({ ...filesOf('main'), ...filesOf('develop') }), [refs.develop, refs.main]); gh.behind = false; return say(202, {}); }
    if ((m = at.match(/^GET \/commits\/(\w+)\/check-runs$/))) { const c = gh.checks[m[1]] || {}; return say(200, { check_runs: Object.entries(c).filter(([k]) => k !== 'Vercel').map(([name, s], i) => ({ id: 100 + i, name, status: s === 'pending' ? 'in_progress' : 'completed', conclusion: s === 'pending' ? null : s, html_url: 'https://github.com/o/r/runs/1', app: { slug: 'github-actions' } })) }); }
    if ((m = at.match(/^GET \/commits\/(\w+)\/status$/))) { const v = gh.checks[m[1]]?.Vercel; return say(200, { statuses: v ? [{ context: 'Vercel', state: v, description: `Deployment ${v}`, target_url: 'https://vercel.com/x' }] : [] }); }
    if ((m = at.match(/^POST \/actions\/jobs\/(\d+)\/rerun$/))) { gh.reruns.push(+m[1]); return say(201, {}); }
    return say(404, { message: `not faked: ${at}` });
  });
  await new Promise((ok) => server.listen(port, '127.0.0.1', ok));
  gh.url = `http://127.0.0.1:${server.address().port}`;
  gh.close = () => new Promise((ok) => { server.closeAllConnections(); server.close(ok); });
  return gh;
}
