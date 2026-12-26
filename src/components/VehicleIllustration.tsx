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
      className={`relative w-full h-full flex items-center justify-center overflow-hidden cursor-pointer touch-manipulation bg-transparent ${className}`}
    >
      <div
        className="w-full h-full flex items-center justify-center p-4 sm:p-5"
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.03)`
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
          className={`max-w-[76%] max-h-[80%] w-auto h-auto object-contain select-none transition-transform duration-300 group-hover:scale-[1.03] ${
            worn ? 'saturate-75 contrast-95' : ''
          }`}
        />
      </div>
    </div>
  );
};
