import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setErrored(false);
  }, [src]);

  if (!src || errored) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#16161B] via-[#111114] to-[#080808] border border-white/10 text-[#999999] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Film className="h-8 w-8 text-[#E50920]/70" aria-hidden="true" />
        {fallbackTitle && (
          <span className="mt-2 px-4 text-center text-xs font-medium text-[#999999] line-clamp-1">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
}
