/** Logo de la app: cuatro nodos conectados. Mismo dibujo que `public/favicon.svg`; toma el color del texto. */
export default function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden>
      <path d="M13.5 7L17 10.5M7 13.5L10.5 17M10.5 7L7 10.5M17 13.5L13.5 17" />
      <circle cx="12" cy="5.5" r="2" />
      <circle cx="12" cy="18.5" r="2" />
      <circle cx="5.5" cy="12" r="2" />
      <circle cx="18.5" cy="12" r="2" />
      <g fill="currentColor" stroke="none">
        <circle cx="5.5" cy="12" r="1.3" />
        <circle cx="12" cy="18.5" r="1.3" />
        <circle cx="18.5" cy="12" r="1.3" />
      </g>
    </svg>
  );
}
