import { Task } from "../types";

export interface ValidationReport {
  isValid: boolean;
  hasCycle: boolean;
  cyclePath: string[];
  orphanTasks: string[];
  missingPredecessors: { taskId: string; missingId: string }[];
  startTasks: string[];
  endTasks: string[];
  messages: string[];
}

export function validateDAG(tasks: Task[]): ValidationReport {
  const taskMap = new Map<string, Task>();
  tasks.forEach((t) => taskMap.set(t.id, t));

  const missingPredecessors: { taskId: string; missingId: string }[] = [];
  const orphanTasks: string[] = [];
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  tasks.forEach((t) => {
    adj.set(t.id, []);
    inDegree.set(t.id, 0);
  });

  tasks.forEach((t) => {
    (t.predecessors || []).forEach((predId) => {
      if (!taskMap.has(predId)) {
        missingPredecessors.push({ taskId: t.id, missingId: predId });
      } else {
        adj.get(predId)?.push(t.id);
        inDegree.set(t.id, (inDegree.get(t.id) || 0) + 1);
      }
    });
  });

  // Check cycles using Kahn's algorithm (Topological sort)
  const queue: string[] = [];
  inDegree.forEach((deg, id) => {
    if (deg === 0) queue.push(id);
  });

  const visited: string[] = [];
  const inDegreeCopy = new Map(inDegree);

  while (queue.length > 0) {
    const u = queue.shift()!;
    visited.push(u);

    const neighbors = adj.get(u) || [];
    for (const v of neighbors) {
      const newDeg = (inDegreeCopy.get(v) || 0) - 1;
      inDegreeCopy.set(v, newDeg);
      if (newDeg === 0) {
        queue.push(v);
      }
    }
  }

  const hasCycle = visited.length < tasks.length && tasks.length > 0;
  const cyclePath: string[] = [];

  if (hasCycle) {
    // Collect nodes with remaining in-degree > 0
    inDegreeCopy.forEach((deg, id) => {
      if (deg > 0) cyclePath.push(id);
    });
  }

  // Find start tasks (in-degree 0) and end tasks (out-degree 0)
  const startTasks = tasks.filter((t) => (inDegree.get(t.id) || 0) === 0).map((t) => t.id);
  const endTasks = tasks.filter((t) => (adj.get(t.id) || []).length === 0).map((t) => t.id);

  // Find completely isolated tasks
  tasks.forEach((t) => {
    const isStart = (inDegree.get(t.id) || 0) === 0;
    const isEnd = (adj.get(t.id) || []).length === 0;
    if (isStart && isEnd && tasks.length > 1) {
      orphanTasks.push(t.id);
    }
  });

  const messages: string[] = [];
  if (hasCycle) {
    messages.push(`检测到环路依赖！涉及工序: ${cyclePath.join(", ")}，网络计划无法求解。`);
  }
  if (missingPredecessors.length > 0) {
    messages.push(`存在未定义的紧前工序: ${missingPredecessors.map((m) => `工序${m.taskId}前置[${m.missingId}]不存在`).join("; ")}`);
  }
  if (orphanTasks.length > 0) {
    messages.push(`存在孤立工序 (无前后置关联): ${orphanTasks.join(", ")}`);
  }
  if (startTasks.length > 1) {
    messages.push(`注意：网络图包含 ${startTasks.length} 个起始节点 (${startTasks.join(", ")})，均为初始平行工作。`);
  }
  if (endTasks.length > 1) {
    messages.push(`注意：网络图包含 ${endTasks.length} 个汇聚终止节点 (${endTasks.join(", ")})。`);
  }

  const isValid = !hasCycle && missingPredecessors.length === 0 && tasks.length > 0;

  return {
    isValid,
    hasCycle,
    cyclePath,
    orphanTasks,
    missingPredecessors,
    startTasks,
    endTasks,
    messages,
  };
}
