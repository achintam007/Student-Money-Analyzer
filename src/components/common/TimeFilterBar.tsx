import React from 'react';
import { Calendar } from 'lucide-react';
import { TimeFilterPreset } from '../../types/finance';
import { TIME_FILTER_LABELS } from '../../utils/financeUtils';

interface TimeFilterBarProps {
  presets: TimeFilterPreset[];
  preset: TimeFilterPreset;
  onPresetChange: (preset: TimeFilterPreset) => void;
  customStart: string;
  customEnd: string;
  onCustomStartChange: (val: string) => void;
  onCustomEndChange: (val: string) => void;
  labelOverrides?: Partial<Record<TimeFilterPreset, string>>;
}

export const TimeFilterBar: React.FC<TimeFilterBarProps> = ({
  presets,
  preset,
  onPresetChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
  labelOverrides,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPresetChange(p)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              preset === p
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {labelOverrides?.[p] || TIME_FILTER_LABELS[p]}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div className="flex items-center gap-2 text-xs">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            type="date"
            value={customStart}
            onChange={(e) => onCustomStartChange(e.target.value)}
            className="input-base py-1.5 px-2.5 text-xs w-auto"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => onCustomEndChange(e.target.value)}
            className="input-base py-1.5 px-2.5 text-xs w-auto"
          />
        </div>
      )}
    </div>
  );
};
