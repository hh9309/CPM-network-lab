import { Task, CPMResult } from "../types";

export function generatePythonScript(tasks: Task[], cpmResult: CPMResult): string {
  const taskRows = tasks.map((t) => {
    return `    {"id": "${t.id}", "name": "${t.name}", "duration": ${t.duration}, "opt": ${t.optDuration || t.duration}, "pess": ${t.pessDuration || t.duration}, "preds": ${JSON.stringify(t.predecessors || [])}, "resource": ${t.resourceDemand || 1}, "crash_d": ${t.crashDuration || t.duration}, "crash_slope": ${t.crashCostSlope || 1000}}`;
  }).join(",\n");

  return `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
网络计划与运筹优化求解脚本 (Network Planning & Operations Research Solver)
基于 NetworkX, Pandas, NumPy, SciPy 的 CPM / PERT 及时间成本优化引擎
生成时间: 自动生成
"""

import math
import numpy as np
import pandas as pd
import networkx as nx
from scipy.stats import norm
import matplotlib.pyplot as plt

# -------------------------------------------------------------
# 1. 工序原始数据集定义 (Task Dataset)
# -------------------------------------------------------------
data = [
${taskRows}
]

df_tasks = pd.DataFrame(data)
print("=== [1] 工序清单表 ===")
print(df_tasks[["id", "name", "duration", "preds", "resource"]])

# -------------------------------------------------------------
# 2. 构建有向无环图 (DAG) 与 拓扑排序 (Topological Sorting)
# -------------------------------------------------------------
G = nx.DiGraph()

for _, row in df_tasks.iterrows():
    G.add_node(row["id"], name=row["name"], duration=row["duration"], resource=row["resource"])

for _, row in df_tasks.iterrows():
    for pred in row["preds"]:
        G.add_edge(pred, row["id"])

# 环路检测 (Cycle Detection)
if not nx.is_directed_acyclic_graph(G):
    cycles = list(nx.simple_cycles(G))
    raise ValueError(f"❌ 网络图存在死循环回路！涉及工序: {cycles}")
else:
    topo_order = list(nx.topological_sort(G))
    print(f"\\n✅ DAG 校验通过！拓扑执行次序: {' -> '.join(topo_order)}")

# -------------------------------------------------------------
# 3. CPM 关键路线法六大时间参数推导 (CPM 6 Parameters)
# -------------------------------------------------------------
es = {}
ef = {}

# 前推法 (Forward Pass): 计算最早开始 ES 与 最早完成 EF
for node in topo_order:
    preds = list(G.predecessors(node))
    if not preds:
        es[node] = 0
    else:
        es[node] = max(ef[p] for p in preds)
    ef[node] = es[node] + G.nodes[node]["duration"]

project_duration = max(ef.values())
print(f"\\n🎯 项目总工期 Tc = {project_duration} 天")

# 后推法 (Backward Pass): 计算最迟完成 LF 与 最迟开始 LS
lf = {}
ls = {}
for node in reversed(topo_order):
    succs = list(G.successors(node))
    if not succs:
        lf[node] = project_duration
    else:
        lf[node] = min(ls[s] for s in succs)
    ls[node] = lf[node] - G.nodes[node]["duration"]

# 计算总时差 (TF) 与 自由时差 (FF)
tf = {}
ff = {}
critical_tasks = []

for node in topo_order:
    tf[node] = ls[node] - es[node]
    succs = list(G.successors(node))
    if succs:
        ff[node] = min(es[s] for s in succs) - ef[node]
    else:
        ff[node] = project_duration - ef[node]
    
    if tf[node] == 0:
        critical_tasks.append(node)

# 汇总 CPM 结果表
df_cpm = pd.DataFrame({
    "工序ID": topo_order,
    "名称": [G.nodes[n]["name"] for n in topo_order],
    "持续时间(D)": [G.nodes[n]["duration"] for n in topo_order],
    "最早开始(ES)": [es[n] for n in topo_order],
    "最早完成(EF)": [ef[n] for n in topo_order],
    "最迟开始(LS)": [ls[n] for n in topo_order],
    "最迟完成(LF)": [lf[n] for n in topo_order],
    "总时差(TF)": [tf[n] for n in topo_order],
    "自由时差(FF)": [ff[n] for n in topo_order],
    "关键工序": ["★ 是" if tf[n] == 0 else "否" for n in topo_order],
})

print("\\n=== [2] CPM 六大参数全计算表 ===")
print(df_cpm.to_string(index=False))

# -------------------------------------------------------------
# 4. PERT 三点估计与工期概率分析 (PERT Probabilistic Analysis)
# -------------------------------------------------------------
print("\\n=== [3] PERT 概率评估 ===")
critical_te_sum = 0
critical_var_sum = 0

for _, row in df_tasks.iterrows():
    if row["id"] in critical_tasks:
        a = row["opt"]
        m = row["duration"]
        b = row["pess"]
        te = (a + 4 * m + b) / 6.0
        var = ((b - a) / 6.0) ** 2
        critical_te_sum += te
        critical_var_sum += var

critical_std_dev = math.sqrt(critical_var_sum)
print(f"关键路线期望总工期 Te = {critical_te_sum:.2f} 天")
print(f"关键路线方差 Var = {critical_var_sum:.4f}，标准差 σ = {critical_std_dev:.2f} 天")

# 计算不同目标工期 Td 的完成概率
for delta in [-2, 0, 2, 4]:
    target_d = project_duration + delta
    z = (target_d - critical_te_sum) / (critical_std_dev if critical_std_dev > 0 else 1e-5)
    prob = norm.cdf(z)
    print(f"-> 目标工期 {target_d} 天 (Z={z:+.2f}) 的按期完成概率 P(T <= {target_d}) = {prob*100:.2f}%")

print("\\n✅ 求解完毕！如需可视化，可在本地环境运行 plt.show() 渲染甘特图与网络拓扑。")
`;
}
