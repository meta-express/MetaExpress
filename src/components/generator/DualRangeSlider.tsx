import React, { useRef, useState, useEffect, useCallback } from 'react';

interface DualRangeSliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  minValue: number;
  maxValue: number;
  unit?: string;
  accentColor?: 'blue' | 'emerald' | 'amber' | 'violet' | 'cyan';
  onChange: (minVal: number, maxVal: number) => void;
}

export const DualRangeSlider: React.FC<DualRangeSliderProps> = ({
  label,
  min,
  max,
  step = 1,
  minValue,
  maxValue,
  unit = '',
  accentColor = 'blue',
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<'min' | 'max' | null>(null);

  const minVal = Math.max(min, Math.min(minValue, maxValue));
  const maxVal = Math.min(max, Math.max(minValue, maxValue));

  const minPercent = Math.max(0, Math.min(100, ((minVal - min) / (max - min)) * 100));
  const maxPercent = Math.max(0, Math.min(100, ((maxVal - min) / (max - min)) * 100));

  const trackBgColor =
    accentColor === 'emerald'
      ? 'bg-emerald-500'
      : accentColor === 'amber'
      ? 'bg-amber-500'
      : accentColor === 'violet'
      ? 'bg-violet-500'
      : accentColor === 'cyan'
      ? 'bg-[#66F4FF]'
      : 'bg-blue-500';

  const textColor =
    accentColor === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-400'
      : accentColor === 'amber'
      ? 'text-amber-600 dark:text-amber-400'
      : accentColor === 'violet'
      ? 'text-violet-600 dark:text-violet-400'
      : accentColor === 'cyan'
      ? 'text-cyan-600 dark:text-[#66F4FF]'
      : 'text-blue-600 dark:text-blue-400';

  const thumbBgColor =
    accentColor === 'emerald'
      ? 'bg-emerald-500'
      : accentColor === 'amber'
      ? 'bg-amber-500'
      : accentColor === 'violet'
      ? 'bg-violet-500'
      : accentColor === 'cyan'
      ? 'bg-[#66F4FF]'
      : 'bg-blue-500';

  // Calculate value from mouse/touch X coordinate
  const getValueFromX = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return min;
      const rect = trackRef.current.getBoundingClientRect();
      const width = rect.width;
      if (width <= 0) return min;
      const offsetX = Math.max(0, Math.min(width, clientX - rect.left));
      const rawRatio = offsetX / width;
      const rawVal = min + rawRatio * (max - min);

      // Snap to step
      const steppedVal = Math.round((rawVal - min) / step) * step + min;
      return Math.max(min, Math.min(max, steppedVal));
    },
    [min, max, step]
  );

  const handlePointerDownTrack = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const clickedVal = getValueFromX(e.clientX);

    const distToMin = Math.abs(clickedVal - minVal);
    const distToMax = Math.abs(clickedVal - maxVal);

    let target: 'min' | 'max';
    if (distToMin < distToMax) {
      target = 'min';
    } else if (distToMax < distToMin) {
      target = 'max';
    } else {
      target = clickedVal < minVal ? 'min' : 'max';
    }

    setDragging(target);

    if (target === 'min') {
      const newMin = Math.min(clickedVal, maxVal - step);
      onChange(newMin, maxVal);
    } else {
      const newMax = Math.max(clickedVal, minVal + step);
      onChange(minVal, newMax);
    }
  };

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const currentVal = getValueFromX(e.clientX);
      if (dragging === 'min') {
        const newMin = Math.min(currentVal, maxVal - step);
        onChange(newMin, maxVal);
      } else if (dragging === 'max') {
        const newMax = Math.max(currentVal, minVal + step);
        onChange(minVal, newMax);
      }
    };

    const handlePointerUp = () => {
      setDragging(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragging, minVal, maxVal, step, getValueFromX, onChange]);

  return (
    <div className="space-y-1 select-none">
      <div className="flex justify-between items-center text-xs font-medium">
        <span className="text-[#111827] dark:text-zinc-300 font-semibold">{label}</span>
        <span className={`${textColor} font-mono font-semibold text-[11px] bg-slate-100 dark:bg-zinc-900/80 px-2 py-0.5 rounded border border-[#E5E7EB] dark:border-[#27272a]`}>
          {minVal} – {maxVal} {unit}
        </span>
      </div>

      <div className="px-2.5 py-1">
        <div
          ref={trackRef}
          onPointerDown={handlePointerDownTrack}
          className="relative w-full h-5 flex items-center cursor-pointer group touch-none"
        >
          {/* Base Track */}
          <div className="absolute w-full h-1.5 bg-slate-200 dark:bg-zinc-800 rounded-lg pointer-events-none" />

          {/* Selected Range Highlight Track */}
          <div
            className={`absolute h-1.5 rounded-lg pointer-events-none ${trackBgColor}`}
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(0, maxPercent - minPercent)}%`,
            }}
          />

          {/* Min Thumb */}
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragging('min');
            }}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full ${thumbBgColor} border-2 border-white dark:border-zinc-900 shadow-md cursor-grab active:cursor-grabbing transition-transform ${
              dragging === 'min' ? 'scale-125 z-20' : 'hover:scale-110 z-10'
            }`}
            style={{ left: `${minPercent}%` }}
          />

          {/* Max Thumb */}
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragging('max');
            }}
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full ${thumbBgColor} border-2 border-white dark:border-zinc-900 shadow-md cursor-grab active:cursor-grabbing transition-transform ${
              dragging === 'max' ? 'scale-125 z-20' : 'hover:scale-110 z-10'
            }`}
            style={{ left: `${maxPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
};
