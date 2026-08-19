export interface Task {
  id: string;                  // e.g. "A", "B", "10", "T1"
  name: string;                // e.g. "基础土方开挖"
  duration: number;            // 正常工期 (Normal duration)
  optDuration?: number;        // 乐观时间 a (Optimistic)
  mostLikelyDuration?: number; // 最可能时间 m (Most likely, defaults to duration)
  pessDuration?: number;       // 悲观时间 b (Pessimistic)
  predecessors: string[];      // 紧前工序 ID 列表
  resourceDemand: number;      // 每日资源消耗 (e.g. 人工/设备 1~20)
  crashDuration?: number;      // 赶工极限工期 (Crash duration, crashDuration <= duration)
  crashCostSlope?: number;     // 赶工费用斜率 (Cost slope: Yuan/day)
  normalCost?: number;         // 正常直接费
  color?: string;
}

export interface CPMTaskDetail {
  id: string;
  name: string;
  duration: number;
  es: number; // 最早开始时间 Early Start
  ef: number; // 最早完成时间 Early Finish
  ls: number; // 最迟开始时间 Late Start
  lf: number; // 最迟完成时间 Late Finish
  tf: number; // 总时差 Total Float (LS - ES = LF - EF)
  ff: number; // 自由时差 Free Float (min(succ.ES) - EF)
  isCritical: boolean; // 是否在关键路线上
  predecessors: string[];
  successors: string[];
  level: number; // 拓扑分层 (用于布局)
}

export interface CPMResult {
  isValid: boolean;
  error?: string;
  projectDuration: number;
  criticalPaths: string[][]; // 所有关键路径列表, 如 [["A", "C", "F"], ["A", "D", "F"]]
  criticalTaskIds: Set<string>;
  taskDetails: Record<string, CPMTaskDetail>;
  topologicalOrder: string[];
}

export interface PERTTaskDetail {
  id: string;
  name: string;
  a: number; // 乐观
  m: number; // 最可能
  b: number; // 悲观
  te: number; // 期望工期 = (a + 4m + b) / 6
  variance: number; // 方差 = ((b - a) / 6)^2
  stdDev: number; // 标准差 = (b - a) / 6
  isCritical: boolean;
}

export interface PERTResult {
  taskDetails: Record<string, PERTTaskDetail>;
  criticalExpectedDuration: number;
  criticalVariance: number;
  criticalStdDev: number;
}

// 双代号网络图 (AOA) 数据结构
export interface AOANode {
  id: number;          // 节点编号 (1, 2, 3...)
  label: string;       // 显示标签, 如 "①", "②"
  x?: number;
  y?: number;
  earliestTime?: number; // 节点最早时间 ET
  latestTime?: number;   // 节点最迟时间 LT
}

export interface AOAEdge {
  id: string;
  fromNode: number;
  toNode: number;
  taskId?: string;
  name: string;
  duration: number;
  isDummy: boolean;    // 是否为虚工作
  isCritical: boolean;
  tf?: number;
  ff?: number;
  es?: number;
  ef?: number;
  ls?: number;
  lf?: number;
}

export interface AOANetwork {
  nodes: AOANode[];
  edges: AOAEdge[];
}

// 优化演播步进记录
export interface CrashingStep {
  stepIndex: number;
  action: string;
  compressedTaskId: string;
  compressedTaskName: string;
  daysReduced: number;
  currentDuration: number;
  directCostDelta: number;
  accumulatedDirectCost: number;
  accumulatedIndirectCost: number;
  totalCost: number;
  criticalPaths: string[][];
  taskDurations: Record<string, number>;
  explanation: string;
}

export interface PresetProject {
  id: string;
  name: string;
  category: string;
  description: string;
  indirectCostRate: number; // 间接费率 (元/天)
  maxDailyResource: number; // 每日资源可用上限
  tasks: Task[];
}

export interface DailyResourceItem {
  day: number;
  earlyDemand: number;
  lateDemand: number;
  leveledDemand?: number;
  activeEarlyTasks: string[];
  activeLateTasks: string[];
  activeLeveledTasks?: string[];
  isOverloaded: boolean;
}

export interface ResourceOptimizationResult {
  dailyProfile: DailyResourceItem[];
  maxDailyEarly: number;
  maxDailyLate: number;
  maxDailyLeveled: number;
  varianceEarly: number;
  varianceLate: number;
  varianceLeveled: number;
  limitThreshold: number;
  overloadedDaysCount: number;
}
