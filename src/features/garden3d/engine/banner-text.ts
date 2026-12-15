import { BANNER_LIMIT, bannerGraphemes } from "../../garden2d/banner";

export function bannerLetters(message: string) {
  return bannerGraphemes(message.trim().replace(/\s+/gu, " ")).slice(
    0,
    BANNER_LIMIT,
  );
}

const SAMPLE = 10;
export const BANNER_FONT_SIZE = 90;

/** Sample each glyph at a shared baseline, with a blank column between glyphs. */
export function sampleBanner(letters: readonly string[], family: string) {
  const context = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true })!;
  const font = `700 ${BANNER_FONT_SIZE}px ${family}`;
  context.font = font;
  const glyphs = letters.map((text) => ({
    text,
    metrics: context.measureText(text),
  }));
  const ascent = Math.ceil(
    Math.max(
      0,
      ...glyphs.map(({ metrics }) => metrics.actualBoundingBoxAscent),
    ) / SAMPLE,
  );
  const descent = Math.ceil(
    Math.max(
      0,
      ...glyphs.map(({ metrics }) => metrics.actualBoundingBoxDescent),
    ) / SAMPLE,
  );
  const height = ascent + descent;
  const cells: [column: number, row: number][] = [];
  let width = 0;
  if (!height) return { width, height, cells };

  for (const { text, metrics } of glyphs) {
    if (text === " ") {
      width += 3;
      continue;
    }
    const columns = Math.max(
      1,
      Math.ceil(
        (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight) /
          SAMPLE,
      ),
    );
    context.canvas.width = columns * SAMPLE;
    context.canvas.height = height * SAMPLE;
    context.font = font;
    context.fillText(text, metrics.actualBoundingBoxLeft, ascent * SAMPLE);
    const { data } = context.getImageData(
      0,
      0,
      columns * SAMPLE,
      height * SAMPLE,
    );
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < columns; column++) {
        let ink = 0;
        for (let dy = 0; dy < SAMPLE; dy++) {
          for (let dx = 0; dx < SAMPLE; dx++) {
            const pixel =
              (row * SAMPLE + dy) * columns * SAMPLE + column * SAMPLE + dx;
            ink += data[pixel * 4 + 3]!;
          }
        }
        if (ink >= SAMPLE ** 2 * 255 * 0.22) cells.push([width + column, row]);
      }
    }
    width += columns + 1;
  }
  return { width: width - 1, height, cells };
}
