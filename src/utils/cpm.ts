import { Task, CPMResult, CPMTaskDetail } from "../types";
import { validateDAG } from "./dagValidator";

export function calculateCPM(tasks: Task[]): CPMResult {
  if (!tasks || tasks.length === 0) {
    return {
      isValid: false,
      error: "工序列表为空",
      projectDuration: 0,
      criticalPaths: [],
      criticalTaskIds: new Set(),
      taskDetails: {},
      topologicalOrder: [],
    };
  }

  const validation = validateDAG(tasks);
  if (!validation.isValid) {
    return {
      isValid: false,
      error: validation.messages.join("\n"),
      projectDuration: 0,
      criticalPaths: [],
      criticalTaskIds: new Set(),
      taskDetails: {},
      topologicalOrder: [],
    };
  }

  const taskMap = new Map<string, Task>();
  tasks.forEach((t) => taskMap.set(t.id, t));

  const successorsMap = new Map<string, string[]>();
  const predecessorsMap = new Map<string, string[]>();

  tasks.forEach((t) => {
    successorsMap.set(t.id, []);
    predecessorsMap.set(t.id, [...(t.predecessors || [])]);
  });

  tasks.forEach((t) => {
    (t.predecessors || []).forEach((predId) => {
      if (successorsMap.has(predId)) {
        successorsMap.get(predId)!.push(t.id);
      }
    });
  });

  // 1. Topological Sorting (Kahn's algorithm)
  const inDegree = new Map<string, number>();
  tasks.forEach((t) => {
    inDegree.set(t.id, (t.predecessors || []).length);
  });

  const queue: string[] = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  const topologicalOrder: string[] = [];
  const levelMap = new Map<string, number>();

  while (queue.length > 0) {
    const u = queue.shift()!;
    topologicalOrder.push(u);

    const currentLevel = levelMap.get(u) || 0;
    const succs = successorsMap.get(u) || [];

    for (const v of succs) {
      const nextLevel = Math.max(levelMap.get(v) || 0, currentLevel + 1);
      levelMap.set(v, nextLevel);

      const newDeg = (inDegree.get(v) || 0) - 1;
      inDegree.set(v, newDeg);
      if (newDeg === 0) {
        queue.push(v);
      }
    }
  }

  // 2. Forward Pass: Calculate ES and EF
  // ES_i = max(EF_p for p in Pred(i))
  // EF_i = ES_i + Duration_i
  const esMap = new Map<string, number>();
  const efMap = new Map<string, number>();

  for (const taskId of topologicalOrder) {
    const task = taskMap.get(taskId)!;
    const duration = Number(task.duration) || 0;
    const preds = predecessorsMap.get(taskId) || [];

    let es = 0;
    if (preds.length > 0) {
      es = Math.max(...preds.map((p) => efMap.get(p) || 0));
    }

    const ef = es + duration;
    esMap.set(taskId, es);
    efMap.set(taskId, ef);
  }

  // Project Total Duration Tc = max(EF)
  let projectDuration = 0;
  efMap.forEach((ef) => {
    if (ef > projectDuration) projectDuration = ef;
  });

  // 3. Backward Pass: Calculate LF and LS
  // LF_i = min(LS_s for s in Succ(i)), if Succ is empty LF_i = Tc
  // LS_i = LF_i - Duration_i
  const lfMap = new Map<string, number>();
  const lsMap = new Map<string, number>();

  const reverseOrder = [...topologicalOrder].reverse();

  for (const taskId of reverseOrder) {
    const task = taskMap.get(taskId)!;
    const duration = Number(task.duration) || 0;
    const succs = successorsMap.get(taskId) || [];

    let lf = projectDuration;
    if (succs.length > 0) {
      lf = Math.min(...succs.map((s) => lsMap.get(s)!));
    }

    const ls = lf - duration;
    lfMap.set(taskId, lf);
    lsMap.set(taskId, ls);
  }

  // 4. Calculate Total Float (TF) and Free Float (FF)
  // TF_i = LS_i - ES_i = LF_i - EF_i
  // FF_i = min(ES_s for s in Succ(i)) - EF_i, if no succ then projectDuration - EF_i
  const taskDetails: Record<string, CPMTaskDetail> = {};
  const criticalTaskIds = new Set<string>();

  for (const taskId of topologicalOrder) {
    const task = taskMap.get(taskId)!;
    const duration = Number(task.duration) || 0;
    const es = esMap.get(taskId)!;
    const ef = efMap.get(taskId)!;
    const ls = lsMap.get(taskId)!;
    const lf = lfMap.get(taskId)!;
    const rawTF = ls - es;
    const tf = Math.max(0, Math.round(rawTF * 1000) / 1000);

    const succs = successorsMap.get(taskId) || [];
    let rawFF = 0;
    if (succs.length > 0) {
      const minSuccES = Math.min(...succs.map((s) => esMap.get(s)!));
      rawFF = minSuccES - ef;
    } else {
      rawFF = projectDuration - ef;
    }
    const ff = Math.max(0, Math.round(rawFF * 1000) / 1000);

    const isCritical = Math.abs(rawTF) < 0.001 || tf === 0;
    if (isCritical) {
      criticalTaskIds.add(taskId);
    }

    taskDetails[taskId] = {
      id: taskId,
      name: task.name,
      duration,
      es,
      ef,
      ls,
      lf,
      tf,
      ff,
      isCritical,
      predecessors: predecessorsMap.get(taskId) || [],
      successors: successorsMap.get(taskId) || [],
      level: levelMap.get(taskId) || 0,
    };
  }

  // 5. Find all Critical Paths (DFS from start tasks to end tasks along critical tasks)
  const criticalPaths: string[][] = [];
  const startTasks = topologicalOrder.filter(
    (id) =>
      ((predecessorsMap.get(id) || []).length === 0 || (esMap.get(id) ?? 0) === 0) &&
      criticalTaskIds.has(id)
  );

  function findCriticalPathsDFS(currentId: string, currentPath: string[]) {
    const nextPath = [...currentPath, currentId];
    const succs = (successorsMap.get(currentId) || []).filter((s) => criticalTaskIds.has(s));

    // Check if valid critical link: EF(current) === ES(succ) with tolerance
    const validSuccs = succs.filter(
      (s) => Math.abs((efMap.get(currentId) ?? 0) - (esMap.get(s) ?? 0)) < 0.001
    );

    if (validSuccs.length === 0) {
      // Check if this task reaches project duration
      if (Math.abs((efMap.get(currentId) ?? 0) - projectDuration) < 0.001) {
        criticalPaths.push(nextPath);
      }
      return;
    }

    for (const nextId of validSuccs) {
      findCriticalPathsDFS(nextId, nextPath);
    }
  }

  startTasks.forEach((startId) => {
    findCriticalPathsDFS(startId, []);
  });

  // Fallback: If no start-to-end full path found but critical tasks exist, assemble longest critical chain
  if (criticalPaths.length === 0 && criticalTaskIds.size > 0) {
    const sortedCritical = topologicalOrder.filter((id) => criticalTaskIds.has(id));
    if (sortedCritical.length > 0) {
      criticalPaths.push(sortedCritical);
    }
  }

  return {
    isValid: true,
    projectDuration,
    criticalPaths,
    criticalTaskIds,
    taskDetails,
    topologicalOrder,
  };
}
