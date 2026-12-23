import { X } from 'lucide-react';

interface EntityHeaderProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export function EntityHeader({ title, subtitle, onClose }: EntityHeaderProps) {
  return (
    <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[rgba(133,88,47,0.16)] bg-transparent shrink-0">
      <div className="min-w-0 pr-2">
        {subtitle && (
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-orange-600">
            {subtitle}
          </span>
        )}
        <h2 className="font-extrabold text-[#3b2418] text-base sm:text-lg truncate">
          {title}
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar panel de propiedades"
        className="p-2 text-[#8b6f5c] hover:text-red-600 rounded-full hover:bg-red-50 transition-all cursor-pointer"
      >
        <X size={16} />
      </button>
    </div>
  );
}
