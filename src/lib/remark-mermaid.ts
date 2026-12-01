// Remark plugin: turn ```mermaid fences into <pre class="mermaid"> so the
// client-side mermaid script renders them, instead of Shiki highlighting the
// source as code. Mermaid reads textContent, so we HTML-escape the source.
interface MdNode {
  type: string;
  lang?: string;
  value?: string;
  children?: MdNode[];
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default function remarkMermaid() {
  return (tree: MdNode) => walk(tree);
}

function walk(node: MdNode): void {
  if (!node || !Array.isArray(node.children)) return;
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child.type === 'code' && child.lang === 'mermaid') {
      node.children[i] = {
        type: 'html',
        value: `<pre class="mermaid">${escapeHtml(child.value ?? '')}</pre>`,
      };
    } else {
      walk(child);
    }
  }
}
