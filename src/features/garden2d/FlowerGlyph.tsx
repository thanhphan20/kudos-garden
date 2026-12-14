import { mapFlowerGlyph } from "./glyphMapping";

export function FlowerGlyph({
  flower,
  className,
  decorative = true,
}: {
  flower: unknown;
  className?: string;
  decorative?: boolean;
}) {
  const glyph = mapFlowerGlyph(flower);
  const flowerLabel =
    glyph.species === "beanstalk" ? "Beanstalk" : `${glyph.species} flower`;

  return (
    <svg
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : flowerLabel}
      viewBox="0 0 48 48"
      className={className}
    >
      <g fill="var(--moss)">
        <path
          d={`M24 ${glyph.centerY}C27 27 19 35 24 46`}
          fill="none"
          stroke="var(--moss)"
          strokeWidth="1.8"
        />
        <path d="M23 40Q13 40 12 32Q22 32 23 40ZM23 37Q31 27 36 30Q34 38 23 37Z" />
      </g>
      <g transform={`translate(24 ${glyph.centerY})`}>
        {glyph.petals.map(({ angle, color }) => (
          <path
            key={angle}
            d={glyph.petalPath}
            fill={color}
            stroke="var(--ink)"
            strokeOpacity="0.14"
            strokeWidth="0.55"
            transform={`rotate(${angle}) scale(${glyph.scaleX} ${glyph.scaleY})`}
          />
        ))}
        <circle
          r={glyph.centerRadius}
          fill={glyph.centerColor}
          stroke="var(--ink)"
          strokeOpacity="0.4"
          strokeWidth="0.8"
        />
        {glyph.center === "ring" && (
          <circle
            r={glyph.centerRadius * 0.46}
            fill="none"
            stroke="var(--paper)"
            strokeWidth="1"
          />
        )}
        {glyph.center === "dotted" && (
          <path
            d="M0 0h.1M-1.25-1.15h.1m2.4 0h.1M-1.25 1.15h.1m2.4 0h.1"
            stroke="var(--paper)"
            strokeLinecap="round"
            strokeWidth=".85"
          />
        )}
      </g>
    </svg>
  );
}
