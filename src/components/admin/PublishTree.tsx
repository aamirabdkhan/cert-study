// Publish admin island — ported from vault-admin Dashboard.tsx, adapted to
// cert-study's API routes and manifest helpers, with a password-login gate
// prepended. Build-status polling (GitHub Actions) is dropped: cert-study
// rebuilds via a Vercel deploy hook, so publish just reports "rebuild triggered".
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  countPublished,
  effectiveState,
  isExplicit,
  setState,
  type Manifest,
} from '../../lib/vault/manifest.ts';
import { buildTree, descendantNotes, type FolderNode } from './tree.ts';

type Status =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'done'; msg: string }
  | { kind: 'error'; msg: string };

function Switch({ on, explicit, label, onToggle }: {
  on: boolean; explicit: boolean; label: string; onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={`${on ? 'Published' : 'Private'}${explicit ? '' : ' (inherited)'}`}
      className={`pt-switch ${on ? 'on' : ''} ${explicit ? 'explicit' : 'inherited'}`}
      onClick={onToggle}
    />
  );
}

function Folder({ node, manifest, filter, onToggle, depth }: {
  node: FolderNode; manifest: Manifest; filter: string;
  onToggle: (path: string, next: boolean) => void; depth: number;
}) {
  const [open, setOpen] = useState(depth < 1);
  const notes = useMemo(() => descendantNotes(node), [node]);
  const pub = countPublished(notes, manifest);
  const on = effectiveState(node.path, manifest);
  const matches = (s: string) => s.toLowerCase().includes(filter);
  const visibleNotes = filter ? node.notes.filter((n) => matches(n.path)) : node.notes;
  const visibleFolders = filter
    ? node.folders.filter((f) => descendantNotes(f).some((p) => matches(p)))
    : node.folders;
  const forcedOpen = filter.length > 0;
  if (filter && visibleNotes.length === 0 && visibleFolders.length === 0) return null;

  return (
    <li>
      <div className="pt-row pt-folder">
        <button
          type="button"
          className="pt-chevron"
          aria-expanded={open || forcedOpen}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${node.name}`}
          onClick={() => setOpen(!open)}
        >
          {open || forcedOpen ? '▾' : '▸'}
        </button>
        <span className="pt-name">{node.name}</span>
        <span className={`pt-count ${pub > 0 ? 'some' : ''}`}>{pub}/{notes.length}</span>
        <Switch on={on} explicit={isExplicit(node.path, manifest)}
          label={`Toggle folder ${node.name}`} onToggle={() => onToggle(node.path, !on)} />
      </div>
      {(open || forcedOpen) && (
        <ul>
          {visibleFolders.map((f) => (
            <Folder key={f.path} node={f} manifest={manifest} filter={filter}
              onToggle={onToggle} depth={depth + 1} />
          ))}
          {visibleNotes.map((n) => {
            const noteOn = effectiveState(n.path, manifest);
            return (
              <li key={n.path}>
                <div className="pt-row">
                  <span className="pt-name">{n.name}</span>
                  <Switch on={noteOn} explicit={isExplicit(n.path, manifest)}
                    label={`Toggle note ${n.name}`} onToggle={() => onToggle(n.path, !noteOn)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

export default function PublishTree() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [notes, setNotes] = useState<string[] | null>(null);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [savedManifest, setSavedManifest] = useState('');
  const [manifestSha, setManifestSha] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const loadTree = useCallback(async () => {
    const res = await fetch('/api/admin/tree');
    if (res.status === 401) { setAuthed(false); return; }
    setAuthed(true);
    if (!res.ok) { setLoadError((await res.json()).error ?? `HTTP ${res.status}`); return; }
    const data = await res.json();
    setNotes(data.notes);
    setManifest(data.manifest);
    setSavedManifest(JSON.stringify(data.manifest));
    setManifestSha(data.manifestSha);
  }, []);

  useEffect(() => { void loadTree(); }, [loadTree]);

  const tree = useMemo(() => (notes ? buildTree(notes) : null), [notes]);
  const dirty = manifest !== null && JSON.stringify(manifest) !== savedManifest;
  const publishedCount = notes && manifest ? countPublished(notes, manifest) : 0;
  const onToggle = useCallback((path: string, next: boolean) => {
    setManifest((m) => (m ? setState(m, path, next) : m));
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) { setLoginError('Invalid password'); return; }
    setPassword('');
    await loadTree();
  }

  async function publish() {
    if (!manifest) return;
    setStatus({ kind: 'working' });
    const res = await fetch('/api/admin/publish', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manifest, manifestSha }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setStatus({ kind: 'error', msg: data.error ?? `HTTP ${res.status}` }); return; }
    setSavedManifest(JSON.stringify(manifest));
    if (data.sha) setManifestSha(data.sha);
    setStatus({ kind: 'done', msg: data.dispatched ? 'Published — rebuild triggered.' : 'Published — set DEPLOY_HOOK_URL to auto-rebuild.' });
  }

  async function rebuild() {
    setStatus({ kind: 'working' });
    const res = await fetch('/api/admin/rebuild', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setStatus({ kind: 'error', msg: data.error ?? `HTTP ${res.status}` }); return; }
    setStatus({ kind: 'done', msg: data.dispatched ? 'Rebuild triggered.' : 'Set DEPLOY_HOOK_URL to rebuild.' });
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthed(false); setNotes(null); setManifest(null);
  }

  if (authed === null) return <p className="pt-loading">Loading…</p>;

  if (!authed) {
    return (
      <form className="pt-login" onSubmit={login}>
        <label className="lbl" htmlFor="pt-pw">Admin password</label>
        <input id="pt-pw" type="password" value={password} autoComplete="current-password"
          onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" className="pt-btn primary">Sign in</button>
        {loginError && <p className="pt-err">{loginError}</p>}
      </form>
    );
  }

  return (
    <div className="pt">
      {loadError && <p className="pt-err">{loadError}</p>}
      {!loadError && (!notes || !manifest) && <p className="pt-loading">Loading vault tree…</p>}
      {tree && manifest && (
        <>
          <div className="pt-toolbar">
            <input type="search" placeholder="filter notes…" aria-label="Filter notes"
              value={filter} onChange={(e) => setFilter(e.target.value.toLowerCase())} />
            <span className="pt-pubcount"><strong>{publishedCount}</strong> / {notes!.length} published</span>
            <button type="button" className="pt-btn" onClick={logout}>Sign out</button>
          </div>
          <nav className="pt-tree" aria-label="Vault notes">
            <ul>
              {tree.folders.map((f) => (
                <Folder key={f.path} node={f} manifest={manifest} filter={filter}
                  onToggle={onToggle} depth={0} />
              ))}
              {tree.notes.map((n) => {
                const on = effectiveState(n.path, manifest);
                return (
                  <li key={n.path}>
                    <div className="pt-row">
                      <span className="pt-name">{n.name}</span>
                      <Switch on={on} explicit={isExplicit(n.path, manifest)}
                        label={`Toggle note ${n.name}`} onToggle={() => onToggle(n.path, !on)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="pt-bar">
            <button type="button" className="pt-btn primary" disabled={!dirty || status.kind === 'working'} onClick={publish}>
              {dirty ? 'Publish changes' : 'No changes'}
            </button>
            <button type="button" className="pt-btn" disabled={status.kind === 'working'} onClick={rebuild}>Rebuild</button>
            {status.kind === 'done' && <span className="pt-ok">{status.msg}</span>}
            {status.kind === 'error' && <span className="pt-err">{status.msg}</span>}
            {status.kind === 'working' && <span className="pt-muted">working…</span>}
          </div>
        </>
      )}
    </div>
  );
}
