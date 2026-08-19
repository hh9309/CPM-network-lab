import React, { useState } from "react";
import { GitCommit, Info, HelpCircle } from "lucide-react";
import { Task, CPMResult } from "../types";

interface TimeScaledNetworkViewProps {
  tasks: Task[];
  cpmResult: CPMResult;
}

export const TimeScaledNetworkView: React.FC<TimeScaledNetworkViewProps> = ({
  tasks,
  cpmResult,
}) => {
  const totalDays = Math.max(10, cpmResult.projectDuration);
  const dayWidth = 42; // pixels per day
  const rowHeight = 44;

  const taskDetails = cpmResult.taskDetails;

  // Render wavy line (波形线) for Free Float (FF)
  const renderWavyLine = (startX: number, endX: number, y: number) => {
    if (endX <= startX) return null;
    const length = endX - startX;
    const waveStep = 6;
    const waveCount = Math.floor(length / waveStep);

    let pathD = `M ${startX} ${y}`;
    for (let i = 0; i < waveCount; i++) {
      const x1 = startX + i * waveStep + waveStep * 0.25;
      const y1 = y - 3;
      const x2 = startX + i * waveStep + waveStep * 0.75;
      const y2 = y + 3;
      const x3 = startX + (i + 1) * waveStep;
      const y3 = y;
      pathD += ` Q ${x1} ${y1}, ${x1 + waveStep * 0.25} ${y} Q ${x2} ${y2}, ${x3} ${y3}`;
    }
    pathD += ` L ${endX} ${y}`;

    return (
      <path
        d={pathD}
        fill="none"
        stroke="#94A3B8"
        strokeWidth="1.5"
        className="transition-colors"
      />
    );
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      
      {/* Header Info */}
      <div className="p-4 border-b border-slate-200/80 bg-slate-50/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <GitCommit className="w-5 h-5 text-slate-800" />
          <h3 className="text-sm font-bold text-slate-900">双代号时标网络计划 (Time-Scaled Network)</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-mono">
            工期坐标标尺：0 ~ {totalDays} 天
          </span>
        </div>

        <div className="flex items-center space-x-3 text-xs text-slate-500">
          <span className="flex items-center space-x-1">
            <span className="w-4 h-0.5 bg-rose-500 inline-block"></span>
            <span className="font-semibold text-rose-700">关键工序 (无波形线)</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="w-4 h-0.5 bg-slate-700 inline-block"></span>
            <span>实工作箭线 (持续时间)</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="w-4 h-1 border-b border-dashed border-slate-400 inline-block"></span>
            <span className="text-slate-600 font-medium">波形线 (自由时差 FF)</span>
          </span>
        </div>
      </div>

      {/* Main Time-Scaled Canvas Container */}
      <div className="overflow-x-auto p-4">
        <div
          className="relative min-w-max"
          style={{ width: 180 + totalDays * dayWidth + 60 }}
        >
          {/* Time Coordinate Grid Header */}
          <div className="flex border-b border-slate-300 pb-2 mb-3 sticky top-0 bg-white z-10">
            <div className="w-44 shrink-0 text-xs font-bold text-slate-700">
              工序名称 / 代号
            </div>
            <div className="flex-1 flex">
              {Array.from({ length: totalDays + 1 }).map((_, day) => (
                <div
                  key={`day-header-${day}`}
                  className="text-center font-mono text-[11px] text-slate-500 border-r border-slate-200/60"
                  style={{ width: dayWidth }}
                >
                  {day}
                </div>
              ))}
            </div>
          </div>

          {/* SVG Diagram Canvas */}
          <svg
            className="w-full"
            height={tasks.length * rowHeight + 20}
            style={{ width: 180 + (totalDays + 1) * dayWidth }}
          >
            {/* Vertical Day Grid Lines */}
            {Array.from({ length: totalDays + 1 }).map((_, day) => {
              const x = 180 + day * dayWidth;
              return (
                <line
                  key={`grid-line-${day}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={tasks.length * rowHeight}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
              );
            })}

            {/* Task Rows */}
            {tasks.map((task, index) => {
              const cDetail = taskDetails[task.id];
              const es = cDetail?.es || 0;
              const ef = cDetail?.ef || task.duration;
              const ff = cDetail?.ff || 0;
              const isCritical = cDetail?.isCritical || false;

              const y = index * rowHeight + rowHeight / 2;
              const startX = 180 + es * dayWidth;
              const endX = 180 + ef * dayWidth;
              const waveEndX = 180 + (ef + ff) * dayWidth;

              return (
                <g key={`ts-task-${task.id}`}>
                  {/* Row background strip */}
                  <rect
                    x="0"
                    y={index * rowHeight}
                    width={180 + (totalDays + 1) * dayWidth}
                    height={rowHeight}
                    className={index % 2 === 0 ? "fill-slate-50/40" : "fill-white"}
                  />

                  {/* Task Label on Left */}
                  <text
                    x="10"
                    y={y + 4}
                    className={`text-xs font-medium ${
                      isCritical ? "fill-rose-700 font-bold" : "fill-slate-800"
                    }`}
                  >
                    {task.id}. {task.name.slice(0, 10)}
                  </text>

                  {/* Start Node Circle */}
                  <circle
                    cx={startX}
                    cy={y}
                    r="8"
                    className={`fill-white stroke-2 ${
                      isCritical ? "stroke-rose-600" : "stroke-slate-700"
                    }`}
                  />
                  <text
                    x={startX}
                    y={y + 3}
                    textAnchor="middle"
                    className="text-[9px] font-mono font-bold fill-slate-800"
                  >
                    {index + 1}
                  </text>

                  {/* Solid Activity Arrow (Horizontal Line) */}
                  <line
                    x1={startX + 8}
                    y1={y}
                    x2={endX - 4}
                    y2={y}
                    stroke={isCritical ? "#E11D48" : "#334155"}
                    strokeWidth={isCritical ? "3" : "2"}
                  />

                  {/* Arrow Head */}
                  <polygon
                    points={`${endX},${y} ${endX - 6},${y - 4} ${endX - 6},${y + 4}`}
                    fill={isCritical ? "#E11D48" : "#334155"}
                  />

                  {/* End Node Circle */}
                  <circle
                    cx={endX}
                    cy={y}
                    r="8"
                    className={`fill-white stroke-2 ${
                      isCritical ? "stroke-rose-600" : "stroke-slate-700"
                    }`}
                  />
                  <text
                    x={endX}
                    y={y + 3}
                    textAnchor="middle"
                    className="text-[9px] font-mono font-bold fill-slate-800"
                  >
                    {index + 2}
                  </text>

                  {/* Activity Name & Duration Label over the line */}
                  <text
                    x={(startX + endX) / 2}
                    y={y - 8}
                    textAnchor="middle"
                    className={`text-[10px] font-mono font-semibold ${
                      isCritical ? "fill-rose-600" : "fill-slate-700"
                    }`}
                  >
                    {task.id} (D={task.duration}d)
                  </text>

                  {/* Wavy Line for Free Float (波形线表示自由时差) */}
                  {ff > 0 && (
                    <g>
                      {renderWavyLine(endX + 8, waveEndX, y)}
                      <text
                        x={(endX + waveEndX) / 2}
                        y={y - 6}
                        textAnchor="middle"
                        className="text-[9px] font-mono fill-slate-400 font-medium"
                      >
                        FF={ff}d
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Footer Theory Highlight */}
      <div className="p-3 bg-amber-50/50 border-t border-amber-100 flex items-center space-x-2 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          <strong>时标网络图核心定律：</strong>实线在时间坐标轴上的水平投影长度即为该工序的持续时间；紧后波形线水平投影长度直接代表该工作的自由时差 (FF)；自始至终不出现波形线的贯通通路即为关键线路。
        </span>
      </div>
    </div>
  );
};
