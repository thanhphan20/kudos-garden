/** The shared SVG filter itself is mounted once in the root layout. */
export function HandFilter() {
  return <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}><filter id="hand"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" /><feDisplacementMap in="SourceGraphic" scale="1.2" /></filter></svg>;
}
