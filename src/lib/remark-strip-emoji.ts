// Remark plugin + helper: strip emoji from note text so the published notes read
// clean (per Aamir's request). Render-time only — the Obsidian vault is untouched.
// Collapses the space an emoji leaves behind without blanket-trimming inline text
// (which would glue words across adjacent text nodes).
const EMOJI_CLUSTER =
  /\s*(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}]️?‍?)+\s*/gu;

export function stripEmoji(s: string): string {
  return s.replace(EMOJI_CLUSTER, (m: string, offset: number, full: string) => {
    // At the string ends: drop the cluster and its space cleanly.
    if (offset === 0 || offset + m.length === full.length) return '';
    // Mid-text: if the cluster touched a space on either side, leave one space
    // so neighbouring words don't glue together ("doors🎯 fast" -> "doors fast").
    return /^\s/.test(m) || /\s$/.test(m) ? ' ' : '';
  });
}

export default function remarkStripEmoji() {
  const walk = (node: any): void => {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'text' && typeof node.value === 'string') node.value = stripEmoji(node.value);
    if (Array.isArray(node.children)) for (const c of node.children) walk(c);
  };
  return (tree: any) => walk(tree);
}
