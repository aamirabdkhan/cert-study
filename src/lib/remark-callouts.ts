// Remark plugin: Obsidian-style callouts `> [!type] title`.
// Known types keep their name; anything else renders as `callout-generic`.
const KNOWN = new Set([
  'note', 'tip', 'info', 'todo', 'abstract', 'summary', 'question', 'help',
  'warning', 'caution', 'important', 'danger', 'error', 'bug', 'fail', 'failure',
  'success', 'done', 'check', 'example', 'quote', 'cite',
  'fix', 'habit', 'health', 'extra',
]);

export default function remarkCallouts() {
  return (tree: any) => walk(tree);
}

function walk(node: any): void {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'blockquote') applyCallout(node);
  if (Array.isArray(node.children)) for (const c of node.children) walk(c);
}

function applyCallout(bq: any): void {
  const firstText = bq.children?.[0]?.children?.[0];
  if (!firstText || firstText.type !== 'text') return;
  const m = /^\[!([a-zA-Z]+)\]\s*(.*)$/.exec(firstText.value);
  if (!m) return;
  const type = m[1].toLowerCase();
  const cls = KNOWN.has(type) ? type : 'generic';
  firstText.value = m[2]; // keep the title text, drop the marker
  bq.data = bq.data || {};
  bq.data.hName = 'div';
  bq.data.hProperties = { className: ['callout', `callout-${cls}`] };
}
