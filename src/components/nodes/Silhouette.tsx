import type { ReactNode } from 'react';

interface SilhouetteProps {
  /** Vértices en una caja de 100 x 100. */
  points?: string;
  /** Trazado en una caja de 1 x 1 (el corazón de las fotos). */
  path?: string;
  selected: boolean;
}

/**
 * Silueta detrás de una ficha recortada con clip-path, que no admite box-shadow ni outline:
 * dibuja el marco blanco con su relieve y, con la ficha seleccionada, el aro.
 */
export default function Silhouette({ points, path, selected }: SilhouetteProps) {
  const layer = (className: string) =>
    path
      ? <path d={path} transform="scale(100)" vectorEffect="non-scaling-stroke" className={className} />
      : <polygon points={points} vectorEffect="non-scaling-stroke" className={className} />;

  const sheet = (children: ReactNode, className = '') => (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full overflow-visible pointer-events-none ${className}`}
    >
      {children}
    </svg>
  );

  if (selected) return sheet(<>{layer('silhouette-ring')}{layer('silhouette-line')}{layer('silhouette-frame')}</>);
  return (
    <>
      {sheet(layer('silhouette-relief'), 'silhouette-drop translate-y-[4px]')}
      {sheet(<>{layer('silhouette-edge')}{layer('silhouette-frame')}</>)}
    </>
  );
}
