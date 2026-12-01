// Link neutralization — ported from ~/Projects/vault-site/scripts/lib/links.mjs.
// A link whose target is not published is rewritten to plain text so private
// note titles never leak as clickable links on the public site.

const WIKILINK_RE = /(!?)\[\[([^\][|#]+)(#[^\][|]*)?(\|([^\][]*))?\]\]/g;
const MDLINK_RE = /(!?)\[([^\]]*)\]\(([^)\s]+)\)/g;

export type IsTargetPublished = (target: string, isEmbed: boolean) => boolean;

export function neutralizeLinks(
  markdown: string,
  isTargetPublished: IsTargetPublished,
): { text: string; count: number } {
  let count = 0;
  let text = markdown.replace(
    WIKILINK_RE,
    (full: string, bang: string, target: string, _anchor: string, _pipe: string, alias?: string) => {
      if (isTargetPublished(target, bang === '!')) return full;
      count++;
      if (bang === '!') return '';
      return alias !== undefined ? alias : target.trim();
    },
  );
  text = text.replace(MDLINK_RE, (full: string, bang: string, label: string, dest: string) => {
    if (bang === '!') return full; // image embeds resolved via attachment copying
    const clean = decodeURIComponent(dest).replace(/#.*$/, '');
    if (/^https?:\/\//.test(clean) || !clean.endsWith('.md')) return full;
    if (isTargetPublished(clean, false)) return full;
    count++;
    return label;
  });
  return { text, count };
}
