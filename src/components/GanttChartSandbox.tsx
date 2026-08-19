import React, { useState } from "react";
import { BarChart3, Eye, Calendar, Users, AlertTriangle } from "lucide-react";
import { Task, CPMResult, ResourceOptimizationResult } from "../types";

interface GanttChartSandboxProps {
  tasks: Task[];
  cpmResult: CPMResult;
  resourceResult: ResourceOptimizationResult;
}

export const GanttChartSandbox: React.FC<GanttChartSandboxProps> = ({
  tasks,
  cpmResult,
  resourceResult,
}) => {
  const [showLateBars, setShowLateBars] = useState(false);
  const [showFloatBars, setShowFloatBars] = useState(true);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);

  const totalDays = Math.max(10, cpmResult.projectDuration);
  const dayWidth = 36;
  const rowHeight = 38;
  const taskDetails = cpmResult.taskDetails;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      
      {/* Gantt Controls Toolbar */}
      <div className="p-3.5 border-b border-slate-200/80 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <BarChart3 className="w-5 h-5 text-slate-800" />
          <h3 className="text-sm font-bold text-slate-900">动态联动甘特图 & 每日资源直方图</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 font-mono">
            Tc = {totalDays} 天
          </span>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <label className="flex items-center space-x-1.5 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={showFloatBars}
              onChange={(e) => setShowFloatBars(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>显示总时差 (TF) 缓冲条</span>
          </label>

          <label className="flex items-center space-x-1.5 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={showLateBars}
              onChange={(e) => setShowLateBars(e.target.checked)}
              className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
            <span>对比最迟开工计划 (Late Schedule)</span>
          </label>
        </div>
      </div>

      {/* Main Gantt Timeline Container */}
      <div className="overflow-x-auto p-4">
        <div
          className="relative min-w-max"
          style={{ width: 220 + totalDays * dayWidth + 40 }}
        >
          {/* Timeline Header Days */}
          <div className="flex border-b border-slate-300 pb-2 mb-2 sticky top-0 bg-white z-10">
            <div className="w-56 shrink-0 text-xs font-bold text-slate-700">
              工序名称 / 资源配置
            </div>
            <div className="flex-1 flex">
              {Array.from({ length: totalDays }).map((_, i) => (
                <div
                  key={`gantt-day-${i + 1}`}
                  className="text-center font-mono text-[11px] text-slate-500 border-r border-slate-200/60"
                  style={{ width: dayWidth }}
                >
                  D{i + 1}
                </div>
              ))}
            </div>
          </div>

          {/* SVG Gantt Bars */}
          <svg
            className="w-full"
            height={tasks.length * rowHeight + 10}
            style={{ width: 220 + totalDays * dayWidth }}
          >
            {/* Grid Columns */}
            {Array.from({ length: totalDays }).map((_, i) => {
              const x = 220 + i * dayWidth;
              return (
                <rect
                  key={`col-grid-${i}`}
                  x={x}
                  y={0}
                  width={dayWidth}
                  height={tasks.length * rowHeight}
                  className={i % 2 === 0 ? "fill-slate-50/50" : "fill-white"}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
              );
            })}

            {/* Task Rows */}
            {tasks.map((task, idx) => {
              const cDetail = taskDetails[task.id];
              const es = cDetail?.es || 0;
              const ef = cDetail?.ef || task.duration;
              const ls = cDetail?.ls || 0;
              const lf = cDetail?.lf || task.duration;
              const tf = cDetail?.tf || 0;
              const isCritical = cDetail?.isCritical || false;

              const y = idx * rowHeight;
              const barHeight = 18;
              const barY = y + (rowHeight - barHeight) / 2;

              const earlyStartX = 220 + es * dayWidth;
              const earlyBarWidth = (ef - es) * dayWidth;
              const floatWidth = tf * dayWidth;

              const lateStartX = 220 + ls * dayWidth;

              const isHovered = hoveredTaskId === task.id;

              return (
                <g
                  key={`gantt-task-${task.id}`}
                  onMouseEnter={() => setHoveredTaskId(task.id)}
                  onMouseLeave={() => setHoveredTaskId(null)}
                  className="cursor-pointer"
                >
                  {/* Row Highlight */}
                  <rect
                    x="0"
                    y={y}
                    width={220 + totalDays * dayWidth}
                    height={rowHeight}
                    className={
                      isHovered
                        ? "fill-amber-50/40"
                        : isCritical
                        ? "fill-rose-50/10"
                        : "fill-transparent"
                    }
                  />

                  {/* Task Info in Left Column */}
                  <text
                    x="10"
                    y={y + 22}
                    className={`text-xs ${
                      isCritical ? "font-bold fill-rose-700" : "font-medium fill-slate-800"
                    }`}
                  >
                    {task.id}. {task.name.slice(0, 8)}
                  </text>
                  <text x="140" y={y + 22} className="text-[10px] font-mono fill-slate-400">
                    {task.duration}d | {task.resourceDemand}人
                  </text>

                  {/* Float Buffer Zone (TF) */}
                  {showFloatBars && tf > 0 && (
                    <rect
                      x={earlyStartX + earlyBarWidth}
                      y={barY + 2}
                      width={floatWidth}
                      height={barHeight - 4}
                      rx="3"
                      className="fill-slate-200/80 stroke-slate-300 stroke-1 stroke-dashed"
                    />
                  )}

                  {/* Late Schedule Bar (Optional) */}
                  {showLateBars && (
                    <rect
                      x={lateStartX}
                      y={barY + 12}
                      width={earlyBarWidth}
                      height="4"
                      rx="2"
                      className="fill-indigo-400/70"
                    />
                  )}

                  {/* Early Schedule Main Bar */}
                  <rect
                    x={earlyStartX}
                    y={barY}
                    width={earlyBarWidth}
                    height={barHeight}
                    rx="4"
                    className={`transition-all ${
                      isCritical
                        ? "fill-rose-600 drop-shadow-xs"
                        : "fill-slate-700 hover:fill-slate-800"
                    }`}
                  />

                  {/* Text on Bar */}
                  <text
                    x={earlyStartX + 6}
                    y={barY + 13}
                    className="text-[10px] font-mono font-medium fill-white"
                  >
                    {task.id}
                  </text>

                  {/* Predecessor link arrows (subtle connector) */}
                  {(task.predecessors || []).map((predId) => {
                    const predIndex = tasks.findIndex((t) => t.id === predId);
                    if (predIndex === -1) return null;
                    const predDetail = taskDetails[predId];
                    const predEndX = 220 + (predDetail?.ef || 0) * dayWidth;
                    const predY = predIndex * rowHeight + rowHeight / 2;
                    const curY = y + rowHeight / 2;

                    return (
                      <path
                        key={`link-${predId}-${task.id}`}
                        d={`M ${predEndX} ${predY} L ${earlyStartX - 6} ${curY} L ${earlyStartX} ${curY}`}
                        fill="none"
                        stroke={isCritical && predDetail?.isCritical ? "#F43F5E" : "#CBD5E1"}
                        strokeWidth="1.2"
                        strokeDasharray={isCritical ? "none" : "2,2"}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Synchronized Daily Resource Loading Histogram */}
          <div className="mt-6 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-slate-700" />
                <h4 className="text-xs font-bold text-slate-900">每日资源负荷直方图 (Resource Loading Profile)</h4>
              </div>
              <div className="flex items-center space-x-3 text-[11px] text-slate-500">
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-3 rounded bg-slate-700 inline-block"></span>
                  <span>最早开工资源需求</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-3 rounded bg-emerald-500 inline-block"></span>
                  <span>均衡平滑后需求</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-0.5 bg-rose-500 inline-block"></span>
                  <span className="text-rose-600 font-medium">超载警戒线 ({resourceResult.limitThreshold})</span>
                </span>
              </div>
            </div>

            {/* Resource Bars */}
            <div className="flex items-end h-28 border-b border-slate-200 pl-56">
              {resourceResult.dailyProfile.map((dayItem) => {
                const maxVal = Math.max(resourceResult.maxDailyEarly, resourceResult.limitThreshold, 15);
                const heightPercent = (dayItem.earlyDemand / maxVal) * 100;
                const leveledHeightPercent = ((dayItem.leveledDemand || dayItem.earlyDemand) / maxVal) * 100;
                const isOver = dayItem.earlyDemand > resourceResult.limitThreshold;

                return (
                  <div
                    key={`res-day-${dayItem.day}`}
                    className="flex flex-col items-center justify-end h-full group relative border-r border-slate-100"
                    style={{ width: dayWidth }}
                  >
                    {/* Tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-1 z-20 bg-slate-900 text-white text-[10px] p-2 rounded-lg pointer-events-none shadow-md w-32">
                      <div className="font-bold">第 {dayItem.day} 天</div>
                      <div>最早需求: {dayItem.earlyDemand} 单位</div>
                      <div>均衡需求: {dayItem.leveledDemand} 单位</div>
                      <div>工序: {dayItem.activeEarlyTasks.join(", ")}</div>
                    </div>

                    {/* Threshold Line Segment */}
                    <div
                      className="absolute w-full border-t border-rose-400 border-dashed z-10"
                      style={{ bottom: `${(resourceResult.limitThreshold / maxVal) * 100}%` }}
                    />

                    {/* Demand Bar */}
                    <div className="w-full px-1 flex items-end justify-center space-x-0.5 h-full">
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-3 rounded-t transition-all ${
                          isOver ? "bg-rose-500" : "bg-slate-700"
                        }`}
                      />
                      <div
                        style={{ height: `${leveledHeightPercent}%` }}
                        className="w-3 rounded-t bg-emerald-500/80 transition-all"
                      />
                    </div>

                    {/* Day label */}
                    <span className="text-[10px] font-mono text-slate-400 mt-1">
                      {dayItem.earlyDemand}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
