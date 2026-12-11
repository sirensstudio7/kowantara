function findTopLevelParagraphEnds(html: string): number[] {
  const tagRegex = /<\/?(blockquote|ul|ol|table|figure|p)\b[^>]*>/gi;
  const ends: number[] = [];
  let containerDepth = 0;

  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();
    const isClosing = fullTag.startsWith("</");

    if (tagName !== "p") {
      if (isClosing) {
        containerDepth = Math.max(0, containerDepth - 1);
      } else if (!fullTag.endsWith("/>")) {
        containerDepth += 1;
      }
      continue;
    }

    if (isClosing && containerDepth === 0) {
      ends.push(match.index + fullTag.length);
    }
  }

  return ends;
}

/**
 * Splits sanitized article HTML cleanly after top-level closing </p> tags
 * into 1, 2, or 3 balanced segments so inline "Baca Juga" boxes can be placed
 * at different positions (e.g. ~1/3 and ~2/3 through longer articles) without
 * breaking blockquotes, lists, tables, or figures.
 */
export function splitArticleHtmlIntoSegments(
  html: string,
  maxBreaks = 2
): string[] {
  if (!html || !html.trim()) {
    return html ? [html] : [];
  }

  const ends = findTopLevelParagraphEnds(html);
  const n = ends.length;

  if (n < 2 || maxBreaks <= 0) {
    return [html];
  }

  const cutIndices: number[] = [];

  if (maxBreaks >= 2 && n >= 4) {
    const cut1 = Math.max(0, Math.round(n / 3) - 1);
    const cut2 = Math.min(
      n - 2,
      Math.max(cut1 + 1, Math.round((n * 2) / 3) - 1)
    );
    cutIndices.push(cut1);
    if (cut2 > cut1 && cut2 < n - 1) {
      cutIndices.push(cut2);
    }
  } else {
    cutIndices.push(Math.floor(n / 2) - 1);
  }

  const segments: string[] = [];
  let cursor = 0;

  for (const idx of cutIndices) {
    const cutPos = ends[idx];
    const part = html.slice(cursor, cutPos);
    if (part.trim()) {
      segments.push(part);
    }
    cursor = cutPos;
  }

  const tail = html.slice(cursor).trim();
  if (tail) {
    segments.push(tail);
  }

  return segments.length > 0 ? segments : [html];
}

/**
 * Splits sanitized article HTML cleanly after a top-level closing </p> tag
 * near the midpoint of the body.
 */
export function splitArticleHtmlAtMidpoint(html: string): {
  before: string;
  after: string;
} {
  const segments = splitArticleHtmlIntoSegments(html, 1);
  return {
    before: segments[0] ?? html,
    after: segments[1] ?? "",
  };
}
