import React from "react";
import { Network, Sparkles, BookOpen, Download, RefreshCw, AlertTriangle, Clock, CheckCircle2, TrendingUp } from "lucide-react";
import { PresetProject, CPMResult, PERTResult, ResourceOptimizationResult } from "../types";
import { PRESET_PROJECTS } from "../utils/presets";

interface HeaderProps {
  currentPresetId: string;
  onSelectPreset: (preset: PresetProject) => void;
  onOpenAIModal: () => void;
  onOpenTheoryModal: () => void;
  onOpenExportModal: () => void;
  cpmResult: CPMResult;
  pertResult: PERTResult;
  resourceResult: ResourceOptimizationResult;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPresetId,
  onSelectPreset,
  onOpenAIModal,
  onOpenTheoryModal,
  onOpenExportModal,
  cpmResult,
  pertResult,
  resourceResult,
  onReset,
}) => {
  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand & Title */}
          <div className="flex items-center space-x-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-xs">
              <Network className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 font-serif">
                  网络计划与项目管理实验室
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/60">
                  运筹学 · 拓扑沙盒
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                CPM 关键路线六参数推导 · PERT 正态概率 · 单代号拓扑 · 时间成本优化
              </p>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="hidden lg:flex items-center space-x-4 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
            <div className="flex items-center space-x-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-slate-500">计算总工期:</span>
              <span className="font-semibold text-slate-900 font-mono text-sm">
                {cpmResult.projectDuration}
              </span>
              <span className="text-slate-400">天</span>
            </div>
            <div className="w-px h-4 bg-slate-200" />
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-rose-500" />
              <span className="text-slate-500">关键路径:</span>
              <span className="font-semibold text-rose-600 font-mono">
                {cpmResult.criticalPaths.length} 条
              </span>
            </div>
            <div className="w-px h-4 bg-slate-200" />
            <div className="flex items-center space-x-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-500" />
              <span className="text-slate-500">PERT 期望工期:</span>
              <span className="font-semibold text-indigo-700 font-mono">
                {pertResult.criticalExpectedDuration.toFixed(1)}d (±{pertResult.criticalStdDev.toFixed(1)}d)
              </span>
            </div>
            {resourceResult.overloadedDaysCount > 0 && (
              <>
                <div className="w-px h-4 bg-slate-200" />
                <div className="flex items-center space-x-1 text-amber-700 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span>资源超载: {resourceResult.overloadedDaysCount}天</span>
                </div>
              </>
            )}
          </div>

          {/* Actions & Presets */}
          <div className="flex items-center space-x-2 shrink-0">
            {/* Presets Select */}
            <div className="relative">
              <select
                id="preset-selector"
                value={currentPresetId}
                onChange={(e) => {
                  const p = PRESET_PROJECTS.find((item) => item.id === e.target.value);
                  if (p) onSelectPreset(p);
                }}
                className="bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-medium py-2 px-3 pr-8 rounded-lg border border-slate-300/80 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-colors cursor-pointer"
              >
                <option disabled value="">
                  📁 选择经典工程案例...
                </option>
                {PRESET_PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.category}] {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* AI Assistant Button */}
            <button
              id="ai-assistant-button"
              onClick={onOpenAIModal}
              className="inline-flex items-center space-x-1.5 px-3 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-medium rounded-lg shadow-xs transition-all hover:shadow-sm"
              title="AI 智能建网与瓶颈诊断"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI 诊断与建网</span>
            </button>

            {/* Theory Modal Button */}
            <button
              id="theory-button"
              onClick={onOpenTheoryModal}
              className="inline-flex items-center space-x-1 px-2.5 py-2 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors"
              title="运筹学拓扑理论与公式手册"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden md:inline">运筹手册</span>
            </button>

            {/* Export Report Button */}
            <button
              id="export-report-button"
              onClick={onOpenExportModal}
              className="inline-flex items-center space-x-1 px-2.5 py-2 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors"
              title="全过程报告与多图导出"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">报告导出</span>
            </button>

            {/* Reset */}
            <button
              id="reset-button"
              onClick={onReset}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="重置当前网络"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
