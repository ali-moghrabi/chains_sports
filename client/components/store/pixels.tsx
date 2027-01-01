/** The brand's loose squares, as [column, row, opacity]. They thin out toward the left. */
const CELLS = [
  [9, 0, 1], [8, 0, 1], [6, 0, 0.55], [9, 1, 0.8], [7, 1, 1], [4, 1, 0.35], [9, 2, 1], [8, 2, 0.6], [5, 2, 0.75],
  [8, 3, 1], [6, 3, 0.4], [9, 4, 0.7], [7, 4, 0.85], [2, 3, 0.25], [9, 5, 0.35],
];

export const Pixels = ({ className }: { className?: string }) => (
  <svg aria-hidden viewBox="0 0 10 6" shapeRendering="crispEdges" className={className}>
    {CELLS.map(([x, y, opacity]) => (
      <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" opacity={opacity} className="fill-brand" />
    ))}
  </svg>
);
