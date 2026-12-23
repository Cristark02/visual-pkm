import { X } from 'lucide-react';

interface EntityHeaderProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function EntityHeader({ title, subtitle, onClose }: EntityHeaderProps) {
  return (
    <div className="panel-header flex items-center justify-between py-3 pl-4 sm:pl-5 pr-3 border-b border-soft shrink-0">
      <div className="min-w-0 pr-2">
        {subtitle && (
          <span className="panel-kind block text-xs font-extrabold uppercase tracking-wider text-accent-ink">
            {subtitle}
          </span>
        )}
        <h2 className="font-extrabold text-ink text-base sm:text-lg truncate">
          {title}
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar panel de propiedades"
        className="w-11 h-11 shrink-0 flex items-center justify-center text-ink rounded-xl hover:bg-(--hover-strong) active:translate-y-px cursor-pointer"
      >
        <X size={18} />
      </button>
    </div>
  );
}
