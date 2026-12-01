// Admin island: password login + two tabs (Publish tree / Sections editor).
// Loads the vault tree + manifest + site config once, edits them with the pure
// helpers in src/lib/vault/*, and saves both via /api/admin/publish.
// Reorder uses up/down move controls (reliable on touch); HTML5 drag is deferred.
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  countPublished, effectiveState, isExplicit, setState, type Manifest,
} from '../../lib/vault/manifest.ts';
import type { SiteConfig } from '../../lib/vault/sections.ts';
import {
  createSection, renameSection, removeSection, assignItem, unassignItem,
  moveSectionUp, moveSectionDown, moveItemUp, moveItemDown,
} from '../../lib/vault/section-edit.ts';
import { buildTree, descendantNotes, type FolderNode } from './tree.ts';

type Status = { kind: 'idle' | 'working' } | { kind: 'done' | 'error'; msg: string };

function Switch({ on, explicit, label, onToggle }: {
  on: boolean; explicit: boolean; label: string; onToggle: () => void;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label}
      title={`${on ? 'Published' : 'Private'}${explicit ? '' : ' (inherited)'}`}
      className={`pt-switch ${on ? 'on' : ''} ${explicit ? 'explicit' : 'inherited'}`}
      onClick={onToggle} />
  );
}

