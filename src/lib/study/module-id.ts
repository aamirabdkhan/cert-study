export function canonicalModuleId(value: string | undefined): string | undefined {
  const match = value?.match(/(?:^|[^a-z0-9])m(?:odule)?\s*0*(\d+)\b/i);
  return match ? `m${match[1].padStart(2, '0')}` : undefined;
}

export function moduleIdFromContent(path: string, markdown: string, dayModules: ReadonlyMap<number, string> = new Map()): string | undefined {
  const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---/);
  const declared = frontmatter?.[1].match(/^module:\s*(.+?)\s*$/mi)?.[1];
  return canonicalModuleId(declared)
    ?? canonicalModuleId(path)
    ?? canonicalModuleId(markdown)
    ?? (() => {
      const day = frontmatter?.[1].match(/^day:\s*(\d+)\s*$/mi)?.[1] ?? path.match(/day[-_ ]*0*(\d+)/i)?.[1];
      return day ? dayModules.get(Number(day)) : undefined;
    })();
}
