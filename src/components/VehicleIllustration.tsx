import React, { useRef, useState } from 'react';
import { VEHICLE_CATALOG } from '../game/constants';

interface VehicleIllustrationProps {
  variantId: string;
  yearBuilt?: number;
  currentYear?: number;
  condition?: number;
  name: string;
  image?: string;
  className?: string;
}

export const VehicleIllustration: React.FC<VehicleIllustrationProps> = ({
  variantId,
  condition = 100,
  name,
  image,
  className = '',
}) => {
  const catalogImage = VEHICLE_CATALOG.find((item) => item.variantId === variantId)?.image;
  const resolvedImage = catalogImage || image || VEHICLE_CATALOG[0].image;
  const isVintageEra = true;
  const worn = condition < 70;

  const [tilt, setTilt] = useState<{ rx: number; ry: number; active: boolean }>({
    rx: 0,
    ry: 0,
    active: false,
  });
  const resetTimerRef = useRef<number | null>(null);

  const triggerTilt = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    const nx = rect.width > 0 ? ((clientX - rect.left) / rect.width) * 2 - 1 : 0;
    const ny = rect.height > 0 ? ((clientY - rect.top) / rect.height) * 2 - 1 : 0;
    const rx = Math.max(-11, Math.min(11, -ny * 10));
    const ry = Math.max(-11, Math.min(11, nx * 10));
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    setTilt({ rx, ry, active: true });
  };

  const releaseTilt = () => {
    if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setTilt({ rx: 0, ry: 0, active: false });
    }, 180);
  };

  return (
    <div
      data-testid="vehicle-image-3d"
      data-tilted={tilt.active ? 'true' : 'false'}
      onPointerDown={(e) => triggerTilt(e.clientX, e.clientY, e.currentTarget)}
      onPointerUp={releaseTilt}
      onPointerLeave={releaseTilt}
      onPointerCancel={releaseTilt}
      style={{ perspective: '950px' }}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden cursor-pointer touch-manipulation ${
        isVintageEra
          ? 'bg-[radial-gradient(circle_at_50%_50%,rgba(212,175,55,0.10),rgba(17,15,14,0.96)_76%)]'
          : 'bg-[radial-gradient(circle_at_50%_50%,rgba(148,163,184,0.10),rgba(13,14,19,0.96)_76%)]'
      } ${className}`}
    >
      <div
        className="w-full h-full flex items-center justify-center"
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(0.985)`
            : 'rotateX(0deg) rotateY(0deg) scale(1)',
          transition: tilt.active
            ? 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          transformStyle: 'preserve-3d',
        }}
      >
        <img
          src={resolvedImage}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          className={`w-full h-full object-contain p-1 select-none transition-transform duration-300 group-hover:scale-[1.04] drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)] ${
            worn ? 'saturate-75 contrast-95' : ''
          }`}
        />
      </div>
    </div>
  );
};
