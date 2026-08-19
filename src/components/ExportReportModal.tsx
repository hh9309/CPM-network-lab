import React from "react";
import { Download, Printer, FileText, X, Check, FileJson, FileSpreadsheet, Activity, DollarSign, Users, AlertCircle, CheckCircle2 } from "lucide-react";
import { Task, CPMResult, PERTResult, ResourceOptimizationResult } from "../types";

interface ExportReportModalProps {
  tasks: Task[];
  cpmResult: CPMResult;
  pertResult: PERTResult;
  resourceResult: ResourceOptimizationResult;
  presetName: string;
  onClose: () => void;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  tasks,
  cpmResult,
  pertResult,
  resourceResult,
  presetName,
  onClose,
}) => {
  const dateStr = new Date().toLocaleDateString("zh-CN");

  // Generate 5-part full Markdown report
  const generateMarkdown = () => {
    let md = `# 网络计划与项目管理运筹学实验全景报告\n\n`;
    md += `**工程项目名称:** ${presetName}\n`;
    md += `**导出日期:** ${dateStr}\n`;
    md += `**编制标准:** 运筹学关键路径法 (CPM) & 计划评审技术 (PERT)\n\n`;

    // Part 1
    md += `## 一、 项目工程概况与核心运筹指标总览\n\n`;
    md += `- **项目计算总工期 (Tc):** ${cpmResult.projectDuration} 天\n`;
    md += `- **工序总数:** ${tasks.length} 项\n`;
    md += `- **关键路径数量:** ${cpmResult.criticalPaths.length} 条 (关键工序 ${cpmResult.criticalTaskIds.size} 项)\n`;
    md += `- **PERT 期望总工期 (Te):** ${pertResult.criticalExpectedDuration.toFixed(2)} 天\n`;
    md += `- **PERT 关键路线工期方差 (σp²):** ${pertResult.criticalVariance.toFixed(2)} (标准差 σp = ±${pertResult.criticalStdDev.toFixed(2)} 天)\n`;
    md += `- **资源日上限约束:** ${resourceResult.limitThreshold} 单位/天 (当前峰值负荷 ${resourceResult.peakResourceUsage}，超载天数 ${resourceResult.overloadedDaysCount} 天)\n\n`;

    // Part 2
    md += `## 二、 关键路线与工序拓扑依赖分析\n\n`;
    md += `### 1. 识别到的关键路线集合\n`;
    cpmResult.criticalPaths.forEach((path, idx) => {
      md += `- **路线 #${idx + 1}:** \`${path.join(" ➔ ")}\` (线路总工期: ${cpmResult.projectDuration} 天)\n`;
    });
    md += `\n### 2. 工序紧前逻辑关系全景表\n\n`;
    md += `| ID | 工序名称 | 正常工期(天) | 紧前工序 (Pred) | 关键工序标记 |\n`;
    md += `| :--- | :--- | :---: | :--- | :---: |\n`;
    tasks.forEach((t) => {
      const isCrit = cpmResult.taskDetails[t.id]?.isCritical ? "★ 关键工序" : "普通工序";
      md += `| ${t.id} | ${t.name} | ${t.duration} | ${(t.predecessors || []).join(", ") || "无(起点)"} | ${isCrit} |\n`;
    });
    md += `\n`;

    // Part 3
    md += `## 三、 CPM 关键路径法六大时间参数推演全览表\n\n`;
    md += `| 工序ID | 工序名称 | 工期D | ES (最早开工) | EF (最早完工) | LS (最迟开工) | LF (最迟完工) | TF (总时差) | FF (自由时差) | 运筹状态 |\n`;
    md += `| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n`;
    tasks.forEach((t) => {
      const d = cpmResult.taskDetails[t.id];
      const isCrit = d?.isCritical ? "★ 关键" : "非关键";
      md += `| ${t.id} | ${t.name} | ${t.duration} | ${d?.es} | ${d?.ef} | ${d?.ls} | ${d?.lf} | ${d?.tf} | ${d?.ff} | ${isCrit} |\n`;
    });
    md += `\n`;

    // Part 4
    md += `## 四、 PERT 三点估计与正态分布工期风险概率分析\n\n`;
    md += `- **中心极限定理推导:** 关键路线上各工序相互独立，总工期 $T$ 近似服从正态分布 $N(${pertResult.criticalExpectedDuration.toFixed(2)}, ${pertResult.criticalVariance.toFixed(2)})$；\n`;
    md += `- **基准工期达成概率:** $P(T \\le ${cpmResult.projectDuration}d) = 50.00\\%$；\n`;
    md += `- **90% 保证完工工期 (Z=1.28):** ${(pertResult.criticalExpectedDuration + 1.28 * pertResult.criticalStdDev).toFixed(2)} 天；\n`;
    md += `- **95% 保证完工工期 (Z=1.645):** ${(pertResult.criticalExpectedDuration + 1.645 * pertResult.criticalStdDev).toFixed(2)} 天；\n`;
    md += `- **99% 保证完工工期 (Z=2.33):** ${(pertResult.criticalExpectedDuration + 2.33 * pertResult.criticalStdDev).toFixed(2)} 天。\n\n`;

    // Part 5
    md += `## 五、 综合工期优化、资源均衡与工程管控决策建议\n\n`;
    md += `1. **关键工序刚性管控:** 关键路线上总时差 $TF=0$ 的工序（如 ${Array.from(cpmResult.criticalTaskIds).join(", ")}）无任何工期缓冲余量，必须配备专职调度员并每日跟踪偏差；\n`;
    md += `2. **时差利用与资源削峰填谷:** 对于拥有较大总时差 $TF$ 的非关键工序，建议在 $[ES, LF-D]$ 时域内推迟开工，避开第 ${resourceResult.overloadedDaysCount > 0 ? "高峰用工阶段" : "用工重叠期"}，平抑资源波动；\n`;
    md += `3. **赶工压缩优先级原则:** 若需提前交付，应优先选择关键路线上费用变化斜率最小（$\\Delta C / \\Delta T$ 最小）的工序进行资源倾斜与班次加密。\n`;

    return md;
  };

  const handleDownloadMD = () => {
    const md = generateMarkdown();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `项目管理运筹报告_${presetName}_${dateStr}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadJSON = () => {
    const payload = {
      reportTitle: "网络计划与项目管理运筹学实验全景报告",
      projectName: presetName,
      exportDate: dateStr,
      part1_Overview: {
        totalDuration: cpmResult.projectDuration,
        taskCount: tasks.length,
        criticalPathCount: cpmResult.criticalPaths.length,
        criticalTaskCount: cpmResult.criticalTaskIds.size,
        pertExpectedDuration: pertResult.criticalExpectedDuration,
        pertStdDev: pertResult.criticalStdDev,
        pertVariance: pertResult.criticalVariance,
        peakResource: resourceResult.peakResourceUsage,
        resourceLimit: resourceResult.limitThreshold,
      },
      part2_CriticalPaths: cpmResult.criticalPaths,
      part3_CPMParameters: tasks.map(t => ({
        id: t.id,
        name: t.name,
        duration: t.duration,
        es: cpmResult.taskDetails[t.id]?.es,
        ef: cpmResult.taskDetails[t.id]?.ef,
        ls: cpmResult.taskDetails[t.id]?.ls,
        lf: cpmResult.taskDetails[t.id]?.lf,
        tf: cpmResult.taskDetails[t.id]?.tf,
        ff: cpmResult.taskDetails[t.id]?.ff,
        isCritical: cpmResult.taskDetails[t.id]?.isCritical
      })),
      part4_PERTRisk: {
        z90_Duration: (pertResult.criticalExpectedDuration + 1.28 * pertResult.criticalStdDev).toFixed(2),
        z95_Duration: (pertResult.criticalExpectedDuration + 1.645 * pertResult.criticalStdDev).toFixed(2),
        z99_Duration: (pertResult.criticalExpectedDuration + 2.33 * pertResult.criticalStdDev).toFixed(2),
      },
      part5_DecisionAdvice: [
        "关键工序零时差刚性管控",
        "非关键工序时差削峰填谷",
        "最小费用斜率工序优先赶工"
      ]
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `network_planning_report_${presetName}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 print:p-0 print:bg-white">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-none print:max-h-none print:w-full">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white print:hidden shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-500/50 flex items-center justify-center text-amber-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">全过程运筹学实验报告生成与导出</h3>
              <p className="text-[11px] text-slate-400">
                涵盖五大核心部分：指标总览、关键路线、六参数矩阵、PERT概率、决策建议
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 print:hidden shrink-0">
          <span className="text-xs text-slate-500 flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            <span>报告包含完整的 5 个专业运筹学篇章，已格式化排版就绪：</span>
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center space-x-1 shadow-2xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>打印 / 另存为 PDF</span>
            </button>
            <button
              onClick={handleDownloadMD}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-lg border border-slate-300 flex items-center space-x-1 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>导出 Markdown</span>
            </button>
            <button
              onClick={handleDownloadJSON}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-lg border border-slate-300 flex items-center space-x-1 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>导出 JSON 数据</span>
            </button>
          </div>
        </div>

        {/* Printable Report Document Body (Contains 5 comprehensive parts) */}
        <div className="flex-1 overflow-y-auto p-8 space-y-7 text-slate-800 bg-white">
          
          {/* Document Cover Title */}
          <div className="border-b-2 border-slate-900 pb-4">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono mb-1">
              <span>GB/T 13400 网络计划技术国家规范</span>
              <span>CONFIDENTIAL / 实验报告</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 font-serif">
              网络计划与项目管理运筹学实验全景报告
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-600 mt-2.5">
              <span><strong>工程项目:</strong> {presetName}</span>
              <span><strong>导出日期:</strong> {dateStr}</span>
              <span><strong>计算核心:</strong> CPM / PERT / Resource Leveling Engine</span>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PART 1: 核心运筹参数与指标总览 */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-l-4 border-blue-600 pl-2.5 flex items-center justify-between">
              <span>第一部分：工程项目概况与核心运筹指标总览</span>
              <span className="text-[11px] text-slate-400 font-normal">Part 1. Executive Summary</span>
            </h2>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-slate-500 text-[11px]">计算总工期 (Tc)</div>
                <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                  {cpmResult.projectDuration} <span className="text-xs font-normal">天</span>
                </div>
              </div>
              <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-200">
                <div className="text-rose-700 text-[11px]">关键路径数量</div>
                <div className="text-xl font-bold font-mono text-rose-600 mt-0.5">
                  {cpmResult.criticalPaths.length} <span className="text-xs font-normal">条</span>
                </div>
              </div>
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-200">
                <div className="text-indigo-700 text-[11px]">PERT 期望工期 (Te)</div>
                <div className="text-xl font-bold font-mono text-indigo-700 mt-0.5">
                  {pertResult.criticalExpectedDuration.toFixed(1)} <span className="text-xs font-normal">天</span>
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-slate-500 text-[11px]">工期标准差 (σp)</div>
                <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                  ±{pertResult.criticalStdDev.toFixed(2)} <span className="text-xs font-normal">天</span>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50/70 rounded-lg text-xs text-slate-600 leading-relaxed border border-slate-200/80">
              本项目共有 <strong>{tasks.length} 项</strong> 单项工序，其中关键工序 <strong>{cpmResult.criticalTaskIds.size} 项</strong>，
              非关键工序 <strong>{tasks.length - cpmResult.criticalTaskIds.size} 项</strong>。
              日资源最高负荷为 <strong>{resourceResult.peakResourceUsage}</strong>（设定的日限量阈值为 <strong>{resourceResult.limitThreshold}</strong>，当前超载天数 <strong>{resourceResult.overloadedDaysCount} 天</strong>）。
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PART 2: 关键路线与工序拓扑依赖 */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-l-4 border-rose-600 pl-2.5 flex items-center justify-between">
              <span>第二部分：关键路线集合与工序拓扑依赖架构</span>
              <span className="text-[11px] text-slate-400 font-normal">Part 2. Critical Path & Topology</span>
            </h2>

            {/* Critical Paths Box */}
            <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-200 text-xs font-mono text-rose-950 space-y-1.5">
              <div className="font-sans font-bold text-rose-900 mb-1 flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>关键路线明细 (总工期 = {cpmResult.projectDuration} 天)</span>
              </div>
              {cpmResult.criticalPaths.map((p, idx) => (
                <div key={idx} className="bg-white/80 p-2 rounded border border-rose-200 flex items-center justify-between">
                  <span>路线 #{idx + 1}: <strong>{p.join(" ➔ ")}</strong></span>
                  <span className="text-rose-600 font-bold">{cpmResult.projectDuration}d</span>
                </div>
              ))}
            </div>

            {/* Predecessors Mapping Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 font-semibold">
                  <tr>
                    <th className="py-2 px-3">工序ID</th>
                    <th className="py-2 px-3">工序名称</th>
                    <th className="py-2 px-2 text-center">正常工期</th>
                    <th className="py-2 px-3">紧前依赖关系 (Predecessors)</th>
                    <th className="py-2 px-3 text-center">关键路径归属</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {tasks.map((t) => {
                    const isCrit = cpmResult.taskDetails[t.id]?.isCritical;
                    return (
                      <tr key={t.id} className={isCrit ? "bg-rose-50/20" : ""}>
                        <td className="py-1.5 px-3 font-bold text-slate-900">{t.id}</td>
                        <td className="py-1.5 px-3 font-sans">{t.name}</td>
                        <td className="py-1.5 px-2 text-center text-blue-600 font-bold">{t.duration}天</td>
                        <td className="py-1.5 px-3 text-slate-600">
                          {(t.predecessors || []).join(", ") || "始发节点 (无紧前)"}
                        </td>
                        <td className="py-1.5 px-3 text-center font-sans">
                          {isCrit ? (
                            <span className="inline-flex items-center text-rose-600 font-bold text-[11px]">
                              ★ 关键工序 (TF=0)
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">非关键 (TF={cpmResult.taskDetails[t.id]?.tf})</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PART 3: 工序六参数计算明细清单 */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-l-4 border-emerald-600 pl-2.5 flex items-center justify-between">
              <span>第三部分：CPM 关键路径法六大时间参数计算全览</span>
              <span className="text-[11px] text-slate-400 font-normal">Part 3. CPM 6-Parameters Matrix</span>
            </h2>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100/90 text-slate-800 font-semibold">
                  <tr>
                    <th className="py-2 px-2.5">ID</th>
                    <th className="py-2 px-2.5">工序名称</th>
                    <th className="py-2 px-2 text-center">工期(D)</th>
                    <th className="py-2 px-2 text-center bg-blue-50/50">ES</th>
                    <th className="py-2 px-2 text-center bg-blue-50/50">EF</th>
                    <th className="py-2 px-2 text-center bg-indigo-50/50">LS</th>
                    <th className="py-2 px-2 text-center bg-indigo-50/50">LF</th>
                    <th className="py-2 px-2 text-center bg-amber-50/50">总时差TF</th>
                    <th className="py-2 px-2 text-center bg-emerald-50/50">自由时差FF</th>
                    <th className="py-2 px-2.5 text-center">运筹判定</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 font-mono">
                  {tasks.map((t) => {
                    const d = cpmResult.taskDetails[t.id];
                    const isCrit = d?.isCritical;
                    return (
                      <tr key={t.id} className={isCrit ? "bg-rose-50/30 font-semibold" : ""}>
                        <td className="py-1.5 px-2.5 font-bold text-slate-900">{t.id}</td>
                        <td className="py-1.5 px-2.5 font-sans">{t.name}</td>
                        <td className="py-1.5 px-2 text-center">{t.duration}</td>
                        <td className="py-1.5 px-2 text-center text-blue-700">{d?.es}</td>
                        <td className="py-1.5 px-2 text-center text-blue-700">{d?.ef}</td>
                        <td className="py-1.5 px-2 text-center text-indigo-700">{d?.ls}</td>
                        <td className="py-1.5 px-2 text-center text-indigo-700">{d?.lf}</td>
                        <td className="py-1.5 px-2 text-center text-amber-700 font-bold">{d?.tf}</td>
                        <td className="py-1.5 px-2 text-center text-emerald-700">{d?.ff}</td>
                        <td className="py-1.5 px-2.5 text-center font-sans text-[11px]">
                          {isCrit ? (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                              ★ 关键
                            </span>
                          ) : (
                            <span className="text-slate-400">非关键</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PART 4: PERT 概率分析 */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-l-4 border-indigo-600 pl-2.5 flex items-center justify-between">
              <span>第四部分：PERT 三点估计与工期正态概率分布分析</span>
              <span className="text-[11px] text-slate-400 font-normal">Part 4. PERT Probability & CLT Risk</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-200">
                <div className="text-indigo-900 font-bold text-xs">90% 保证完工工期 (Z=1.28)</div>
                <div className="text-lg font-bold font-mono text-indigo-700 mt-1">
                  {(pertResult.criticalExpectedDuration + 1.28 * pertResult.criticalStdDev).toFixed(2)} 天
                </div>
                <div className="text-[10px] text-indigo-600 mt-0.5">常规风险容忍工期</div>
              </div>

              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-200">
                <div className="text-indigo-900 font-bold text-xs">95% 保证完工工期 (Z=1.645)</div>
                <div className="text-lg font-bold font-mono text-indigo-700 mt-1">
                  {(pertResult.criticalExpectedDuration + 1.645 * pertResult.criticalStdDev).toFixed(2)} 天
                </div>
                <div className="text-[10px] text-indigo-600 mt-0.5">标准合同承诺考核工期</div>
              </div>

              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-200">
                <div className="text-indigo-900 font-bold text-xs">99% 保证完工工期 (Z=2.33)</div>
                <div className="text-lg font-bold font-mono text-indigo-700 mt-1">
                  {(pertResult.criticalExpectedDuration + 2.33 * pertResult.criticalStdDev).toFixed(2)} 天
                </div>
                <div className="text-[10px] text-indigo-600 mt-0.5">极高可靠性安全工期</div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 leading-relaxed font-mono">
              <div>• 关键路径期望总工期 Te = {pertResult.criticalExpectedDuration.toFixed(2)} 天</div>
              <div>• 关键路径累计方差 σp² = {pertResult.criticalVariance.toFixed(2)} ，综合标准差 σp = ±{pertResult.criticalStdDev.toFixed(2)} 天</div>
              <div>• 基准工期完成概率 P(T ≤ {cpmResult.projectDuration}d) = 50.00%</div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* PART 5: 决策建议与工程优化管控 */}
          {/* ========================================================================= */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 border-l-4 border-amber-600 pl-2.5 flex items-center justify-between">
              <span>第五部分：工期优化、资源均衡与工程管控综合建议</span>
              <span className="text-[11px] text-slate-400 font-normal">Part 5. Managerial & Optimization Advice</span>
            </h2>

            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">1. 关键工序零时差刚性把控</div>
                  <p className="text-slate-600 mt-0.5">
                    关键工序（{Array.from(cpmResult.criticalTaskIds).join(", ")}）的总时差严格为 0，任何工期的延误均会 1:1 造成全项目工期滞后。项目部应对关键工序设置专项工期看板与责任人。
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">2. 时差利用与资源削峰填谷 (Resource Leveling)</div>
                  <p className="text-slate-600 mt-0.5">
                    当前资源超载天数为 {resourceResult.overloadedDaysCount} 天。非关键工序拥有充裕的总时差 $TF$，可在 $[ES, LF - D]$ 区间内灵活调整开工时间，有效避开资源施工重叠峰值。
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">3. 工期赶工优化策略 (Time-Cost Trade-off)</div>
                  <p className="text-slate-600 mt-0.5">
                    若需提前竣工，应按费用变化斜率 $\Delta C / \Delta T$ 最小原则，优先压缩关键线路上追加成本最低的工序；若存在多条并列关键路线，必须同步压缩对应工序组合。
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Signatures for PDF */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-3 gap-4 text-xs text-slate-500 font-mono">
            <div>报告编制人: _________________</div>
            <div>运筹审核人: _________________</div>
            <div>批准生效日: {dateStr}</div>
          </div>

        </div>

      </div>
    </div>
  );
};
