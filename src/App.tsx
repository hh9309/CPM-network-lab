import React, { useState, useMemo } from "react";
import { 
  Network, 
  Sparkles, 
  BookOpen, 
  Download, 
  RotateCcw, 
  Sliders, 
  Activity, 
  Terminal, 
  Table2, 
  GitCommit, 
  Calculator, 
  BarChart3, 
  Layers, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  TrendingUp, 
  FileText,
  Workflow,
  Cpu,
  ChevronRight,
  ExternalLink
} from "lucide-react";
import { Task, PresetProject, CPMResult, PERTResult, ResourceOptimizationResult } from "./types";
import { PRESET_PROJECTS } from "./utils/presets";
import { calculateCPM } from "./utils/cpm";
import { calculatePERT } from "./utils/pert";
import { calculateResourceProfiles } from "./utils/optimization";

// Child Components
import { NetworkGraphSandbox } from "./components/NetworkGraphSandbox";
import { TaskTableEditor } from "./components/TaskTableEditor";
import { GanttChartSandbox } from "./components/GanttChartSandbox";
import { TimeScaledNetworkView } from "./components/TimeScaledNetworkView";
import { CPMDetailedDerivation } from "./components/CPMDetailedDerivation";
import { PERTAnalysisView } from "./components/PERTAnalysisView";
import { OptimizationSandbox } from "./components/OptimizationSandbox";
import { PythonCodeEngine } from "./components/PythonCodeEngine";
import { AIDiagnosisPanel } from "./components/AIDiagnosisPanel";
import { ExportReportModal } from "./components/ExportReportModal";
import { OperationsResearchTheoryModal } from "./components/OperationsResearchTheoryModal";
import { TimeParameterCalculationModule } from "./components/TimeParameterCalculationModule";

export type NavTabKey = 
  | "cockpit" 
  | "topology" 
  | "editor_gantt" 
  | "timescaled" 
  | "cpm_derivation" 
  | "pert_probability" 
  | "optimization" 
  | "python_engine"
  | "handbook";

