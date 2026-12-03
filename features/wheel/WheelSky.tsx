const glints = [
  [8, 24], [21, 13], [38, 20], [73, 12], [89, 26], [95, 52],
  [82, 75], [63, 83], [32, 77], [12, 69], [4, 47], [72, 47],
];

export function WheelSky({ animate = true }: { animate?: boolean }) {
  return <div className="wheel-sky" aria-hidden="true" data-animate={animate}>
    {glints.map(([left, top], index) =>
      <i className="wheel-glint" key={left} style={{
        left: left + '%', top: top + '%', animationDelay: (-index * .71) + 's',
      }} />
    )}
  </div>;
}
