import React, { useState } from "react";
import { 
  Calculator, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Clock, 
  Filter, 
  BookOpen, 
  HelpCircle,
  Hash,
  Sparkles,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { Task, CPMResult } from "../types";

interface TimeParameterCalculationModuleProps {
  tasks: Task[];
  cpmResult: CPMResult;
  selectedTaskId?: string | null;
  onSelectTask?: (id: string | null) => void;
}

export const TimeParameterCalculationModule: React.FC<TimeParameterCalculationModuleProps> = ({
  tasks,
  cpmResult,
  selectedTaskId,
  onSelectTask,
}) => {
  const [filterMode, setFilterMode] = useState<"all" | "critical" | "non-critical">("all");
  const [showFormulaDetails, setShowFormulaDetails] = useState(true);
  const [activeTaskTab, setActiveTaskTab] = useState<string | null>(selectedTaskId || null);

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const successorMap = new Map<string, string[]>();

  // Build successors map
  tasks.forEach((t) => {
    (t.predecessors || []).forEach((predId) => {
      const existing = successorMap.get(predId) || [];
      existing.push(t.id);
      successorMap.set(predId, existing);
    });
  });

  const filteredTasks = cpmResult.topologicalOrder.filter((taskId) => {
    const detail = cpmResult.taskDetails[taskId];
    if (!detail) return false;
    if (filterMode === "critical") return detail.isCritical;
    if (filterMode === "non-critical") return !detail.isCritical;
    return true;
  });

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col space-y-4 p-4 sm:p-5">
      
      {/* Module Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <Calculator className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-bold text-slate-900">时间参数计算模块</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                CPM 单代号六参数推导
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              前推法 (ES/EF) ➔ 逆推法 (LS/LF) ➔ 时差判定 (TF/FF) 分步代入计算全过程
            </p>
          </div>
        </div>

        {/* Action / Filter controls */}
        <div className="flex items-center space-x-2">
          {/* Formula toggle */}
          <button
            onClick={() => setShowFormulaDetails((prev) => !prev)}
            className="flex items-center space-x-1 px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors font-medium cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-500" />
            <span>{showFormulaDetails ? "收起计算公式" : "展开计算公式"}</span>
            {showFormulaDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {/* Filter button group */}
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
            <button
              onClick={() => setFilterMode("all")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterMode === "all"
                  ? "bg-white text-slate-900 shadow-2xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              全部工序 ({tasks.length})
            </button>
            <button
              onClick={() => setFilterMode("critical")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center space-x-1 ${
                filterMode === "critical"
                  ? "bg-rose-50 text-rose-700 shadow-2xs font-semibold border border-rose-200"
                  : "text-slate-600 hover:text-rose-600"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
              <span>关键工作 ({cpmResult.criticalTaskIds.size})</span>
            </button>
            <button
              onClick={() => setFilterMode("non-critical")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterMode === "non-critical"
                  ? "bg-white text-slate-900 shadow-2xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              非关键工作 ({tasks.length - cpmResult.criticalTaskIds.size})
            </button>
          </div>
        </div>
      </div>

      {/* Part 1: Core Calculation Formulas Base (Collapsible) */}
      {showFormulaDetails && (
        <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200/90 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              单代号网络计划六大时间参数标准计算公式
            </span>
            <span className="text-[11px] text-slate-500 font-mono">
              总工期 Tc = max(EF) = {cpmResult.projectDuration} 天
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {/* Formula 1: ES */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1">
              <div className="font-bold text-emerald-700 flex items-center justify-between">
                <span>1. 最早开始时间 (ES)</span>
                <span className="font-mono text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">前推法</span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded font-mono text-[11px] text-slate-800 font-semibold">
                ES_i = max&#123; EF_p | p ∈ Pred(i) &#125;
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                起点工序无紧前工序时 ES = 0；多紧前工序时取所有紧前工序最早完成时间的最大值。
              </p>
            </div>

            {/* Formula 2: EF */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1">
              <div className="font-bold text-emerald-700 flex items-center justify-between">
                <span>2. 最早完成时间 (EF)</span>
                <span className="font-mono text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">前推法</span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded font-mono text-[11px] text-slate-800 font-semibold">
                EF_i = ES_i + D_i
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                最早开始时间加上本工作的作业持续时间 D_i。
              </p>
            </div>

            {/* Formula 3: LF */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1">
              <div className="font-bold text-indigo-700 flex items-center justify-between">
                <span>3. 最迟完成时间 (LF)</span>
                <span className="font-mono text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-200">逆推法</span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded font-mono text-[11px] text-slate-800 font-semibold">
                LF_i = min&#123; LS_s | s ∈ Succ(i) &#125;
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                终点工序 LF = 计算工期 Tc；多紧后工序时取所有紧后工序最迟开始时间的最小值。
              </p>
            </div>

            {/* Formula 4: LS */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1">
              <div className="font-bold text-indigo-700 flex items-center justify-between">
                <span>4. 最迟开始时间 (LS)</span>
                <span className="font-mono text-[10px] bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded border border-indigo-200">逆推法</span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded font-mono text-[11px] text-slate-800 font-semibold">
                LS_i = LF_i - D_i
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                最迟完成时间减去本工作的作业持续时间 D_i。
              </p>
            </div>

            {/* Formula 5: TF */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1">
              <div className="font-bold text-rose-700 flex items-center justify-between">
                <span>5. 总时差 (TF - Total Float)</span>
                <span className="font-mono text-[10px] bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded border border-rose-200">关键判定</span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded font-mono text-[11px] text-slate-800 font-semibold">
                TF_i = LS_i - ES_i = LF_i - EF_i
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                不影响总工期前提下拥有的最大机动时间。当 TF = 0 时为<strong>关键工序</strong>。
              </p>
            </div>

            {/* Formula 6: FF */}
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs space-y-1">
              <div className="font-bold text-blue-700 flex items-center justify-between">
                <span>6. 自由时差 (FF - Free Float)</span>
                <span className="font-mono text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200">缓冲机动</span>
              </div>
              <div className="bg-slate-50 p-1.5 rounded font-mono text-[11px] text-slate-800 font-semibold">
                FF_i = min&#123; ES_s | s ∈ Succ(i) &#125; - EF_i
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                在不影响任何紧后工序最早开始时间的前提下，本工作可以利用的机动时间。
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Part 2: Step-by-Step Detailed Calculations for Each Node */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-slate-600" />
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              各个节点的六参数详细计算与代入过程
            </h4>
            <span className="text-[10px] text-slate-500 font-mono">
              (拓扑执行顺序: {cpmResult.topologicalOrder.join(" ➔ ")})
            </span>
          </div>
          <span className="text-xs text-slate-500">
            共 {filteredTasks.length} 个节点
          </span>
        </div>

        {/* Detailed Cards List */}
        <div className="space-y-3">
          {filteredTasks.map((taskId, index) => {
            const task = taskMap.get(taskId);
            const detail = cpmResult.taskDetails[taskId];
            if (!task || !detail) return null;

            const isCritical = detail.isCritical;
            const predecessors = task.predecessors || [];
            const successors = successorMap.get(taskId) || [];
            const isSelected = selectedTaskId === taskId || activeTaskTab === taskId;

            // Formulate predecessor strings
            const predEFList = predecessors.map((pId) => {
              const pDetail = cpmResult.taskDetails[pId];
              return { id: pId, ef: pDetail?.ef ?? 0 };
            });

            // Formulate successor strings
            const succLSList = successors.map((sId) => {
              const sDetail = cpmResult.taskDetails[sId];
              return { id: sId, ls: sDetail?.ls ?? cpmResult.projectDuration, es: sDetail?.es ?? 0 };
            });

            return (
              <div
                key={taskId}
                onClick={() => {
                  setActiveTaskTab(taskId);
                  if (onSelectTask) onSelectTask(taskId);
                }}
                className={`rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? "bg-blue-50/40 border-blue-500 shadow-md ring-1 ring-blue-400/30"
                    : isCritical
                    ? "bg-rose-50/20 border-rose-200 hover:border-rose-300 hover:bg-rose-50/30 shadow-2xs"
                    : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-2xs"
                }`}
              >
                {/* Node Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                  <div className="flex items-center space-x-2.5">
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-mono font-bold text-xs flex items-center justify-center">
                      {taskId}
                    </span>
                    <div>
                      <span className="font-bold text-slate-900 text-sm">{task.name}</span>
                      <span className="text-xs text-slate-500 font-mono ml-2">
                        持续时间 D = <strong className="text-slate-800 font-bold">{task.duration} 天</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    {isCritical ? (
                      <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 font-bold">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
                        <span>关键工作 (TF=0)</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                        普通工序 (TF={detail.tf}d)
                      </span>
                    )}

                    {/* Standard 6-parameter mini-box preview */}
                    <div className="hidden sm:inline-flex flex-col border border-slate-300 rounded text-[10px] font-mono bg-white overflow-hidden shadow-2xs">
                      <div className="flex border-b border-slate-200 bg-slate-50 px-1.5 py-0.5 gap-2 text-emerald-700 font-bold">
                        <span>ES:{detail.es}</span>
                        <span className="text-slate-800">D:{task.duration}</span>
                        <span>EF:{detail.ef}</span>
                      </div>
                      <div className="flex px-1.5 py-0.5 gap-2 text-slate-600">
                        <span>LS:{detail.ls}</span>
                        <span className={isCritical ? "text-rose-600 font-bold" : "text-slate-700"}>TF:{detail.tf}</span>
                        <span>LF:{detail.lf}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Calculation Derivation Steps Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 mt-3 pt-1 text-xs">
                  
                  {/* Step 1: Forward Pass (ES & EF) */}
                  <div className="bg-slate-50/80 rounded-lg p-3 border border-slate-200/80 space-y-2">
                    <div className="font-bold text-emerald-800 flex items-center space-x-1.5 border-b border-slate-200 pb-1.5">
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                      <span>① 前推计算 (最早时间 ES / EF)</span>
                    </div>

                    <div className="space-y-1.5 text-[11px] font-mono leading-relaxed">
                      <div>
                        <span className="text-slate-500">紧前工序: </span>
                        {predecessors.length === 0 ? (
                          <span className="text-slate-700 font-semibold">无 (起始节点)</span>
                        ) : (
                          <span className="text-slate-800 font-semibold">
                            {predEFList.map((p) => `${p.id}(EF=${p.ef})`).join(", ")}
                          </span>
                        )}
                      </div>

                      <div className="bg-white p-1.5 rounded border border-slate-200 text-slate-800">
                        {predecessors.length === 0 ? (
                          <>
                            <div>ES_{taskId} = 0</div>
                            <div className="text-slate-500 text-[10px]">(起始节点最早开始时间为0)</div>
                          </>
                        ) : (
                          <>
                            <div>
                              ES_{taskId} = max&#123; {predEFList.map((p) => `EF_${p.id}`).join(", ")} &#125;
                            </div>
                            <div className="text-emerald-700 font-bold">
                              = max&#123; {predEFList.map((p) => p.ef).join(", ")} &#125; = {detail.es}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="bg-white p-1.5 rounded border border-slate-200 text-slate-800">
                        <div>EF_{taskId} = ES_{taskId} + D_{taskId}</div>
                        <div className="text-emerald-700 font-bold">
                          = {detail.es} + {task.duration} = {detail.ef}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Backward Pass (LF & LS) */}
                  <div className="bg-slate-50/80 rounded-lg p-3 border border-slate-200/80 space-y-2">
                    <div className="font-bold text-indigo-800 flex items-center space-x-1.5 border-b border-slate-200 pb-1.5">
                      <ArrowLeft className="w-3.5 h-3.5 text-indigo-600" />
                      <span>② 逆推计算 (最迟时间 LF / LS)</span>
                    </div>

                    <div className="space-y-1.5 text-[11px] font-mono leading-relaxed">
                      <div>
                        <span className="text-slate-500">紧后工序: </span>
                        {successors.length === 0 ? (
                          <span className="text-slate-700 font-semibold">无 (终点节点)</span>
                        ) : (
                          <span className="text-slate-800 font-semibold">
                            {succLSList.map((s) => `${s.id}(LS=${s.ls})`).join(", ")}
                          </span>
                        )}
                      </div>

                      <div className="bg-white p-1.5 rounded border border-slate-200 text-slate-800">
                        {successors.length === 0 ? (
                          <>
                            <div>LF_{taskId} = Tc = {cpmResult.projectDuration}</div>
                            <div className="text-slate-500 text-[10px]">(终点节点最迟完成等于计算工期)</div>
                          </>
                        ) : (
                          <>
                            <div>
                              LF_{taskId} = min&#123; {succLSList.map((s) => `LS_${s.id}`).join(", ")} &#125;
                            </div>
                            <div className="text-indigo-700 font-bold">
                              = min&#123; {succLSList.map((s) => s.ls).join(", ")} &#125; = {detail.lf}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="bg-white p-1.5 rounded border border-slate-200 text-slate-800">
                        <div>LS_{taskId} = LF_{taskId} - D_{taskId}</div>
                        <div className="text-indigo-700 font-bold">
                          = {detail.lf} - {task.duration} = {detail.ls}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 3: Float Calculation & Criticality Decision */}
                  <div className="bg-slate-50/80 rounded-lg p-3 border border-slate-200/80 space-y-2">
                    <div className="font-bold text-rose-800 flex items-center space-x-1.5 border-b border-slate-200 pb-1.5">
                      <Clock className="w-3.5 h-3.5 text-rose-600" />
                      <span>③ 时差与关键性判定 (TF / FF)</span>
                    </div>

                    <div className="space-y-1.5 text-[11px] font-mono leading-relaxed">
                      <div className="bg-white p-1.5 rounded border border-slate-200 text-slate-800">
                        <div>总时差 TF_{taskId} = LS_{taskId} - ES_{taskId}</div>
                        <div className={isCritical ? "text-rose-700 font-bold" : "text-blue-700 font-bold"}>
                          = {detail.ls} - {detail.es} = {detail.tf} 天
                        </div>
                      </div>

                      <div className="bg-white p-1.5 rounded border border-slate-200 text-slate-800">
                        {successors.length === 0 ? (
                          <>
                            <div>自由时差 FF_{taskId} = Tc - EF_{taskId}</div>
                            <div className="text-blue-700 font-bold">
                              = {cpmResult.projectDuration} - {detail.ef} = {detail.ff} 天
                            </div>
                          </>
                        ) : (
                          <>
                            <div>FF_{taskId} = min&#123; {succLSList.map((s) => `ES_${s.id}`).join(", ")} &#125; - EF_{taskId}</div>
                            <div className="text-blue-700 font-bold">
                              = min&#123; {succLSList.map((s) => s.es).join(", ")} &#125; - {detail.ef} = {detail.ff} 天
                            </div>
                          </>
                        )}
                      </div>

                      <div className={`p-1.5 rounded text-[10px] font-sans ${
                        isCritical 
                          ? "bg-rose-50 border border-rose-200 text-rose-800 font-medium" 
                          : "bg-blue-50 border border-blue-200 text-slate-700"
                      }`}>
                        {isCritical ? (
                          <span>⚡ 总时差 TF=0，处于关键线路上，该工序无任何拖延余量。</span>
                        ) : (
                          <span>💡 拥有 {detail.tf} 天总机动时差，自由时差 {detail.ff} 天，可灵活调度安排。</span>
                        )}
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
