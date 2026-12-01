import React, { useState } from 'react';
import { DailyMetrics } from '../types';

interface TrendsChartProps {
  metrics: DailyMetrics[];
  metricType: 'hrv' | 'resting_hr' | 'sleep' | 'load';
  isShared?: boolean;
}

export const TrendsChart: React.FC<TrendsChartProps> = ({
  metrics,
  metricType,
  isShared = true,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!isShared) {
    return (
      <div className="h-48 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-medium text-amber-400">Signal Masked by Athlete Consent</p>
        <p className="text-xs text-slate-400 max-w-sm mt-1">
          The athlete has opted not to share raw {metricType.toUpperCase()} history with the coach layer.
          This does not penalize their data confidence rating.
        </p>
      </div>
    );
  }

  // Filter valid data points
  const points = metrics
    .filter((m) => {
      if (metricType === 'hrv') return typeof m.hrv === 'number';
      if (metricType === 'resting_hr') return typeof m.resting_hr === 'number';
      if (metricType === 'sleep') return typeof m.sleep_minutes === 'number';
      if (metricType === 'load') return typeof m.load_minutes === 'number';
      return false;
    })
    .map((m) => {
      let val = 0;
      if (metricType === 'hrv') val = m.hrv!;
      if (metricType === 'resting_hr') val = m.resting_hr!;
      if (metricType === 'sleep') val = m.sleep_minutes! / 60; // hours
      if (metricType === 'load') val = m.load_minutes!;
      return { day: m.day, value: val, provider: m.provider };
    });

  if (points.length < 3) {
    return (
      <div className="h-48 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center justify-center text-xs text-slate-400">
        Insufficient history points to plot trend ({points.length} days recorded).
      </div>
    );
  }

  // Calculate baseline mean
  const values = points.map((p) => p.value);
  const meanVal = values.reduce((a, b) => a + b, 0) / values.length;
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const pad = (maxVal - minVal) * 0.2 || 5;
  const yMin = Math.max(0, Math.floor(minVal - pad));
  const yMax = Math.ceil(maxVal + pad);

  // SVG dimensions
  const width = 640;
  const height = 180;
  const paddingX = 40;
  const paddingY = 25;

  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const getX = (idx: number) => paddingX + (idx / (points.length - 1)) * chartW;
  const getY = (val: number) => paddingY + chartH - ((val - yMin) / (yMax - yMin)) * chartH;

  const pathD = points.reduce((acc, p, idx) => {
    const x = getX(idx);
    const y = getY(p.value);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  const areaD = `${pathD} L ${getX(points.length - 1)} ${paddingY + chartH} L ${getX(0)} ${paddingY + chartH} Z`;

  const unit = metricType === 'hrv' ? 'ms' : metricType === 'resting_hr' ? 'bpm' : metricType === 'sleep' ? 'h' : 'min';
  const label = metricType === 'hrv' ? 'Heart Rate Variability' : metricType === 'resting_hr' ? 'Resting Heart Rate' : metricType === 'sleep' ? 'Sleep Duration' : 'Training Load';
  const color = metricType === 'hrv' ? '#10b981' : metricType === 'resting_hr' ? '#06b6d4' : metricType === 'sleep' ? '#818cf8' : '#f59e0b';

  const hoveredPoint = hoverIndex !== null ? points[hoverIndex] : null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium text-slate-200">{label} (Last 28 Days)</span>
        <div className="flex items-center gap-4 tabular-nums">
          <span>Baseline Avg: <strong className="text-white">{meanVal.toFixed(1)} {unit}</strong></span>
          {hoveredPoint && (
            <span>
              {hoveredPoint.day.slice(5)}: <strong className="text-emerald-400">{hoveredPoint.value.toFixed(1)} {unit}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="relative rounded-xl bg-slate-950/80 border border-slate-800 p-2 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-44 overflow-visible"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={`grad-${metricType}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.25" />
              <stop offset="100%" stopColor={color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Baseline Reference Line */}
          <line
            x1={paddingX}
            y1={getY(meanVal)}
            x2={width - paddingX}
            y2={getY(meanVal)}
            stroke="#64748b"
            strokeDasharray="4 4"
            strokeWidth="1.2"
            opacity="0.6"
          />
          <text
            x={width - paddingX + 5}
            y={getY(meanVal) + 3}
            fill="#94a3b8"
            fontSize="10"
            fontFamily="monospace"
          >
            avg
          </text>

          {/* Area Fill */}
          <path d={areaD} fill={`url(#grad-${metricType})`} />

          {/* Trend Line */}
          <path
            d={pathD}
            fill="none"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {points.map((p, idx) => {
            const cx = getX(idx);
            const cy = getY(p.value);
            const isHovered = hoverIndex === idx;
            const isLatest = idx === points.length - 1;

            return (
              <g key={p.day} onMouseEnter={() => setHoverIndex(idx)}>
                {/* Hit target */}
                <circle cx={cx} cy={cy} r="12" fill="transparent" className="cursor-pointer" />
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 5 : isLatest ? 4 : 2}
                  fill={isLatest ? '#fff' : color}
                  stroke={isLatest ? color : '#0f172a'}
                  strokeWidth={isLatest ? 2 : 1}
                  className="transition-all"
                />
              </g>
            );
          })}

          {/* Hover Crosshair & Tooltip */}
          {hoverIndex !== null && hoveredPoint && (
            <g>
              <line
                x1={getX(hoverIndex)}
                y1={paddingY}
                x2={getX(hoverIndex)}
                y2={paddingY + chartH}
                stroke="#94a3b8"
                strokeDasharray="2 2"
                strokeWidth="1"
              />
              <circle
                cx={getX(hoverIndex)}
                cy={getY(hoveredPoint.value)}
                r="6"
                fill="#ffffff"
                stroke={color}
                strokeWidth="3"
              />
            </g>
          )}
        </svg>

        <div className="flex justify-between px-6 pt-1 text-[10px] font-mono text-slate-500">
          <span>{points[0].day}</span>
          <span>Baseline Window (28d)</span>
          <span>{points[points.length - 1].day} (Today)</span>
        </div>
      </div>
    </div>
  );
};
