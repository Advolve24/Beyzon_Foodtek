/** Normalize the presentation of already-sanitized CMS HTML without changing its text. */
export function normalizeRichText(value: unknown, startLevel: 2 | 3 = 2): string {
  const levels = new Map<number, number>();
  let previousSource = 0;
  let previousLevel: number = startLevel;
  return String(value)
    .replace(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi, (_, doubleQuoted: string | undefined, singleQuoted: string | undefined, unquoted: string | undefined) => {
      const styles = doubleQuoted ?? singleQuoted ?? unquoted ?? '';
      const quote = singleQuoted !== undefined ? "'" : '"';
      const retained = styles.split(';').filter(declaration => !/^\s*(?:font|font-family|font-size|font-weight|line-height|letter-spacing)\s*:/i.test(declaration)).join(';');
      return retained.trim() ? `style=${quote}${retained}${quote}` : '';
    })
    .replace(/<(\/?)(h[1-6])\b([^>]*)>/gi, (_, closing: string, tag: string, attributes: string) => {
      const source = Number(tag[1]);
      if (closing) return `</h${levels.get(source) || startLevel}>`;
      const level = !previousSource ? startLevel : source > previousSource ? Math.min(6, previousLevel + 1) : levels.get(source) || startLevel;
      levels.set(source, level);
      previousSource = source;
      previousLevel = level;
      const typography = level === 2 ? 'heading-section' : level === 3 ? 'heading-subsection' : 'heading-nested';
      const styled = /\bclass\s*=/i.test(attributes)
        ? attributes.replace(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i, (_, doubleQuoted: string | undefined, singleQuoted: string | undefined, unquoted: string | undefined) => {
          const quote = singleQuoted !== undefined ? "'" : '"';
          return `class=${quote}${doubleQuoted ?? singleQuoted ?? unquoted ?? ''} ${typography}${quote}`;
        })
        : `${attributes} class="${typography}"`;
      return `<h${level}${styled}>`;
    });
}