function Folder({ node, manifest, filter, onToggle, depth }: {
  node: FolderNode; manifest: Manifest; filter: string;
  onToggle: (p: string, n: boolean) => void; depth: number;
}) {
  const [open, setOpen] = useState(depth < 1);
  const notes = useMemo(() => descendantNotes(node), [node]);
  const pub = countPublished(notes, manifest);
  const on = effectiveState(node.path, manifest);
  const matches = (s: string) => s.toLowerCase().includes(filter);
  const vNotes = filter ? node.notes.filter((n) => matches(n.path)) : node.notes;
  const vFolders = filter ? node.folders.filter((f) => descendantNotes(f).some(matches)) : node.folders;
  const fo = filter.length > 0;
  if (filter && vNotes.length === 0 && vFolders.length === 0) return null;
  return (
    <li>
      <div className="pt-row pt-folder">
        <button type="button" className="pt-chevron" aria-expanded={open || fo}
          aria-label={`${open ? 'Collapse' : 'Expand'} ${node.name}`} onClick={() => setOpen(!open)}>
          {open || fo ? '▾' : '▸'}
        </button>
        <span className="pt-name">{node.name}</span>
        <span className={`pt-count ${pub > 0 ? 'some' : ''}`}>{pub}/{notes.length}</span>
        <Switch on={on} explicit={isExplicit(node.path, manifest)}
          label={`Toggle folder ${node.name}`} onToggle={() => onToggle(node.path, !on)} />
      </div>
      {(open || fo) && (
        <ul>
          {vFolders.map((f) => (
            <Folder key={f.path} node={f} manifest={manifest} filter={filter} onToggle={onToggle} depth={depth + 1} />
          ))}
          {vNotes.map((n) => {
            const no = effectiveState(n.path, manifest);
            return (
              <li key={n.path}>
                <div className="pt-row">
                  <span className="pt-name">{n.name}</span>
                  <Switch on={no} explicit={isExplicit(n.path, manifest)}
                    label={`Toggle note ${n.name}`} onToggle={() => onToggle(n.path, !no)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function PublishBody({ notes, manifest, setManifest }: {
  notes: string[]; manifest: Manifest; setManifest: (m: Manifest) => void;
}) {
  const [filter, setFilter] = useState('');
  const tree = useMemo(() => buildTree(notes), [notes]);
  const onToggle = useCallback((p: string, n: boolean) => setManifest(setState(manifest, p, n)), [manifest, setManifest]);
  return (
    <>
      <div className="pt-toolbar">
        <input type="search" placeholder="filter notes…" aria-label="Filter notes"
          value={filter} onChange={(e) => setFilter(e.target.value.toLowerCase())} />
        <span className="pt-pubcount"><strong>{countPublished(notes, manifest)}</strong> / {notes.length} published</span>
      </div>
      <nav className="pt-tree" aria-label="Vault notes">
        <ul>
          {tree.folders.map((f) => (
            <Folder key={f.path} node={f} manifest={manifest} filter={filter} onToggle={onToggle} depth={0} />
          ))}
          {tree.notes.map((n) => {
            const on = effectiveState(n.path, manifest);
            return (
              <li key={n.path}><div className="pt-row">
                <span className="pt-name">{n.name}</span>
                <Switch on={on} explicit={isExplicit(n.path, manifest)}
                  label={`Toggle note ${n.name}`} onToggle={() => onToggle(n.path, !on)} />
              </div></li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

// Distinct folder paths derived from the note list, for the assign picker.
function folderPaths(notes: string[]): string[] {
  const set = new Set<string>();
  for (const n of notes) {
    const parts = n.split('/');
    for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join('/'));
  }
  return [...set].sort();
}

function SectionsEditor({ notes, site, setSite }: {
  notes: string[]; site: SiteConfig; setSite: (s: SiteConfig) => void;
}) {
  const [newTitle, setNewTitle] = useState('');
  const folders = useMemo(() => folderPaths(notes), [notes]);
  return (
    <div className="se">
      <div className="se-new">
        <input placeholder="New section title…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
        <button type="button" className="pt-btn" disabled={!newTitle.trim()}
          onClick={() => { setSite(createSection(site, newTitle.trim())); setNewTitle(''); }}>Add section</button>
      </div>
      {site.sections.length === 0 && <p className="pt-muted">No sections yet. Published notes fall into a default “Notes” section until you add one.</p>}
      {site.sections.map((sec, si) => (
        <div className="se-section" key={sec.id}>
          <div className="se-head">
            <input className="se-title" value={sec.title}
              onChange={(e) => setSite(renameSection(site, sec.id, e.target.value))} aria-label="Section title" />
            <button type="button" className="se-mv" aria-label="Move section up" disabled={si === 0}
              onClick={() => setSite(moveSectionUp(site, sec.id))}>↑</button>
            <button type="button" className="se-mv" aria-label="Move section down" disabled={si === site.sections.length - 1}
              onClick={() => setSite(moveSectionDown(site, sec.id))}>↓</button>
            <button type="button" className="se-mv" aria-label="Delete section"
              onClick={() => setSite(removeSection(site, sec.id))}>✕</button>
          </div>
          <ul className="se-items">
            {sec.children.map((c, ci) => (
              <li key={c.path} className="se-item">
                <span className="se-kind">{c.type}</span>
                <span className="pt-name">{c.path}</span>
                <button type="button" className="se-mv" aria-label="Move up" disabled={ci === 0}
                  onClick={() => setSite(moveItemUp(site, sec.id, ci))}>↑</button>
                <button type="button" className="se-mv" aria-label="Move down" disabled={ci === sec.children.length - 1}
                  onClick={() => setSite(moveItemDown(site, sec.id, ci))}>↓</button>
                <button type="button" className="se-mv" aria-label="Remove"
                  onClick={() => setSite(unassignItem(site, sec.id, c.path))}>✕</button>
              </li>
            ))}
            {sec.children.length === 0 && <li className="pt-muted">Nothing assigned yet.</li>}
          </ul>
          <AssignRow notes={notes} folders={folders} onAssign={(path, type) => setSite(assignItem(site, sec.id, path, type))} />
        </div>
      ))}
    </div>
  );
}

function AssignRow({ notes, folders, onAssign }: {
  notes: string[]; folders: string[]; onAssign: (path: string, type: 'folder' | 'note') => void;
}) {
  const [val, setVal] = useState('');
  const isFolder = folders.includes(val);
  const known = isFolder || notes.includes(val);
  return (
    <div className="se-assign">
      <input list="se-paths" placeholder="assign a folder or note…" value={val} onChange={(e) => setVal(e.target.value)} />
      <datalist id="se-paths">
        {folders.map((f) => <option key={`f:${f}`} value={f}>{f} (folder)</option>)}
        {notes.map((n) => <option key={`n:${n}`} value={n} />)}
      </datalist>
      <button type="button" className="pt-btn" disabled={!known}
        onClick={() => { onAssign(val, isFolder ? 'folder' : 'note'); setVal(''); }}>Add</button>
    </div>
  );
}

export default function AdminApp() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [tab, setTab] = useState<'publish' | 'sections'>('publish');
  const [notes, setNotes] = useState<string[] | null>(null);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [manifestSha, setManifestSha] = useState<string | null>(null);
  const [site, setSite] = useState<SiteConfig | null>(null);
  const [siteSha, setSiteSha] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState('');
  const [loadError, setLoadError] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  const loadTree = useCallback(async () => {
    const res = await fetch('/api/admin/tree');
    if (res.status === 401) { setAuthed(false); return; }
    setAuthed(true);
    if (!res.ok) { setLoadError((await res.json()).error ?? `HTTP ${res.status}`); return; }
    const d = await res.json();
    setNotes(d.notes); setManifest(d.manifest); setManifestSha(d.manifestSha);
    setSite(d.site); setSiteSha(d.siteSha);
    setSavedKey(JSON.stringify({ m: d.manifest, s: d.site }));
  }, []);
  useEffect(() => { void loadTree(); }, [loadTree]);

  const dirty = manifest && site ? JSON.stringify({ m: manifest, s: site }) !== savedKey : false;

  async function login(e: React.FormEvent) {
    e.preventDefault(); setLoginError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }),
    });
    if (!res.ok) { setLoginError('Invalid password'); return; }
    setPassword(''); await loadTree();
  }
  async function publish() {
    if (!manifest || !site) return;
    setStatus({ kind: 'working' });
    const res = await fetch('/api/admin/publish', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manifest, manifestSha, site, siteSha }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setStatus({ kind: 'error', msg: d.error ?? `HTTP ${res.status}` }); return; }
    if (d.sha) setManifestSha(d.sha);
    if (d.siteSha) setSiteSha(d.siteSha);
    setSavedKey(JSON.stringify({ m: manifest, s: site }));
    setStatus({ kind: 'done', msg: d.dispatched ? 'Published — rebuild triggered.' : 'Published — set DEPLOY_HOOK_URL to auto-rebuild.' });
  }
  async function rebuild() {
    setStatus({ kind: 'working' });
    const res = await fetch('/api/admin/rebuild', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    const d = await res.json().catch(() => ({}));
    setStatus(res.ok ? { kind: 'done', msg: d.dispatched ? 'Rebuild triggered.' : 'Set DEPLOY_HOOK_URL to rebuild.' }
      : { kind: 'error', msg: d.error ?? `HTTP ${res.status}` });
  }
  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    setAuthed(false); setNotes(null); setManifest(null); setSite(null);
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
  if (loadError) return <p className="pt-err">{loadError}</p>;
  if (!notes || !manifest || !site) return <p className="pt-loading">Loading vault tree…</p>;

  return (
    <div className="pt">
      <div className="pt-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'publish'}
          className={`pt-tab ${tab === 'publish' ? 'active' : ''}`} onClick={() => setTab('publish')}>Publish</button>
        <button type="button" role="tab" aria-selected={tab === 'sections'}
          className={`pt-tab ${tab === 'sections' ? 'active' : ''}`} onClick={() => setTab('sections')}>Sections</button>
        <button type="button" className="pt-btn" onClick={logout} style={{ marginLeft: 'auto' }}>Sign out</button>
      </div>

      {tab === 'publish'
        ? <PublishBody notes={notes} manifest={manifest} setManifest={setManifest} />
        : <SectionsEditor notes={notes} site={site} setSite={setSite} />}

      <div className="pt-bar">
        <button type="button" className="pt-btn primary" disabled={!dirty || status.kind === 'working'} onClick={publish}>
          {dirty ? 'Publish changes' : 'No changes'}
        </button>
        <button type="button" className="pt-btn" disabled={status.kind === 'working'} onClick={rebuild}>Rebuild</button>
        {status.kind === 'done' && <span className="pt-ok">{status.msg}</span>}
        {status.kind === 'error' && <span className="pt-err">{status.msg}</span>}
        {status.kind === 'working' && <span className="pt-muted">working…</span>}
      </div>
    </div>
  );
}
