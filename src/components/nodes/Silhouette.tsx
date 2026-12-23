interface SilhouetteProps {
  /** Vértices en una caja de 100 x 100. */
  points?: string;
  /** Trazado en una caja de 1 x 1 (el corazón de las fotos). */
  path?: string;
  selected: boolean;
}

/**
 * Silueta detrás de una ficha recortada con clip-path, que no admite box-shadow ni outline:
 * desplazada hacia abajo hace de relieve y, con la ficha seleccionada, dibuja el aro.
 */
export default function Silhouette({ points, path, selected }: SilhouetteProps) {
  const layer = (className: string) =>
    path
      ? <path d={path} transform="scale(100)" vectorEffect="non-scaling-stroke" className={className} />
      : <polygon points={points} vectorEffect="non-scaling-stroke" className={className} />;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full overflow-visible pointer-events-none ${selected ? '' : 'translate-y-[3px]'}`}
    >
      {selected ? <>{layer('silhouette-ring')}{layer('silhouette-line')}</> : layer('silhouette-relief')}
    </svg>
  );
}
