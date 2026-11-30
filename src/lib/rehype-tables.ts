// Rehype plugin: wrap every <table> in <div class="table-scroll"> so wide
// tables scroll within their block instead of breaking page layout on mobile.
export default function rehypeResponsiveTables() {
  return (tree: any) => walk(tree);
}

function walk(node: any): void {
  if (!node || !Array.isArray(node.children)) return;
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child && child.type === 'element' && child.tagName === 'table') {
      node.children[i] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'] },
        children: [child],
      };
      // do not descend into the wrapped table
    } else {
      walk(child);
    }
  }
}
