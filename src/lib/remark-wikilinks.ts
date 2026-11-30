// Remark plugin: resolve Obsidian `[[Name]]` / `[[Name|alias]]` wikilinks.
// Known slug (from the passed index) -> link node; unknown -> broken-link span.
import { slugify } from './notes.ts';

const RE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

interface Opts { index?: Map<string, string>; }

export default function remarkWikilinks(opts: Opts = {}) {
  const index = opts.index ?? new Map<string, string>();
  const walk = (node: any): void => {
    if (!node || !Array.isArray(node.children)) return;
    for (let i = 0; i < node.children.length; i++) {
      const c = node.children[i];
      if (c && c.type === 'text' && c.value.includes('[[')) {
        const parts = split(c.value, index);
        if (parts.length !== 1) {
          node.children.splice(i, 1, ...parts);
          i += parts.length - 1;
        }
      } else {
        walk(c);
      }
    }
  };
  return (tree: any) => walk(tree);
}

function split(value: string, index: Map<string, string>): any[] {
  const out: any[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  RE.lastIndex = 0;
  while ((m = RE.exec(value))) {
    if (m.index > last) out.push({ type: 'text', value: value.slice(last, m.index) });
    const name = m[1].trim();
    const alias = (m[2] ?? m[1]).trim();
    const route = index.get(slugify(name));
    if (route) out.push({ type: 'link', url: route, children: [{ type: 'text', value: alias }] });
    else out.push({ type: 'html', value: `<span class="broken-link">${alias}</span>` });
    last = m.index + m[0].length;
  }
  if (out.length === 0) return [{ type: 'text', value }];
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}
