import React from 'react';
import { DietType } from '../types';

interface DietMarkProps {
  diet: DietType;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
}

/**
 * Authentic Indian FSSAI-style square-and-dot dietary indicator.
 * Pure Veg = Emerald (#28C76F), Egg = Amber (#FF9F43).
 */
export const DietMark: React.FC<DietMarkProps> = ({ diet, size = 'sm', showLabel = false }) => {
  const color = diet === 'veg' ? '#28C76F' : '#FF9F43';
  const label = diet === 'veg' ? 'Pure Veg' : 'Egg';

  const dims =
    size === 'xs'
      ? { box: 'w-3.5 h-3.5 border-[1.5px] rounded-[3px]', dot: 'w-1.5 h-1.5' }
      : size === 'md'
      ? { box: 'w-[18px] h-[18px] border-[2px] rounded-[4px]', dot: 'w-2 h-2' }
      : { box: 'w-4 h-4 border-[1.5px] rounded-[3.5px]', dot: 'w-[7px] h-[7px]' };

  return (
    <span className="inline-flex items-center gap-1.5 shrink-0" title={label}>
      <span
        className={`inline-flex items-center justify-center shrink-0 ${dims.box}`}
        style={{ borderColor: color }}
        aria-label={label}
      >
        <span className={`rounded-full ${dims.dot}`} style={{ backgroundColor: color }} />
      </span>
      {showLabel && (
        <span className="text-[11px] font-semibold tracking-tight" style={{ color }}>
          {label}
        </span>
      )}
    </span>
  );
};
