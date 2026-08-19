import { Task, CPMResult, AOANode, AOAEdge, AOANetwork } from "../types";

export function convertToAOANetwork(tasks: Task[], cpmResult: CPMResult): AOANetwork {
  if (!tasks || tasks.length === 0 || !cpmResult.isValid) {
    return { nodes: [], edges: [] };
  }

  // We assign Event Nodes based on distinct ES and EF milestones + logical groupings
  // Start with Event 1 (Start event, ET=0)
  const taskDetails = cpmResult.taskDetails;
  const nodes: AOANode[] = [];
  const edges: AOAEdge[] = [];

  // Group tasks by their predecessors signature to merge start events
  const startEventMap = new Map<string, number>(); // taskId -> startNodeId
  const endEventMap = new Map<string, number>();   // taskId -> endNodeId

  let nextNodeId = 1;

  // Single Start Node
  const startNode: AOANode = {
    id: nextNodeId++,
    label: "①",
    earliestTime: 0,
    latestTime: 0,
  };
  nodes.push(startNode);

  // Group start tasks (no predecessors)
  const startTasks = tasks.filter((t) => (t.predecessors || []).length === 0);
  startTasks.forEach((t) => {
    startEventMap.set(t.id, 1);
  });

  // For other tasks, map predecessor sets
  // If tasks have the exact same predecessors, they can share the same starting event
  const predSignatureMap = new Map<string, number>();

  tasks.forEach((t) => {
    if ((t.predecessors || []).length > 0) {
      const sig = [...t.predecessors].sort().join(",");
      if (!predSignatureMap.has(sig)) {
        const cTask = taskDetails[t.id];
        const es = cTask?.es || 0;
        const ls = cTask?.ls || 0;
        const node: AOANode = {
          id: nextNodeId++,
          label: `⑯⑰⑱⑲⑳`[nextNodeId] || `${nextNodeId - 1}`,
          earliestTime: es,
          latestTime: ls,
        };
        nodes.push(node);
        predSignatureMap.set(sig, node.id);
      }
      startEventMap.set(t.id, predSignatureMap.get(sig)!);
    }
  });

  // Determine end events for each task
  // If task has successors, does its successor group match another task?
  tasks.forEach((t) => {
    const cTask = taskDetails[t.id];
    const successors = cTask?.successors || [];

    if (successors.length === 0) {
      // Terminal tasks will connect to End Node
    } else {
      // Check if there's a unique successor signature
      const succSigs = successors.map((sId) => [...(taskDetails[sId]?.predecessors || [])].sort().join(","));
      const firstSig = succSigs[0];
      const targetNodeId = predSignatureMap.get(firstSig);
      if (targetNodeId) {
        endEventMap.set(t.id, targetNodeId);
      }
    }
  });

  // Create single End Node for terminal activities
  const endNode: AOANode = {
    id: nextNodeId++,
    label: `⑳`,
    earliestTime: cpmResult.projectDuration,
    latestTime: cpmResult.projectDuration,
  };
  nodes.push(endNode);

  tasks.forEach((t) => {
    if (!endEventMap.has(t.id)) {
      endEventMap.set(t.id, endNode.id);
    }
  });

  // Ensure no duplicate (fromNode, toNode) for parallel tasks -> insert dummy activities
  const edgePairMap = new Map<string, string[]>();

  tasks.forEach((t) => {
    const from = startEventMap.get(t.id) || 1;
    const to = endEventMap.get(t.id) || endNode.id;
    const pairKey = `${from}->${to}`;

    if (!edgePairMap.has(pairKey)) {
      edgePairMap.set(pairKey, []);
    }
    edgePairMap.get(pairKey)!.push(t.id);
  });

  // Build Real Activity Edges
  let edgeCounter = 1;

  tasks.forEach((t) => {
    let from = startEventMap.get(t.id) || 1;
    let to = endEventMap.get(t.id) || endNode.id;
    const pairKey = `${from}->${to}`;
    const siblings = edgePairMap.get(pairKey) || [];

    const cDetail = taskDetails[t.id];
    const isCritical = cDetail?.isCritical || false;

    if (siblings.length > 1 && siblings.indexOf(t.id) > 0) {
      // Duplicate arrow between identical nodes! Insert intermediate node & dummy activity
      const intermediateNode: AOANode = {
        id: nextNodeId++,
        label: `${nextNodeId - 1}`,
        earliestTime: cDetail?.ef || 0,
        latestTime: cDetail?.lf || 0,
      };
      nodes.push(intermediateNode);

      // Real edge from 'from' to 'intermediateNode'
      edges.push({
        id: `aoa-e-${edgeCounter++}`,
        fromNode: from,
        toNode: intermediateNode.id,
        taskId: t.id,
        name: t.name,
        duration: t.duration,
        isDummy: false,
        isCritical,
        tf: cDetail?.tf,
        ff: cDetail?.ff,
        es: cDetail?.es,
        ef: cDetail?.ef,
        ls: cDetail?.ls,
        lf: cDetail?.lf,
      });

      // Dummy edge (0 duration) from 'intermediateNode' to 'to'
      edges.push({
        id: `aoa-dummy-${edgeCounter++}`,
        fromNode: intermediateNode.id,
        toNode: to,
        name: `虚工作(${t.id}区分)`,
        duration: 0,
        isDummy: true,
        isCritical,
        tf: 0,
        ff: 0,
      });
    } else {
      edges.push({
        id: `aoa-e-${edgeCounter++}`,
        fromNode: from,
        toNode: to,
        taskId: t.id,
        name: t.name,
        duration: t.duration,
        isDummy: false,
        isCritical,
        tf: cDetail?.tf,
        ff: cDetail?.ff,
        es: cDetail?.es,
        ef: cDetail?.ef,
        ls: cDetail?.ls,
        lf: cDetail?.lf,
      });
    }
  });

  // Calculate Node Coordinates (Layered layout based on Earliest Time)
  const nodeMap = new Map<number, AOANode>();
  nodes.forEach((n, idx) => {
    n.label = `${idx + 1}`;
    nodeMap.set(n.id, n);
  });

  // Calculate ET and LT for each event node
  nodes.forEach((n) => {
    // Incoming edges
    const inEdges = edges.filter((e) => e.toNode === n.id);
    if (inEdges.length > 0) {
      n.earliestTime = Math.max(...inEdges.map((e) => (e.ef !== undefined ? e.ef : 0)));
    }
    // Outgoing edges
    const outEdges = edges.filter((e) => e.fromNode === n.id);
    if (outEdges.length > 0) {
      n.latestTime = Math.min(...outEdges.map((e) => (e.ls !== undefined ? e.ls : cpmResult.projectDuration)));
    }
  });

  return {
    nodes,
    edges,
  };
}
