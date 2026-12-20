import React, { useState } from 'react';
import { Building2, Car, Home, Shield, User } from 'lucide-react';

interface MediaThumbProps {
  src?: string;
  alt: string;
  kind?: 'character' | 'vehicle' | 'property' | 'business' | 'police';
  className?: string;
}

export const MediaThumb: React.FC<MediaThumbProps> = ({
  src,
  alt,
  kind = 'business',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  const Icon =
    kind === 'character'
      ? User
      : kind === 'vehicle'
      ? Car
      : kind === 'property'
      ? Home
      : kind === 'police'
      ? Shield
      : Building2;

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C1C24] via-[#131318] to-[#0D0D11] text-[#8E8A82] ${className}`}
        aria-label={alt}
      >
        <Icon className="w-6 h-6 text-[#D4AF37]/70" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
      loading="lazy"
    />
  );
};
