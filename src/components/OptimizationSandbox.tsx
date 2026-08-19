import React, { useState, useMemo } from "react";
import { Sliders, Play, RotateCcw, TrendingDown, DollarSign, Users, AlertTriangle, CheckCircle2, ChevronRight } from "lucide-react";
import { Task, CPMResult, ResourceOptimizationResult } from "../types";
import { performTimeCostOptimization } from "../utils/optimization";

interface OptimizationSandboxProps {
  tasks: Task[];
  cpmResult: CPMResult;
  resourceResult: ResourceOptimizationResult;
  indirectCostRate: number;
}

export const OptimizationSandbox: React.FC<OptimizationSandboxProps> = ({
  tasks,
  cpmResult,
  resourceResult,
  indirectCostRate,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [userIndirectRate, setUserIndirectRate] = useState(indirectCostRate || 1000);

  // Compute Crashing steps
  const crashingOptimization = useMemo(() => {
    return performTimeCostOptimization(tasks, userIndirectRate);
  }, [tasks, userIndirectRate]);

  const currentStep = crashingOptimization.steps[currentStepIndex] || crashingOptimization.steps[0];
  const optimalStep = crashingOptimization.steps[crashingOptimization.optimalStepIndex];

  // SVG Chart for Cost Curves (Direct, Indirect, Total)
  const chartWidth = 550;
  const chartHeight = 220;
  const pad = 40;

  const minCost = Math.min(...crashingOptimization.steps.map((s) => Math.min(s.accumulatedDirectCost, s.accumulatedIndirectCost, s.totalCost)));
  const maxCost = Math.max(...crashingOptimization.steps.map((s) => s.totalCost)) * 1.05;

  const stepsCount = crashingOptimization.steps.length;

  const getX = (idx: number) => pad + (idx / Math.max(1, stepsCount - 1)) * (chartWidth - 2 * pad);
  const getY = (val: number) => chartHeight - pad - ((val - minCost) / Math.max(1, maxCost - minCost)) * (chartHeight - 2 * pad);

  const directCostPath = crashingOptimization.steps.reduce((acc, s, idx) => {
    return idx === 0 ? `M ${getX(idx)} ${getY(s.accumulatedDirectCost)}` : `${acc} L ${getX(idx)} ${getY(s.accumulatedDirectCost)}`;
  }, "");

  const indirectCostPath = crashingOptimization.steps.reduce((acc, s, idx) => {
    return idx === 0 ? `M ${getX(idx)} ${getY(s.accumulatedIndirectCost)}` : `${acc} L ${getX(idx)} ${getY(s.accumulatedIndirectCost)}`;
  }, "");

  const totalCostPath = crashingOptimization.steps.reduce((acc, s, idx) => {
    return idx === 0 ? `M ${getX(idx)} ${getY(s.totalCost)}` : `${acc} L ${getX(idx)} ${getY(s.totalCost)}`;
  }, "");

  return (
    <div className="space-y-6">
      
      {/* ======================================================== */}
      {/* MODULE 1: TIME-COST CRASHING OPTIMIZATION */}
      {/* ======================================================== */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        
        {/* Module Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">
                时间-成本优化沙盒 (Time-Cost Trade-off / Crashing)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              按单位赶工费用斜率 (ΔC/ΔT) 动态压缩关键路线，寻觅项目总成本最低的最优工期点
            </p>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <span className="text-slate-600 font-medium">项目间接费率:</span>
            <div className="flex items-center space-x-1">
              <input
                type="number"
                min="100"
                step="100"
                value={userIndirectRate}
                onChange={(e) => setUserIndirectRate(Math.max(100, Number(e.target.value) || 100))}
                className="w-20 px-2 py-1 text-xs font-mono font-bold text-slate-900 bg-slate-50 rounded border border-slate-300 focus:outline-none"
              />
              <span className="text-slate-500">元/天</span>
            </div>
          </div>
        </div>

        {/* Step-by-Step Interactive Player Bar */}
        <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-700">演播步骤:</span>
            <div className="flex items-center space-x-1">
              {crashingOptimization.steps.map((st, idx) => (
                <button
                  key={`step-btn-${idx}`}
                  onClick={() => setCurrentStepIndex(idx)}
                  className={`w-7 h-7 text-xs font-mono rounded-lg transition-all ${
                    currentStepIndex === idx
                      ? "bg-slate-900 text-white font-bold shadow-xs"
                      : idx === crashingOptimization.optimalStepIndex
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                  title={st.action}
                >
                  {idx}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentStepIndex(0)}
              className="px-2.5 py-1 text-xs bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 flex items-center space-x-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>基准</span>
            </button>
            <button
              onClick={() => setCurrentStepIndex(crashingOptimization.optimalStepIndex)}
              className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg flex items-center space-x-1 shadow-2xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>跳转至最佳成本点</span>
            </button>
          </div>
        </div>

        {/* Current Step Insight Card & Dynamic Cost Curves */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left: Step Details & Metrics */}
          <div className="lg:col-span-5 space-y-3">
            <div className="p-4 bg-slate-900 text-white rounded-xl shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-amber-400 font-mono font-bold">
                  第 {currentStep.stepIndex} 步: {currentStep.action}
                </span>
                {currentStep.stepIndex === crashingOptimization.optimalStepIndex && (
                  <span className="px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-bold rounded-full">
                    ★ 最优最低总费用点
                  </span>
                )}
              </div>

              <div className="text-sm font-bold text-slate-100">
                当前项目工期: <span className="text-amber-300 font-mono text-lg">{currentStep.currentDuration}</span> 天
                <span className="text-xs font-normal text-slate-400 ml-2">
                  (累计压缩 {currentStep.daysReduced} 天)
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
                <div>
                  <div className="text-slate-400 text-[10px]">累计直接费</div>
                  <div className="font-bold text-slate-200">¥{currentStep.accumulatedDirectCost.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px]">累计间接费</div>
                  <div className="font-bold text-slate-200">¥{currentStep.accumulatedIndirectCost.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[10px]">项目总成本</div>
                  <div className="font-bold text-amber-400 text-sm">¥{currentStep.totalCost.toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Explanation Note */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">演播记录: </span>
              {currentStep.explanation}
            </div>
          </div>

          {/* Right: SVG Cost Curves (Direct, Indirect, Total U-Curve) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-50/50 p-4 rounded-xl border border-slate-200">
            <div className="w-full flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-slate-800">工期-成本曲线关系图 (U型总成本)</span>
              <div className="flex items-center space-x-3 text-[11px]">
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-0.5 bg-amber-500 inline-block"></span>
                  <span className="text-amber-700 font-bold">总成本 (U型)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-0.5 bg-rose-500 inline-block"></span>
                  <span className="text-rose-700">直接费 (上升)</span>
                </span>
                <span className="flex items-center space-x-1">
                  <span className="w-3 h-0.5 bg-indigo-500 inline-block"></span>
                  <span className="text-indigo-700">间接费 (下降)</span>
                </span>
              </div>
            </div>

            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto">
              {/* Grid Lines */}
              <line x1={pad} y1={pad} x2={pad} y2={chartHeight - pad} stroke="#CBD5E1" strokeWidth="1" />
              <line x1={pad} y1={chartHeight - pad} x2={chartWidth - pad} y2={chartHeight - pad} stroke="#CBD5E1" strokeWidth="1" />

              {/* Direct Cost Line (Red) */}
              <path d={directCostPath} fill="none" stroke="#F43F5E" strokeWidth="2" />
              {/* Indirect Cost Line (Indigo) */}
              <path d={indirectCostPath} fill="none" stroke="#6366F1" strokeWidth="2" strokeDasharray="3,3" />
              {/* Total Cost Line (Amber) */}
              <path d={totalCostPath} fill="none" stroke="#F59E0B" strokeWidth="3" />

              {/* Optimal Step Marker */}
              {optimalStep && (
                <g>
                  <circle
                    cx={getX(crashingOptimization.optimalStepIndex)}
                    cy={getY(optimalStep.totalCost)}
                    r="5"
                    fill="#10B981"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={getX(crashingOptimization.optimalStepIndex)}
                    y={getY(optimalStep.totalCost) - 10}
                    textAnchor="middle"
                    className="text-[10px] font-mono font-bold fill-emerald-700"
                  >
                    最低成本 ¥{optimalStep.totalCost.toLocaleString()} ({optimalStep.currentDuration}d)
                  </text>
                </g>
              )}

              {/* Current Active Step Vertical Cursor */}
              <line
                x1={getX(currentStepIndex)}
                y1={pad}
                x2={getX(currentStepIndex)}
                y2={chartHeight - pad}
                stroke="#0F172A"
                strokeWidth="1.5"
                strokeDasharray="2,2"
              />
              <circle
                cx={getX(currentStepIndex)}
                cy={getY(currentStep.totalCost)}
                r="4"
                fill="#0F172A"
              />

              {/* X Axis Labels */}
              {crashingOptimization.steps.map((st, idx) => (
                <text
                  key={`lbl-${idx}`}
                  x={getX(idx)}
                  y={chartHeight - pad + 14}
                  textAnchor="middle"
                  className="text-[9px] font-mono fill-slate-500"
                >
                  {st.currentDuration}d
                </text>
              ))}
            </svg>
          </div>

        </div>

      </div>

      {/* ======================================================== */}
      {/* MODULE 2: RESOURCE OPTIMIZATION (LEVELING & ALLOCATION) */}
      {/* ======================================================== */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                资源优化 (工期固定-资源均衡 · 削峰填谷)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              利用非关键工作的总时差 (TF) 与自由时差 (FF) 平移开工时间，在工期不变前提下方差最小化
            </p>
          </div>

          <div className="flex items-center space-x-4 text-xs">
            <div className="text-slate-600">
              最早开工方差: <span className="font-mono font-bold text-slate-900">{resourceResult.varianceEarly.toFixed(2)}</span>
            </div>
            <div className="text-slate-600">
              ➔ 均衡后方差: <span className="font-mono font-bold text-emerald-700">{resourceResult.varianceLeveled.toFixed(2)}</span>
              <span className="text-[10px] text-emerald-600 ml-1">
                (平滑度提升 {(((resourceResult.varianceEarly - resourceResult.varianceLeveled) / Math.max(1, resourceResult.varianceEarly)) * 100).toFixed(0)}%)
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-xs text-slate-500 font-medium">每日最大资源峰值 (最早排程)</div>
            <div className="text-xl font-bold font-mono text-slate-900 mt-1">
              {resourceResult.maxDailyEarly} <span className="text-xs font-normal text-slate-500">单位/天</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              集中在前端密集开工导致的高峰负荷
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/50 rounded-xl border border-emerald-100">
            <div className="text-xs text-emerald-800 font-medium">削峰填谷后峰值 (均衡排程)</div>
            <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
              {resourceResult.maxDailyLeveled} <span className="text-xs font-normal text-emerald-600">单位/天</span>
            </div>
            <div className="text-[11px] text-emerald-700 mt-1">
              成功消除了部分峰值尖刺，人力更平稳
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-xs text-slate-500 font-medium">资源限量超载预警</div>
            <div className="text-xl font-bold font-mono text-rose-600 mt-1">
              {resourceResult.overloadedDaysCount} <span className="text-xs font-normal text-slate-500">天超限</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              基准可用上限为 {resourceResult.limitThreshold} 单位/天
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
