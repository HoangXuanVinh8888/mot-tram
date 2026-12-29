/** The lines of one practice square (田字格): dashed middle cross. The solid square is the box's border. */
export function GridLines() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full text-line-strong"
    >
      <path d="M0 50H100M50 0V100" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" fill="none" />
    </svg>
  )
}
