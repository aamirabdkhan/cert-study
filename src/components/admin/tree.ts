// Tree model for the publish admin — ported from vault-admin Dashboard.tsx.
export interface FolderNode {
  name: string;
  path: string;
  folders: FolderNode[];
  notes: { name: string; path: string }[];
}

export function buildTree(paths: string[]): FolderNode {
  const root: FolderNode = { name: '', path: '', folders: [], notes: [] };
  for (const p of paths) {
    const parts = p.split('/');
    let node = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const seg = parts[i];
      let child = node.folders.find((f) => f.name === seg);
      if (!child) {
        child = { name: seg, path: node.path ? `${node.path}/${seg}` : seg, folders: [], notes: [] };
        node.folders.push(child);
      }
      node = child;
    }
    node.notes.push({ name: parts[parts.length - 1].replace(/\.md$/, ''), path: p });
  }
  return root;
}

export function descendantNotes(node: FolderNode): string[] {
  return [...node.notes.map((n) => n.path), ...node.folders.flatMap(descendantNotes)];
}
