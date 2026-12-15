type FitOptions = {
  width: number;
  height: number;
  lineHeight: number;
  minSize: number;
  maxSize: number;
  measure: (text: string, size: number) => number;
};

function wrapWords(words: string[], fits: (line: string) => boolean) {
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const letter of word) {
      if (line && !fits(line + letter)) {
        lines.push(line);
        line = "";
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Keep whole words where possible, shrinking before truncating. */
export function fitBannerText(message: string, options: FitOptions) {
  const { width, height, lineHeight, minSize, maxSize, measure } = options;
  const words = message.trim().split(/\s+/).filter(Boolean);
  for (let size = maxSize; size >= minSize; size--) {
    const maxLines = Math.floor(height / (size * lineHeight));
    if (maxLines < 1) continue;
    const fits = (text: string) => measure(text, size) <= width;
    const wrapped = wrapWords(words, fits);
    const overflow = wrapped.findIndex((line) => !fits(line));
    if (wrapped.length <= maxLines && overflow === -1) {
      return { size, lines: wrapped };
    }
    if (size === minSize) {
      const end = overflow === -1 ? maxLines : Math.min(maxLines, overflow + 1);
      const lines = wrapped.slice(0, end);
      const last = Array.from(lines[end - 1]!);
      while (last.length && !fits(`${last.join("").trimEnd()}…`)) last.pop();
      lines[end - 1] = fits("…") ? `${last.join("").trimEnd()}…` : "";
      return { size, lines };
    }
  }
  return { size: minSize, lines: [] };
}