export const App: React.FC = () => {
  const [currentPreset, setCurrentPreset] = useState<PresetProject>(PRESET_PROJECTS[0]);
  const [tasks, setTasks] = useState<Task[]>(PRESET_PROJECTS[0].tasks);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTabKey>("cockpit");

  // Modals
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [isTheoryModalOpen, setIsTheoryModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Computations
  const cpmResult: CPMResult = useMemo(() => calculateCPM(tasks), [tasks]);
  const pertResult: PERTResult = useMemo(() => calculatePERT(tasks, cpmResult), [tasks, cpmResult]);
  const resourceResult: ResourceOptimizationResult = useMemo(
    () => calculateResourceProfiles(tasks, cpmResult, currentPreset.maxDailyResource || 12),
    [tasks, cpmResult, currentPreset.maxDailyResource]
  );

  const handleSelectPreset = (preset: PresetProject) => {
    setCurrentPreset(preset);
    setTasks(preset.tasks);
    setSelectedTaskId(null);
  };

  const handleReset = () => {
    setTasks(currentPreset.tasks);
    setSelectedTaskId(null);
  };

  const handleApplyAITasks = (newTasks: Task[]) => {
    setTasks(newTasks);
    setSelectedTaskId(null);
    setIsAIModalOpen(false);
  };

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FA] text-slate-800 font-sans overflow-hidden select-none">
      
      {/* High-Density Top Navigation Bar */}
      <header className="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-5 shrink-0 z-30 shadow-2xs">
        
        {/* Left: Brand Identity & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shadow-xs">
            N
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-semibold tracking-tight text-slate-900">
              网络计划与项目管理实验室
            </h1>
            <span className="text-slate-400 font-normal text-xs">
              v2.4.0 (AON/PERT)
            </span>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-2">
          
          {/* Preset Selector */}
          <select
            id="preset-quick-select"
            value={currentPreset.id}
            onChange={(e) => {
              const found = PRESET_PROJECTS.find((p) => p.id === e.target.value);
              if (found) handleSelectPreset(found);
            }}
            className="bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium py-1.5 px-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600 transition-colors cursor-pointer max-w-[150px] sm:max-w-[210px] truncate"
          >
            {PRESET_PROJECTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* AI Generator / Advisor Button */}
          <button
            id="open-ai-modal-btn"
            onClick={() => setIsAIModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg shadow-2xs transition-colors"
            title="打开 AI 诊断助手与项目运筹优化"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">AI诊断助手</span>
          </button>

          {/* Operations Research Manual Button */}
          <button
            id="open-theory-modal-btn"
            onClick={() => setIsTheoryModalOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors"
            title="运筹学拓扑理论与计算公式手册"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden md:inline">运筹手册</span>
          </button>

          {/* Export Report Button */}
          <button
            id="open-export-modal-btn"
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors"
            title="导出全过程计算实验报告 (PDF/Markdown/JSON)"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden md:inline">导出报告</span>
          </button>

          {/* Reset Workspace */}
          <button
            id="reset-workspace-btn"
            onClick={handleReset}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            title="重置当前网络"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Layout with Sidebar + Viewport */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left High-Density Sidebar Navigation */}
        <aside className="w-60 border-r border-slate-200 bg-white flex flex-col shrink-0 select-none">
          <nav className="p-3 space-y-1 overflow-y-auto flex-1">
            
            <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-2 px-2">
              核心功能模块
            </div>

            <button
              id="nav-tab-cockpit"
              onClick={() => setActiveTab("cockpit")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "cockpit"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Workflow className="w-4 h-4 text-blue-600" />
                <span>运筹模型沙盒 (Workbench)</span>
              </div>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-mono">
                Cockpit
              </span>
            </button>

            <button
              id="nav-tab-topology"
              onClick={() => setActiveTab("topology")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "topology"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Network className="w-4 h-4 text-slate-500" />
                <span>单代号拓扑图</span>
              </div>
              <span className="text-[10px] text-slate-400">AON</span>
            </button>

            <button
              id="nav-tab-editor_gantt"
              onClick={() => setActiveTab("editor_gantt")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "editor_gantt"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Table2 className="w-4 h-4 text-slate-500" />
                <span>工序表 & 动态甘特图</span>
              </div>
              <span className="text-[10px] text-slate-400">{tasks.length} 项</span>
            </button>

            <button
              id="nav-tab-cpm_derivation"
              onClick={() => setActiveTab("cpm_derivation")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "cpm_derivation"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Calculator className="w-4 h-4 text-slate-500" />
                <span>CPM 关键路径六参数</span>
              </div>
              <span className="text-[10px] font-mono text-rose-600 font-bold">
                Tc={cpmResult.projectDuration}d
              </span>
            </button>

            <button
              id="nav-tab-timescaled"
              onClick={() => setActiveTab("timescaled")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "timescaled"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <GitCommit className="w-4 h-4 text-slate-500" />
                <span>时标网络计划 (波形线)</span>
              </div>
              <span className="text-[10px] text-slate-400">FF波形</span>
            </button>

            <button
              id="nav-tab-pert_probability"
              onClick={() => setActiveTab("pert_probability")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "pert_probability"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-slate-500" />
                <span>PERT 正态工期预测</span>
              </div>
              <span className="text-[10px] text-indigo-600 font-mono">
                Te={pertResult.criticalExpectedDuration.toFixed(1)}
              </span>
            </button>

            <button
              id="nav-tab-optimization"
              onClick={() => setActiveTab("optimization")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "optimization"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-slate-500" />
                <span>工期压缩与资源均衡</span>
              </div>
              <span className="text-[10px] text-amber-600">Crashing</span>
            </button>

            <button
              id="nav-tab-python_engine"
              onClick={() => setActiveTab("python_engine")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "python_engine"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Terminal className="w-4 h-4 text-slate-500" />
                <span>Python 代码与 NetworkX</span>
              </div>
              <span className="text-[10px] font-mono text-emerald-600">.py</span>
            </button>

            <button
              id="nav-tab-handbook"
              onClick={() => setActiveTab("handbook")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md font-medium text-xs transition-colors ${
                activeTab === "handbook"
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-slate-500" />
                <span>运筹手册 (单代号理论)</span>
              </div>
              <span className="text-[10px] text-blue-600 font-mono">AON</span>
            </button>

            {/* Presets Subsection */}
            <div className="pt-4 text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-2 px-2">
              经典工程案例库
            </div>

            {PRESET_PROJECTS.map((preset) => {
              const isSelected = preset.id === currentPreset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  className={`w-full text-left px-3 py-1.5 rounded-md text-xs transition-colors flex items-center justify-between ${
                    isSelected
                      ? "bg-slate-100 font-semibold text-slate-900 border-l-2 border-blue-600"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className="truncate">{preset.name}</span>
                  <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                    {preset.category}
                  </span>
                </button>
              );
            })}

          </nav>

          {/* Sidebar Footer: Project Summary & Completion Progress */}
          <div className="p-3 border-t border-slate-200 bg-slate-50 text-xs">
            <div className="flex items-center justify-between text-slate-500 mb-1">
              <span className="font-medium text-slate-700">拓扑状态</span>
              <span className="font-mono text-emerald-700 font-semibold">DAG 有效</span>
            </div>
            <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-full transition-all"
                style={{ width: `${Math.min(100, (cpmResult.criticalTaskIds.size / Math.max(1, tasks.length)) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between mt-1 text-[10px] text-slate-400">
              <span>关键工序占比: {cpmResult.criticalTaskIds.size}/{tasks.length}</span>
              <span>Tc={cpmResult.projectDuration}d</span>
            </div>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#F8F9FA]">
          
          {activeTab === "cockpit" ? (
            /* High-Density Multi-Pane Cockpit View */
            <div className="flex-1 flex flex-col p-3 gap-3 overflow-hidden">
              
              {/* Top Row: Topological Sandbox + Realtime CPM Calculation Table */}
              <div className="h-[56%] flex gap-3 min-h-0">
                
                {/* Upper Left: Topological Graph Rendering Canvas */}
                <div className="flex-1 bg-white border border-slate-200 rounded-xl shadow-2xs relative flex flex-col overflow-hidden">
                  <div className="p-2.5 px-3 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold uppercase text-slate-600 tracking-wider">
                        单代号拓扑图 (AON)
                      </span>
                      <span className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded font-mono">
                        {tasks.length} 节点
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setActiveTab("topology")}
                        className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded text-[11px] font-medium flex items-center space-x-1 cursor-pointer"
                      >
                        <span>全屏展开</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 relative overflow-hidden bg-[#FBFBFB]">
                    <NetworkGraphSandbox
                      tasks={tasks}
                      cpmResult={cpmResult}
                      selectedTaskId={selectedTaskId}
                      onSelectTask={setSelectedTaskId}
                    />
                  </div>
                </div>

                {/* Upper Right: CPM 6-Parameter Time Parameters Live Table */}
                <div className="w-[420px] bg-white border border-slate-200 rounded-xl shadow-2xs flex flex-col shrink-0 overflow-hidden">
                  <div className="p-2.5 px-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold uppercase text-slate-600 tracking-wider">
                        CPM 六参数演算全览表
                      </span>
                      <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-medium">
                        实时联动
                      </span>
                    </div>
                    <button
                      onClick={() => setActiveTab("cpm_derivation")}
                      className="text-[11px] text-blue-600 hover:text-blue-800 font-medium"
                    >
                      前/后推导 ➔
                    </button>
                  </div>
                  
                  <div className="flex-1 overflow-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600 font-semibold z-10">
                        <tr>
                          <th className="p-2 pl-3">工序名称</th>
                          <th className="p-2 text-center">工期</th>
                          <th className="p-2 text-center">ES/EF</th>
                          <th className="p-2 text-center">LS/LF</th>
                          <th className="p-2 text-center">TF</th>
                          <th className="p-2 text-center">FF</th>
                          <th className="p-2 pr-3 text-right">状态</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono">
                        {tasks.map((t) => {
                          const d = cpmResult.taskDetails[t.id];
                          const isCrit = d?.isCritical;
                          const isSelected = t.id === selectedTaskId;
                          return (
                            <tr
                              key={t.id}
                              onClick={() => setSelectedTaskId(t.id === selectedTaskId ? null : t.id)}
                              className={`cursor-pointer transition-all duration-300 relative ${
                                isSelected
                                  ? isCrit
                                    ? "bg-rose-100/90 ring-2 ring-rose-500 shadow-sm"
                                    : "bg-blue-50/90 ring-2 ring-blue-500 shadow-sm"
                                  : isCrit
                                  ? "animate-critical-row hover:bg-rose-100/90"
                                  : "hover:bg-slate-50"
                              }`}
                            >
                              <td className="p-2 pl-3 font-sans font-medium text-slate-800 truncate max-w-[120px]" title={t.name}>
                                <div className="flex items-center">
                                  {isCrit && (
                                    <span className="relative flex h-2 w-2 mr-1.5 shrink-0" title="核心瓶颈关键工序">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
                                    </span>
                                  )}
                                  <strong className={`font-mono mr-1 ${isCrit ? "text-rose-900 font-bold" : "text-slate-900"}`}>{t.id}.</strong>
                                  <span className={isCrit ? "font-semibold text-rose-950" : ""}>{t.name}</span>
                                </div>
                              </td>
                              <td className="p-2 text-center text-slate-700 font-semibold">{t.duration}d</td>
                              <td className="p-2 text-center text-slate-600">
                                {d ? `${d.es}/${d.ef}` : "-"}
                              </td>
                              <td className="p-2 text-center text-slate-600">
                                {d ? `${d.ls}/${d.lf}` : "-"}
                              </td>
                              <td className={`p-2 text-center font-bold ${isCrit ? "text-rose-700 bg-rose-100/60 rounded px-1" : "text-blue-600"}`}>
                                {d ? (
                                  isCrit ? (
                                    <span className="inline-flex items-center font-black">0</span>
                                  ) : (
                                    d.tf
                                  )
                                ) : "-"}
                              </td>
                              <td className="p-2 text-center text-slate-500">
                                {d ? d.ff : "-"}
                              </td>
                              <td className="p-2 pr-3 text-right font-sans">
                                {isCrit ? (
                                  <span className="inline-flex items-center justify-center space-x-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-600 text-white font-bold tracking-tight shadow-xs animate-critical-badge">
                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                                    <span>关键核心</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400">
                                    非关键
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="p-2 px-3 border-t border-slate-200 bg-slate-50 flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-mono text-[11px]">
                      关键工序总时差 TF = 0
                    </span>
                    <button
                      onClick={() => setActiveTab("optimization")}
                      className="text-[11px] text-blue-600 hover:text-blue-800 font-bold"
                    >
                      工期成本优化方案 ➔
                    </button>
                  </div>
                </div>

              </div>

              {/* Bottom Row: Dynamic Gantt Chart + High-Density AI PERT Diagnostic Panel */}
              <div className="h-[44%] flex gap-3 min-h-0">
                
                {/* Lower Left: Dynamic Gantt Chart with Free Float & Critical Path Bars */}
                <div className="flex-1 bg-white border border-slate-200 rounded-xl shadow-2xs p-3 overflow-hidden flex flex-col">
                  <div className="flex justify-between items-center mb-2 pb-1 border-b border-slate-100">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold uppercase text-slate-600 tracking-wider">
                        动态甘特图 (Gantt Chart) 与时差缓冲
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Tc={cpmResult.projectDuration}d
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[10px]">
                      <span className="flex items-center gap-1">
                        <div className="w-2.5 h-2.5 bg-blue-600 rounded-xs"></div> 普通工序
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="w-2.5 h-2.5 bg-rose-600 rounded-xs"></div> 关键路径
                      </span>
                      <span className="flex items-center gap-1">
                        <div className="w-2.5 h-2.5 bg-blue-200 rounded-xs border border-blue-400 border-dashed"></div> 时差缓冲 (TF)
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex-1 overflow-auto">
                    <GanttChartSandbox
                      tasks={tasks}
                      cpmResult={cpmResult}
                      resourceResult={resourceResult}
                    />
                  </div>
                </div>

                {/* Lower Right: AI Diagnosis & PERT Probability Risk Module */}
                <div className="w-[420px] bg-[#1E293B] text-white border border-slate-800 rounded-xl shadow-xl p-3.5 flex flex-col justify-between overflow-hidden shrink-0">
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-3.5 h-3.5 bg-blue-400 rounded-full animate-pulse"></div>
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          AI 运筹诊断与 PERT 预测
                        </span>
                      </div>
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                        高精度概率模型
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      
                      {/* PERT Prediction Card */}
                      <div className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700/80">
                        <div className="text-[10px] text-slate-400 uppercase flex justify-between">
                          <span>工期期望值 (PERT)</span>
                          <span className="text-slate-300 font-mono">σp = ±{pertResult.criticalStdDev.toFixed(2)}d</span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1">
                          <div className="text-xl font-bold font-mono text-white">
                            {pertResult.criticalExpectedDuration.toFixed(1)}
                            <span className="text-xs text-slate-400 font-normal ml-1">天</span>
                          </div>
                          <div className="text-[11px] text-emerald-400 font-mono font-medium">
                            方差 σ² = {pertResult.criticalVariance.toFixed(2)}
                          </div>
                        </div>
                        
                        {/* Probability Bar */}
                        <div className="mt-2 text-[10px] text-slate-300 flex justify-between">
                          <span>95% 工程置信工期:</span>
                          <strong className="text-amber-300 font-mono">
                            {(pertResult.criticalExpectedDuration + 1.645 * pertResult.criticalStdDev).toFixed(1)} 天
                          </strong>
                        </div>
                      </div>

                      {/* AI Risk Insights */}
                      <div className="space-y-1.5 text-slate-300 text-[11px] leading-relaxed">
                        <div className="flex gap-2 items-start">
                          <span className="text-amber-400 font-bold shrink-0">⚠</span>
                          <div>
                            <span className="text-amber-300 font-bold">关键路径管控：</span>
                            共 <strong className="text-white">{cpmResult.criticalPaths.length}</strong> 条关键路线。时差为 0 的工序延误将导致整体项目 1:1 延期。
                          </div>
                        </div>
                        <div className="flex gap-2 items-start">
                          <span className="text-emerald-400 font-bold shrink-0">✓</span>
                          <div>
                            <span className="text-emerald-300 font-bold">拓扑结构合法：</span>
                            DAG 无环路依赖，资源日负荷峰值 {resourceResult.maxDailyEarly} 单位。
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* PDF Report Trigger Button */}
                  <button
                    onClick={() => setIsExportModalOpen(true)}
                    className="w-full mt-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-lg text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-xs"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>生成全过程运筹实验报告 (PDF / JSON)</span>
                  </button>
                </div>

              </div>

            </div>
          ) : activeTab === "topology" ? (
            /* Dedicated Drill-Down View for Single-Node Topology & Time Parameter Calculations */
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
              {/* Topological Canvas Box */}
              <div className="h-[520px] lg:h-[580px] bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col min-h-[460px]">
                <NetworkGraphSandbox
                  tasks={tasks}
                  cpmResult={cpmResult}
                  selectedTaskId={selectedTaskId}
                  onSelectTask={setSelectedTaskId}
                />
              </div>

              {/* Time Parameter Calculation Module directly underneath the canvas */}
              <TimeParameterCalculationModule
                tasks={tasks}
                cpmResult={cpmResult}
                selectedTaskId={selectedTaskId}
                onSelectTask={setSelectedTaskId}
              />
            </div>
          ) : (
            /* Dedicated Drill-Down Views for Other Modules */
            <div className="flex-1 overflow-y-auto p-4">

              {activeTab === "editor_gantt" && (
                <div className="space-y-4">
                  <TaskTableEditor
                    tasks={tasks}
                    onTasksChange={setTasks}
                    cpmResult={cpmResult}
                    onOpenAIModal={() => setIsAIModalOpen(true)}
                  />
                  <GanttChartSandbox
                    tasks={tasks}
                    cpmResult={cpmResult}
                    resourceResult={resourceResult}
                  />
                </div>
              )}

              {activeTab === "cpm_derivation" && (
                <CPMDetailedDerivation
                  tasks={tasks}
                  cpmResult={cpmResult}
                />
              )}

              {activeTab === "timescaled" && (
                <TimeScaledNetworkView
                  tasks={tasks}
                  cpmResult={cpmResult}
                />
              )}

              {activeTab === "pert_probability" && (
                <PERTAnalysisView
                  tasks={tasks}
                  cpmResult={cpmResult}
                  pertResult={pertResult}
                />
              )}

              {activeTab === "optimization" && (
                <OptimizationSandbox
                  tasks={tasks}
                  cpmResult={cpmResult}
                  resourceResult={resourceResult}
                  indirectCostRate={currentPreset.indirectCostRate}
                />
              )}

              {activeTab === "python_engine" && (
                <PythonCodeEngine
                  tasks={tasks}
                  cpmResult={cpmResult}
                  pertResult={pertResult}
                />
              )}

              {activeTab === "handbook" && (
                <OperationsResearchTheoryModal
                  isInlineView={true}
                />
              )}

            </div>
          )}

        </main>
      </div>

      {/* AI Diagnosis and Task Generation Modal */}
      {isAIModalOpen && (
        <AIDiagnosisPanel
          tasks={tasks}
          cpmResult={cpmResult}
          pertResult={pertResult}
          onApplyGeneratedTasks={handleApplyAITasks}
          onClose={() => setIsAIModalOpen(false)}
        />
      )}

      {/* Operations Research Theory & Handbook Modal */}
      {isTheoryModalOpen && (
        <OperationsResearchTheoryModal
          onClose={() => setIsTheoryModalOpen(false)}
        />
      )}

      {/* Export Report & Printable Document Modal */}
      {isExportModalOpen && (
        <ExportReportModal
          tasks={tasks}
          cpmResult={cpmResult}
          pertResult={pertResult}
          resourceResult={resourceResult}
          presetName={currentPreset.name}
          onClose={() => setIsExportModalOpen(false)}
        />
      )}

    </div>
  );
};

export default App;
