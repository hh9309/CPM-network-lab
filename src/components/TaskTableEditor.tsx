import React, { useState } from "react";
import { Plus, Trash2, Download, Upload, FileSpreadsheet, Check, AlertCircle, Info, Sparkles } from "lucide-react";
import { Task, CPMResult } from "../types";

interface TaskTableEditorProps {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  cpmResult: CPMResult;
  onOpenAIModal: () => void;
}

export const TaskTableEditor: React.FC<TaskTableEditorProps> = ({
  tasks,
  onTasksChange,
  cpmResult,
  onOpenAIModal,
}) => {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  // Update specific task field
  const handleUpdateTask = (id: string, field: keyof Task, value: any) => {
    const updated = tasks.map((t) => {
      if (t.id === id) {
        return { ...t, [field]: value };
      }
      return t;
    });
    onTasksChange(updated);
  };

  // Add new task
  const handleAddTask = () => {
    // Generate next alphabetical ID
    const existingIds = new Set(tasks.map((t) => t.id));
    let nextId = "A";
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (let i = 0; i < alphabet.length; i++) {
      if (!existingIds.has(alphabet[i])) {
        nextId = alphabet[i];
        break;
      }
    }
    if (existingIds.has(nextId)) {
      nextId = `T${tasks.length + 1}`;
    }

    const newTask: Task = {
      id: nextId,
      name: `新工序 ${nextId}`,
      duration: 4,
      optDuration: 3,
      pessDuration: 6,
      predecessors: tasks.length > 0 ? [tasks[tasks.length - 1].id] : [],
      resourceDemand: 3,
      crashDuration: 2,
      crashCostSlope: 800,
      normalCost: 12000,
    };

    onTasksChange([...tasks, newTask]);
    setSelectedTaskId(newTask.id);
  };

  // Delete task
  const handleDeleteTask = (id: string) => {
    // Also remove from other tasks' predecessors
    const updated = tasks
      .filter((t) => t.id !== id)
      .map((t) => ({
        ...t,
        predecessors: (t.predecessors || []).filter((p) => p !== id),
      }));
    onTasksChange(updated);
    if (selectedTaskId === id) setSelectedTaskId(null);
  };

  // Predecessor toggle
  const handleTogglePredecessor = (taskId: string, predId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;

    const current = target.predecessors || [];
    let updatedPreds: string[];
    if (current.includes(predId)) {
      updatedPreds = current.filter((p) => p !== predId);
    } else {
      updatedPreds = [...current, predId];
    }
    handleUpdateTask(taskId, "predecessors", updatedPreds);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = "工序ID,工序名称,正常工期(天),乐观工期a,悲观工期b,紧前工序(逗号分隔),每日资源需求,极限工期(天),赶工斜率(元/天),正常成本(元)\n";
    const rows = tasks.map((t) => {
      const preds = (t.predecessors || []).join(";");
      return `"${t.id}","${t.name}",${t.duration},${t.optDuration || t.duration},${t.pessDuration || t.duration},"${preds}",${t.resourceDemand || 1},${t.crashDuration || t.duration},${t.crashCostSlope || 1000},${t.normalCost || 10000}`;
    }).join("\n");

    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `网络计划工序表_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Import CSV / Text
  const handleDoImport = () => {
    setImportError(null);
    try {
      const lines = importText.trim().split("\n");
      if (lines.length < 2) {
        throw new Error("导入内容至少需要包含表头和一行数据");
      }

      const importedTasks: Task[] = [];
      // Skip header line
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const parts = line.split(/,|\t/).map((p) => p.replace(/^"|"$/g, "").trim());
        if (parts.length < 3) continue;

        const id = parts[0] || `T${i}`;
        const name = parts[1] || `工序 ${id}`;
        const duration = Math.max(1, Number(parts[2]) || 1);
        const optDuration = parts[3] ? Number(parts[3]) : duration;
        const pessDuration = parts[4] ? Number(parts[4]) : duration;
        const preds = parts[5] ? parts[5].split(/;|；|,|，/).map((p) => p.trim()).filter(Boolean) : [];
        const resourceDemand = parts[6] ? Number(parts[6]) : 3;
        const crashDuration = parts[7] ? Number(parts[7]) : Math.max(1, Math.floor(duration * 0.6));
        const crashCostSlope = parts[8] ? Number(parts[8]) : 1000;
        const normalCost = parts[9] ? Number(parts[9]) : duration * 1000;

        importedTasks.push({
          id,
          name,
          duration,
          optDuration,
          pessDuration,
          predecessors: preds,
          resourceDemand,
          crashDuration,
          crashCostSlope,
          normalCost,
        });
      }

      if (importedTasks.length === 0) {
        throw new Error("未能解析出有效的工序记录，请检查格式");
      }

      onTasksChange(importedTasks);
      setImportModalOpen(false);
      setImportText("");
    } catch (err: any) {
      setImportError(err.message || "导入解析失败");
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
      
      {/* Table Top Actions Bar */}
      <div className="p-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center space-x-2">
          <FileSpreadsheet className="w-5 h-5 text-slate-700" />
          <h2 className="text-sm font-bold text-slate-900">工序参数交互列表</h2>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-mono">
            共 {tasks.length} 项工序
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            id="add-task-button"
            onClick={handleAddTask}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加工序</span>
          </button>

          <button
            id="import-csv-button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-lg border border-slate-300/80 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>导入 CSV</span>
          </button>

          <button
            id="export-csv-button"
            onClick={handleExportCSV}
            className="inline-flex items-center space-x-1 px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium rounded-lg border border-slate-300/80 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 CSV</span>
          </button>
        </div>
      </div>

      {/* Main Table Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100/80 text-slate-600 border-b border-slate-200 font-medium">
              <th className="py-2.5 px-3 w-16 text-center">ID</th>
              <th className="py-2.5 px-3 min-w-[160px]">工序名称</th>
              <th className="py-2.5 px-3 w-20 text-center">工期(D)</th>
              <th className="py-2.5 px-3 w-28 text-center">三点估算 (a/m/b)</th>
              <th className="py-2.5 px-3 min-w-[140px]">紧前工序 (Predecessors)</th>
              <th className="py-2.5 px-3 w-20 text-center">资源需求</th>
              <th className="py-2.5 px-3 w-24 text-center">赶工参数 (极限/斜率)</th>
              <th className="py-2.5 px-3 w-28 text-center bg-amber-50/50 text-amber-900 border-l border-amber-100">
                CPM 参数 (ES/EF/LS/LF)
              </th>
              <th className="py-2.5 px-3 w-20 text-center bg-amber-50/50 text-amber-900">时差 (TF/FF)</th>
              <th className="py-2.5 px-3 w-16 text-center">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60">
            {tasks.map((task) => {
              const cDetail = cpmResult.taskDetails[task.id];
              const isCritical = cDetail?.isCritical;

              return (
                <tr
                  key={task.id}
                  className={`hover:bg-slate-50/80 transition-colors ${
                    isCritical ? "bg-rose-50/20" : ""
                  }`}
                >
                  {/* ID */}
                  <td className="py-2 px-3 text-center">
                    <input
                      type="text"
                      value={task.id}
                      onChange={(e) => handleUpdateTask(task.id, "id", e.target.value)}
                      className="w-10 text-center font-bold font-mono text-slate-800 bg-transparent border-b border-dashed border-slate-300 focus:border-slate-800 focus:outline-none"
                    />
                  </td>

                  {/* Name */}
                  <td className="py-2 px-3">
                    <div className="flex items-center space-x-1.5">
                      {isCritical && (
                        <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" title="关键路线工序" />
                      )}
                      <input
                        type="text"
                        value={task.name}
                        onChange={(e) => handleUpdateTask(task.id, "name", e.target.value)}
                        className="w-full text-slate-900 font-medium bg-transparent border-b border-transparent hover:border-slate-300 focus:border-slate-800 focus:outline-none py-0.5"
                      />
                    </div>
                  </td>

                  {/* Duration */}
                  <td className="py-2 px-3 text-center">
                    <input
                      type="number"
                      min="1"
                      value={task.duration}
                      onChange={(e) => {
                        const val = Math.max(1, Number(e.target.value) || 1);
                        handleUpdateTask(task.id, "duration", val);
                      }}
                      className="w-14 text-center font-mono font-semibold text-slate-900 bg-slate-50 rounded border border-slate-200 py-1 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                    />
                  </td>

                  {/* 3-Point Estimate: a / m / b */}
                  <td className="py-2 px-3 text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <input
                        type="number"
                        min="1"
                        placeholder="a"
                        title="乐观工期 a"
                        value={task.optDuration ?? task.duration}
                        onChange={(e) => handleUpdateTask(task.id, "optDuration", Math.max(1, Number(e.target.value) || 1))}
                        className="w-8 text-center text-[11px] font-mono text-emerald-700 bg-emerald-50/50 rounded border border-emerald-200 py-0.5 focus:outline-none"
                      />
                      <span className="text-slate-300">/</span>
                      <span className="text-[11px] font-mono font-bold text-slate-700">{task.duration}</span>
                      <span className="text-slate-300">/</span>
                      <input
                        type="number"
                        min="1"
                        placeholder="b"
                        title="悲观工期 b"
                        value={task.pessDuration ?? task.duration}
                        onChange={(e) => handleUpdateTask(task.id, "pessDuration", Math.max(1, Number(e.target.value) || 1))}
                        className="w-8 text-center text-[11px] font-mono text-purple-700 bg-purple-50/50 rounded border border-purple-200 py-0.5 focus:outline-none"
                      />
                    </div>
                  </td>

                  {/* Predecessors with Quick Toggles */}
                  <td className="py-2 px-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {tasks
                        .filter((other) => other.id !== task.id)
                        .map((other) => {
                          const isSelected = (task.predecessors || []).includes(other.id);
                          return (
                            <button
                              key={other.id}
                              onClick={() => handleTogglePredecessor(task.id, other.id)}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-all ${
                                isSelected
                                  ? "bg-slate-900 text-white font-bold"
                                  : "bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                              }`}
                              title={`切换紧前工序: ${other.id} (${other.name})`}
                            >
                              {other.id}
                            </button>
                          );
                        })}
                      {(task.predecessors || []).length === 0 && (
                        <span className="text-[10px] text-slate-400 italic">起始节点 (无紧前)</span>
                      )}
                    </div>
                  </td>

                  {/* Resource Demand */}
                  <td className="py-2 px-3 text-center">
                    <input
                      type="number"
                      min="0"
                      value={task.resourceDemand ?? 3}
                      onChange={(e) => handleUpdateTask(task.id, "resourceDemand", Math.max(0, Number(e.target.value) || 0))}
                      className="w-12 text-center font-mono text-slate-700 bg-slate-50 rounded border border-slate-200 py-1 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                    />
                  </td>

                  {/* Crash Parameters: crashDuration & costSlope */}
                  <td className="py-2 px-3 text-center">
                    <div className="flex items-center justify-center space-x-1 text-[11px]">
                      <input
                        type="number"
                        min="1"
                        max={task.duration}
                        title="极限赶工工期"
                        value={task.crashDuration ?? Math.max(1, Math.floor(task.duration * 0.6))}
                        onChange={(e) => handleUpdateTask(task.id, "crashDuration", Math.max(1, Number(e.target.value) || 1))}
                        className="w-9 text-center font-mono text-amber-900 bg-amber-50 rounded border border-amber-200 py-0.5 focus:outline-none"
                      />
                      <span className="text-slate-300">d |</span>
                      <input
                        type="number"
                        min="0"
                        title="单位赶工费率 (元/天)"
                        value={task.crashCostSlope ?? 1000}
                        onChange={(e) => handleUpdateTask(task.id, "crashCostSlope", Math.max(0, Number(e.target.value) || 0))}
                        className="w-14 text-center font-mono text-slate-700 bg-slate-50 rounded border border-slate-200 py-0.5 focus:outline-none"
                      />
                    </div>
                  </td>

                  {/* Calculated CPM: ES/EF/LS/LF */}
                  <td className="py-2 px-3 text-center bg-amber-50/30 border-l border-amber-100 font-mono text-[11px]">
                    {cDetail ? (
                      <div className="space-y-0.5">
                        <div className="text-slate-700">
                          <span className="text-emerald-700 font-semibold" title="最早开始 ES">{cDetail.es}</span>
                          <span className="text-slate-300 mx-1">~</span>
                          <span className="text-emerald-700 font-semibold" title="最早完成 EF">{cDetail.ef}</span>
                        </div>
                        <div className="text-slate-400 text-[10px]">
                          <span title="最迟开始 LS">{cDetail.ls}</span>
                          <span className="text-slate-300 mx-1">~</span>
                          <span title="最迟完成 LF">{cDetail.lf}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>

                  {/* Floats: TF / FF */}
                  <td className="py-2 px-3 text-center bg-amber-50/30 font-mono text-[11px]">
                    {cDetail ? (
                      <div>
                        <span
                          className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                            isCritical
                              ? "bg-rose-100 text-rose-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          TF={cDetail.tf}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          FF={cDetail.ff}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-300">-</span>
                    )}
                  </td>

                  {/* Action */}
                  <td className="py-2 px-3 text-center">
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                      title="删除工序"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Table Footer Info */}
      <div className="p-3 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between text-xs text-slate-500">
        <div className="flex items-center space-x-2">
          <Info className="w-4 h-4 text-slate-400" />
          <span>
            提示：点击紧前工序标签可快速切换前后依赖；修改任意工期或逻辑，右侧甘特图与网络拓扑即刻全自动联动重算。
          </span>
        </div>
        <button
          onClick={onOpenAIModal}
          className="text-amber-700 hover:text-amber-800 font-medium inline-flex items-center space-x-1"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI 自然语言重塑网络</span>
        </button>
      </div>

      {/* Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">批量导入工序数据 (CSV / 文本)</h3>
            <p className="text-xs text-slate-500 mb-3">
              支持逗号或制表符分隔。格式格式：工序ID, 名称, 正常工期, 乐观a, 悲观b, 紧前工序(分号隔开), 资源需求, 极限工期, 赶工斜率
            </p>

            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`工序ID,工序名称,正常工期,乐观a,悲观b,紧前工序,资源需求,极限工期,赶工斜率\nA,地质勘察,4,3,6,,6,3,800\nB,基坑支护,8,6,12,A,10,5,1800\nC,桩基工程,7,5,10,A,8,5,1400\nD,地下室结构,9,7,13,B;C,12,6,2200`}
              rows={8}
              className="w-full p-3 font-mono text-xs text-slate-800 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />

            {importError && (
              <div className="mt-2 p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center space-x-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            <div className="mt-4 flex items-center justify-end space-x-2">
              <button
                onClick={() => setImportModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleDoImport}
                className="px-4 py-1.5 text-xs bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg shadow-xs"
              >
                开始解析并导入
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
