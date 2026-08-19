import { Task, CPMResult, CrashingStep } from "../types";
import { calculateCPM } from "./cpm";

export interface TimeCostOptimizationResult {
  steps: CrashingStep[];
  optimalStepIndex: number;
  initialDuration: number;
  minPossibleDuration: number;
  indirectCostRate: number;
}

export function performTimeCostOptimization(
  initialTasks: Task[],
  indirectCostRate: number = 800
): TimeCostOptimizationResult {
  // Deep clone tasks
  let currentTasks: Task[] = initialTasks.map((t) => ({
    ...t,
    duration: Number(t.duration) || 1,
    crashDuration: t.crashDuration !== undefined ? Number(t.crashDuration) : Math.max(1, Math.floor(t.duration * 0.6)),
    crashCostSlope: t.crashCostSlope !== undefined ? Number(t.crashCostSlope) : (Number(t.resourceDemand) || 2) * 300 + 400,
    normalCost: t.normalCost !== undefined ? Number(t.normalCost) : (Number(t.duration) || 1) * 1000,
  }));

  const initialCPM = calculateCPM(currentTasks);
  const initialDuration = initialCPM.projectDuration;
  let accumulatedDirectCost = currentTasks.reduce((sum, t) => sum + (t.normalCost || 0), 0);
  let accumulatedIndirectCost = initialDuration * indirectCostRate;

  const steps: CrashingStep[] = [];

  // Step 0: Initial Base State
  steps.push({
    stepIndex: 0,
    action: "初始基准状态",
    compressedTaskId: "-",
    compressedTaskName: "无压缩",
    daysReduced: 0,
    currentDuration: initialDuration,
    directCostDelta: 0,
    accumulatedDirectCost,
    accumulatedIndirectCost,
    totalCost: accumulatedDirectCost + accumulatedIndirectCost,
    criticalPaths: initialCPM.criticalPaths,
    taskDurations: Object.fromEntries(currentTasks.map((t) => [t.id, t.duration])),
    explanation: `基准工期为 ${initialDuration} 天，正常直接费 ${accumulatedDirectCost.toLocaleString()} 元，间接费率 ${indirectCostRate} 元/天。`,
  });

  let stepCounter = 1;
  const maxIterations = 20;

  while (stepCounter <= maxIterations) {
    const currentCPM = calculateCPM(currentTasks);
    if (!currentCPM.isValid) break;

    const criticalTasks = Array.from(currentCPM.criticalTaskIds);
    // Find compressible tasks on critical paths (duration > crashDuration)
    const compressibleCriticalTasks = criticalTasks
      .map((id) => currentTasks.find((t) => t.id === id)!)
      .filter((t) => t && t.duration > (t.crashDuration || 1));

    if (compressibleCriticalTasks.length === 0) {
      // Reached physical crash limit on all critical paths
      break;
    }

    // Sort by cost slope ascending (cheapest to compress first)
    compressibleCriticalTasks.sort((a, b) => (a.crashCostSlope || 0) - (b.crashCostSlope || 0));

    const bestTask = compressibleCriticalTasks[0];
    const compressDays = 1; // 1-day step for fine-grained curve
    bestTask.duration -= compressDays;

    const costIncrease = (bestTask.crashCostSlope || 0) * compressDays;
    accumulatedDirectCost += costIncrease;

    const newCPM = calculateCPM(currentTasks);
    const newDuration = newCPM.projectDuration;
    accumulatedIndirectCost = newDuration * indirectCostRate;
    const totalCost = accumulatedDirectCost + accumulatedIndirectCost;

    let explanation = `压缩关键工序 [${bestTask.id}: ${bestTask.name}] 1天 (赶工斜率 ${bestTask.crashCostSlope}元/天)。直接费增加 ${costIncrease}元，间接费节约 ${indirectCostRate}元。`;
    if (newCPM.criticalPaths.length > currentCPM.criticalPaths.length) {
      explanation += ` ⚠️ 检测到网络出现新的并列关键路线，关键路径发生漂移！`;
    }

    steps.push({
      stepIndex: stepCounter,
      action: `赶工工序 ${bestTask.id}`,
      compressedTaskId: bestTask.id,
      compressedTaskName: bestTask.name,
      daysReduced: initialDuration - newDuration,
      currentDuration: newDuration,
      directCostDelta: costIncrease,
      accumulatedDirectCost,
      accumulatedIndirectCost,
      totalCost,
      criticalPaths: newCPM.criticalPaths,
      taskDurations: Object.fromEntries(currentTasks.map((t) => [t.id, t.duration])),
      explanation,
    });

    stepCounter++;
  }

  // Find lowest total cost step
  let minCost = Infinity;
  let optimalStepIndex = 0;
  steps.forEach((st, idx) => {
    if (st.totalCost < minCost) {
      minCost = st.totalCost;
      optimalStepIndex = idx;
    }
  });

  const minPossibleDuration = steps[steps.length - 1]?.currentDuration || initialDuration;

  return {
    steps,
    optimalStepIndex,
    initialDuration,
    minPossibleDuration,
    indirectCostRate,
  };
}

