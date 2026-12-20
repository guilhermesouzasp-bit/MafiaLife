import React from 'react';
import { getOrgCountryInfo } from '../game/constants';
import { OrgCountryCode } from '../game/types';

interface OrgFlagProps {
  orgId?: string | null;
  countryCode?: OrgCountryCode;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-4 h-[11px]',
  sm: 'w-5 h-[14px]',
  md: 'w-6 h-4',
};

/**
 * Bandeira SVG nítida do país representado por cada organização criminosa.
 * Substitui a bolinha colorida ao lado do nome da organização.
 */
export const OrgFlag: React.FC<OrgFlagProps> = ({
  orgId,
  countryCode,
  size = 'sm',
  className = '',
}) => {
  const info = getOrgCountryInfo(orgId, countryCode);
  const code = info.code;
  const label = `Bandeira da ${info.name}`;

  return (
    <span
      data-testid={`org-flag-${orgId || code.toLowerCase()}`}
      data-country={code}
      title={info.name}
      aria-label={label}
      role="img"
      className={`inline-flex items-center justify-center shrink-0 rounded-[2px] overflow-hidden ring-1 ring-white/25 shadow-xs ${SIZE_MAP[size]} ${className}`}
    >
      {code === 'IT' && (
        <svg viewBox="0 0 30 20" className="w-full h-full block" aria-hidden="true">
          <rect x="0" y="0" width="10" height="20" fill="#009246" />
          <rect x="10" y="0" width="10" height="20" fill="#F8FAFC" />
          <rect x="20" y="0" width="10" height="20" fill="#CE2B37" />
        </svg>
      )}
      {code === 'RU' && (
        <svg viewBox="0 0 30 20" className="w-full h-full block" aria-hidden="true">
          <rect x="0" y="0" width="30" height="6.67" fill="#F8FAFC" />
          <rect x="0" y="6.67" width="30" height="6.67" fill="#0039A6" />
          <rect x="0" y="13.33" width="30" height="6.67" fill="#D52B1E" />
        </svg>
      )}
      {code === 'CN' && (
        <svg viewBox="0 0 30 20" className="w-full h-full block" aria-hidden="true">
          <rect x="0" y="0" width="30" height="20" fill="#DE2910" />
          {/* Large star */}
          <polygon
            points="5.5,2.2 6.3,4.6 8.8,4.6 6.8,6.1 7.6,8.5 5.5,7 3.4,8.5 4.2,6.1 2.2,4.6 4.7,4.6"
            fill="#FFDE00"
          />
          {/* Four smaller stars in arc */}
          <circle cx="10.8" cy="2.6" r="1.05" fill="#FFDE00" />
          <circle cx="12.6" cy="4.4" r="1.05" fill="#FFDE00" />
          <circle cx="12.6" cy="7.0" r="1.05" fill="#FFDE00" />
          <circle cx="10.8" cy="8.9" r="1.05" fill="#FFDE00" />
        </svg>
      )}
      {code === 'CO' && (
        <svg viewBox="0 0 30 20" className="w-full h-full block" aria-hidden="true">
          <rect x="0" y="0" width="30" height="10" fill="#FCD116" />
          <rect x="0" y="10" width="30" height="5" fill="#003893" />
          <rect x="0" y="15" width="30" height="5" fill="#CE1126" />
        </svg>
      )}
    </span>
  );
};
