import React, { useState } from "react";
import { Calculator, ArrowRight, ArrowLeft, CheckCircle2, ChevronRight, Hash, Sparkles } from "lucide-react";
import { Task, CPMResult, CPMTaskDetail } from "../types";

interface CPMDetailedDerivationProps {
  tasks: Task[];
  cpmResult: CPMResult;
}

export const CPMDetailedDerivation: React.FC<CPMDetailedDerivationProps> = ({
  tasks,
  cpmResult,
}) => {
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    tasks[0]?.id || ""
  );

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const currentDetail = cpmResult.taskDetails[selectedTaskId];
  const currentTask = taskMap.get(selectedTaskId);

  return (
    <div className="space-y-6">
      
      {/* Overview Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">项目计算总工期 (Tc)</div>
          <div className="mt-1 text-2xl font-bold font-mono text-slate-900">
            {cpmResult.projectDuration} <span className="text-xs font-normal text-slate-500">天</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            由所有终止节点的最早完成时间 max(EF) 决定
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">关键工序数量</div>
          <div className="mt-1 text-2xl font-bold font-mono text-rose-600">
            {cpmResult.criticalTaskIds.size} <span className="text-xs font-normal text-slate-500">/ {tasks.length} 项</span>
          </div>
          <div className="mt-1 text-[11px] text-rose-600 font-medium">
            满足总时差 TF = 0 的核心工作
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">关键路径条数</div>
          <div className="mt-1 text-2xl font-bold font-mono text-slate-900">
            {cpmResult.criticalPaths.length} <span className="text-xs font-normal text-slate-500">条</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 truncate">
            {cpmResult.criticalPaths.map((p) => p.join("➔")).join(" | ")}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="text-xs text-slate-500 font-medium">拓扑执行顺序</div>
          <div className="mt-1 text-lg font-bold font-mono text-slate-900 truncate">
            {cpmResult.topologicalOrder.join(" ➔ ")}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            基于有向无环图 Kahn 算法解析
          </div>
        </div>
      </div>

      {/* Main Derivation Two-Column Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Task List & Parameter Matrix */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200/80 bg-slate-50/80 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Calculator className="w-4 h-4 text-slate-700" />
              <h3 className="text-sm font-bold text-slate-900">六大时间参数推导全览表</h3>
            </div>
            <span className="text-xs text-slate-500">点击单行查看分步代入推导</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/70 text-slate-600 border-b border-slate-200 font-medium">
                  <th className="py-2.5 px-3 text-center">ID</th>
                  <th className="py-2.5 px-3">工序名称</th>
                  <th className="py-2.5 px-2 text-center">工期D</th>
                  <th className="py-2.5 px-2 text-center text-emerald-700">ES</th>
                  <th className="py-2.5 px-2 text-center text-emerald-700">EF</th>
                  <th className="py-2.5 px-2 text-center text-indigo-700">LS</th>
                  <th className="py-2.5 px-2 text-center text-indigo-700">LF</th>
                  <th className="py-2.5 px-2 text-center font-bold">TF</th>
                  <th className="py-2.5 px-2 text-center">FF</th>
                  <th className="py-2.5 px-3 text-center">路线属性</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {cpmResult.topologicalOrder.map((taskId) => {
                  const detail = cpmResult.taskDetails[taskId];
                  if (!detail) return null;
                  const isSelected = selectedTaskId === taskId;
                  const isCritical = detail.isCritical;

                  return (
                    <tr
                      key={taskId}
                      onClick={() => setSelectedTaskId(taskId)}
                      className={`cursor-pointer transition-all duration-300 relative ${
                        isSelected
                          ? isCritical
                            ? "bg-rose-100/90 ring-2 ring-rose-500 font-medium"
                            : "bg-blue-50/90 ring-2 ring-blue-500 font-medium"
                          : isCritical
                          ? "animate-critical-row hover:bg-rose-100/90"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-900">
                        <div className="flex items-center justify-center">
                          {isCritical && (
                            <span className="relative flex h-2 w-2 mr-1 shrink-0" title="关键工序">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
                            </span>
                          )}
                          <span className={isCritical ? "text-rose-900 font-black" : ""}>{taskId}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 font-sans">
                        <span className={isCritical ? "font-semibold text-rose-950" : ""}>{detail.name}</span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-semibold text-slate-800">
                        {detail.duration}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-emerald-700 font-medium">
                        {detail.es}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-emerald-700 font-semibold">
                        {detail.ef}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-indigo-700 font-medium">
                        {detail.ls}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-indigo-700 font-semibold">
                        {detail.lf}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono font-bold">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-black ${
                            isCritical ? "bg-rose-600 text-white shadow-xs" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {detail.tf}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-slate-600">
                        {detail.ff}
                      </td>
                      <td className="py-2.5 px-3 text-center font-sans">
                        {isCritical ? (
                          <span className="inline-flex items-center justify-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shadow-xs animate-critical-badge">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                            <span>★ 关键核心</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">非关键</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Step-by-Step Derivation Breakdown for Selected Task */}
        <div className="lg:col-span-5 space-y-4">
          {currentDetail && currentTask ? (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-base font-bold font-mono text-slate-900">
                      工序 [{currentDetail.id}]
                    </span>
                    <span className="text-sm font-semibold text-slate-800">
                      {currentDetail.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    持续时间 D = {currentDetail.duration} 天 · 拓扑层级 Level {currentDetail.level}
                  </div>
                </div>

                {currentDetail.isCritical && (
                  <span className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">
                    关键路线工序
                  </span>
                )}
              </div>

              {/* Step 1: Forward Pass ES & EF */}
              <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 space-y-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-900">
                  <ArrowRight className="w-4 h-4 text-emerald-600" />
                  <span>1. 前推法计算 (Forward Pass: ES & EF)</span>
                </div>
                
                <div className="text-xs text-emerald-950 font-mono space-y-1">
                  <div>
                    <strong>紧前工序:</strong>{" "}
                    {currentDetail.predecessors.length > 0
                      ? currentDetail.predecessors.join(", ")
                      : "无 (初始起始工作)"}
                  </div>
                  <div>
                    <strong>最早开始 ES:</strong>{" "}
                    {currentDetail.predecessors.length === 0 ? (
                      "0 (初始项目启动时间)"
                    ) : (
                      `max(${currentDetail.predecessors
                        .map((p) => `EF(${p})=${cpmResult.taskDetails[p]?.ef}`)
                        .join(", ")}) = ${currentDetail.es}`
                    )}
                  </div>
                  <div>
                    <strong>最早完成 EF:</strong> ES + D = {currentDetail.es} + {currentDetail.duration} ={" "}
                    <span className="font-bold underline">{currentDetail.ef} 天</span>
                  </div>
                </div>
              </div>

              {/* Step 2: Backward Pass LF & LS */}
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-indigo-900">
                  <ArrowLeft className="w-4 h-4 text-indigo-600" />
                  <span>2. 后推法计算 (Backward Pass: LF & LS)</span>
                </div>

                <div className="text-xs text-indigo-950 font-mono space-y-1">
                  <div>
                    <strong>紧后工序:</strong>{" "}
                    {currentDetail.successors.length > 0
                      ? currentDetail.successors.join(", ")
                      : "无 (终止收尾工作)"}
                  </div>
                  <div>
                    <strong>最迟完成 LF:</strong>{" "}
                    {currentDetail.successors.length === 0 ? (
                      `项目总工期 Tc = ${cpmResult.projectDuration}`
                    ) : (
                      `min(${currentDetail.successors
                        .map((s) => `LS(${s})=${cpmResult.taskDetails[s]?.ls}`)
                        .join(", ")}) = ${currentDetail.lf}`
                    )}
                  </div>
                  <div>
                    <strong>最迟开始 LS:</strong> LF - D = {currentDetail.lf} - {currentDetail.duration} ={" "}
                    <span className="font-bold underline">{currentDetail.ls} 天</span>
                  </div>
                </div>
              </div>

              {/* Step 3: Float Time Analysis TF & FF */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900">
                  <Hash className="w-4 h-4 text-slate-700" />
                  <span>3. 时差分析 (Float: TF & FF)</span>
                </div>

                <div className="text-xs text-slate-700 font-mono space-y-1.5">
                  <div>
                    <strong>总时差 (Total Float, TF):</strong>
                    <div className="text-slate-600 text-[11px] font-sans">
                      在不影响项目总工期的前提下，该工作可以延误的最大时间量：
                    </div>
                    <div className="mt-0.5">
                      TF = LS - ES = LF - EF = {currentDetail.ls} - {currentDetail.es} ={" "}
                      <span className="font-bold text-slate-900">{currentDetail.tf} 天</span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-slate-200/60">
                    <strong>自由时差 (Free Float, FF):</strong>
                    <div className="text-slate-600 text-[11px] font-sans">
                      在不影响紧后工作最早开始时间的前提下，该工作可以延误的时间量：
                    </div>
                    <div className="mt-0.5">
                      FF = min(Succ.ES) - EF = {currentDetail.ff} 天
                    </div>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              请在左侧列表中点击任意工序以查看其递归演算推导过程
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