// Resource Profile Calculation & Leveling (削峰填谷)
export interface DailyResourceItem {
  day: number;
  earlyDemand: number;
  lateDemand: number;
  leveledDemand?: number;
  activeEarlyTasks: string[];
  activeLateTasks: string[];
  activeLeveledTasks?: string[];
  isOverloaded?: boolean;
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

export function calculateResourceProfiles(
  tasks: Task[],
  cpmResult: CPMResult,
  limitThreshold: number = 10
): ResourceOptimizationResult {
  const totalDays = cpmResult.projectDuration;
  if (totalDays <= 0 || !cpmResult.isValid) {
    return {
      dailyProfile: [],
      maxDailyEarly: 0,
      maxDailyLate: 0,
      maxDailyLeveled: 0,
      varianceEarly: 0,
      varianceLate: 0,
      varianceLeveled: 0,
      limitThreshold,
      overloadedDaysCount: 0,
    };
  }

  const dailyProfile: DailyResourceItem[] = [];

  // Simple leveling shift heuristic: shift non-critical tasks with large TF to flatten peaks
  const taskDetails = cpmResult.taskDetails;
  const shiftedStartMap = new Map<string, number>();

  tasks.forEach((t) => {
    const cDetail = taskDetails[t.id];
    if (cDetail) {
      if (cDetail.isCritical) {
        shiftedStartMap.set(t.id, cDetail.es);
      } else {
        // Shift halfway between ES and LS to balance front/back load
        const shifted = Math.round(cDetail.es + cDetail.tf * 0.5);
        shiftedStartMap.set(t.id, Math.min(shifted, cDetail.ls));
      }
    }
  });

  for (let day = 1; day <= totalDays; day++) {
    let earlyDemand = 0;
    let lateDemand = 0;
    let leveledDemand = 0;
    const activeEarlyTasks: string[] = [];
    const activeLateTasks: string[] = [];
    const activeLeveledTasks: string[] = [];

    tasks.forEach((t) => {
      const cDetail = taskDetails[t.id];
      const demand = Number(t.resourceDemand) || 0;
      if (cDetail) {
        // Early schedule: [es, ef)
        if (day > cDetail.es && day <= cDetail.ef) {
          earlyDemand += demand;
          activeEarlyTasks.push(t.id);
        }
        // Late schedule: [ls, lf)
        if (day > cDetail.ls && day <= cDetail.lf) {
          lateDemand += demand;
          activeLateTasks.push(t.id);
        }
        // Leveled schedule
        const sStart = shiftedStartMap.get(t.id) || cDetail.es;
        const sEnd = sStart + t.duration;
        if (day > sStart && day <= sEnd) {
          leveledDemand += demand;
          activeLeveledTasks.push(t.id);
        }
      }
    });

    const isOverloaded = earlyDemand > limitThreshold;

    dailyProfile.push({
      day,
      earlyDemand,
      lateDemand,
      leveledDemand,
      activeEarlyTasks,
      activeLateTasks,
      activeLeveledTasks,
      isOverloaded,
    });
  }

  const earlyDemands = dailyProfile.map((d) => d.earlyDemand);
  const lateDemands = dailyProfile.map((d) => d.lateDemand);
  const leveledDemands = dailyProfile.map((d) => d.leveledDemand || 0);

  const meanEarly = earlyDemands.reduce((a, b) => a + b, 0) / totalDays;
  const meanLate = lateDemands.reduce((a, b) => a + b, 0) / totalDays;
  const meanLeveled = leveledDemands.reduce((a, b) => a + b, 0) / totalDays;

  const varianceEarly = earlyDemands.reduce((sum, v) => sum + Math.pow(v - meanEarly, 2), 0) / totalDays;
  const varianceLate = lateDemands.reduce((sum, v) => sum + Math.pow(v - meanLate, 2), 0) / totalDays;
  const varianceLeveled = leveledDemands.reduce((sum, v) => sum + Math.pow(v - meanLeveled, 2), 0) / totalDays;

  const maxDailyEarly = Math.max(...earlyDemands, 0);
  const maxDailyLate = Math.max(...lateDemands, 0);
  const maxDailyLeveled = Math.max(...leveledDemands, 0);

  const overloadedDaysCount = dailyProfile.filter((d) => d.isOverloaded).length;

  return {
    dailyProfile,
    maxDailyEarly,
    maxDailyLate,
    maxDailyLeveled,
    varianceEarly,
    varianceLate,
    varianceLeveled,
    limitThreshold,
    overloadedDaysCount,
  };
}
