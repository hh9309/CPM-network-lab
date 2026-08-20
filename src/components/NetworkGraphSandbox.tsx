import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { 
  forceSimulation, 
  forceLink, 
  forceManyBody, 
  forceCollide, 
  forceX, 
  forceY, 
  SimulationNodeDatum, 
  SimulationLinkDatum 
} from "d3-force";
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Focus, 
  Info,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Sparkles,
  Layers,
  X
} from "lucide-react";
import { Task, CPMResult } from "../types";

interface SimNode extends SimulationNodeDatum {
  id: string;
  level: number;
  targetX: number;
  targetY: number;
}

interface SimLink extends SimulationLinkDatum<SimNode> {
  source: string | SimNode;
  target: string | SimNode;
}

interface NetworkGraphSandboxProps {
  tasks: Task[];
  cpmResult: CPMResult;
  selectedTaskId: string | null;
  onSelectTask: (id: string | null) => void;
}

export const NetworkGraphSandbox: React.FC<NetworkGraphSandboxProps> = ({
  tasks,
  cpmResult,
  selectedTaskId,
  onSelectTask,
}) => {
  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 50, y: 50 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [showLegend, setShowLegend] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoLayoutRunning, setIsAutoLayoutRunning] = useState(false);

  // Custom node positions
  const [aonPositions, setAonPositions] = useState<Record<string, { x: number; y: number }>>({});
  const aonPositionsRef = useRef<Record<string, { x: number; y: number }>>({});
  const animFrameRef = useRef<number | null>(null);

  // Dragging state
  const [draggingAonId, setDraggingAonId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // Hover state for 6-parameter tooltip bubble
  const [hoveredTask, setHoveredTask] = useState<{
    task: Task;
    x: number;
    y: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Set of critical directed edges derived directly from criticalPaths
  const criticalEdgesSet = useMemo(() => {
    const set = new Set<string>();
    (cpmResult.criticalPaths || []).forEach((path) => {
      for (let i = 0; i < path.length - 1; i++) {
        set.add(`${path[i]}->${path[i + 1]}`);
      }
    });
    return set;
  }, [cpmResult.criticalPaths]);

  // Listen for Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullscreen]);

  // Clean up animation frame on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Auto-center & fit the graph into the exact center of the canvas
  const fitToCenter = useCallback((customAon?: Record<string, { x: number; y: number }>) => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const posMap = customAon || aonPositionsRef.current;
    const keys = Object.keys(posMap);
    if (keys.length === 0) return;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    keys.forEach((k) => {
      const p = posMap[k];
      if (p) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x + 180); // 180px node width
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y + 90);  // 90px node height
      }
    });

    const graphWidth = Math.max(120, maxX - minX);
    const graphHeight = Math.max(100, maxY - minY);
    const paddingX = 65; // Horizontal safety margin
    const paddingY = 45; // Vertical safety margin

    const scaleX = (width - paddingX * 2) / graphWidth;
    const scaleY = (height - paddingY * 2) / graphHeight;
    const newZoom = Math.min(1.0, Math.max(0.18, Math.min(scaleX, scaleY)));

    // Calculate center of the bounding box
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    setZoom(newZoom);
    // Align center of the bounding box to center of the canvas
    setPan({
      x: width / 2 - centerX * newZoom,
      y: height / 2 - centerY * newZoom,
    });
  }, []);

  // Force-Directed Graph Auto-Layout algorithm
  const applyForceDirectedLayout = useCallback((animated: boolean = true) => {
    if (tasks.length === 0) return;

    // Group tasks by topological level
    const taskDetails = cpmResult.taskDetails;
    const levelGroups: Record<number, string[]> = {};
    tasks.forEach((t) => {
      const cDetail = taskDetails[t.id];
      const lvl = cDetail ? cDetail.level : 0;
      if (!levelGroups[lvl]) levelGroups[lvl] = [];
      levelGroups[lvl].push(t.id);
    });

    const levelKeys = Object.keys(levelGroups).map(Number).sort((a, b) => a - b);
    const colSpacing = 280; // horizontal spacing between topological stages
    const rowSpacing = 140; // vertical spacing

    const simNodes: SimNode[] = [];
    const currentPos = aonPositionsRef.current;

    levelKeys.forEach((lvl, colIndex) => {
      const group = levelGroups[lvl];
      const groupHeight = group.length * rowSpacing;
      const startY = Math.max(60, 260 - groupHeight / 2);

      group.forEach((taskId, rowIndex) => {
        const targetX = 60 + colIndex * colSpacing;
        const targetY = startY + rowIndex * rowSpacing;
        const initialX = currentPos[taskId]?.x ?? targetX;
        const initialY = currentPos[taskId]?.y ?? targetY;

        simNodes.push({
          id: taskId,
          level: lvl,
          targetX,
          targetY,
          x: initialX,
          y: initialY,
        });
      });
    });

    const simLinks: SimLink[] = [];
    tasks.forEach((t) => {
      (t.predecessors || []).forEach((predId) => {
        simLinks.push({
          source: predId,
          target: t.id,
        });
      });
    });

    // Helper to resolve bounding box overlaps (180px width, 90px height with clearance)
    const resolveRectangleCollisions = (nodes: SimNode[]) => {
      const minDX = 220; // 180px + 40px gap
      const minDY = 120; // 90px + 30px gap

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          if (a.x === undefined || a.y === undefined || b.x === undefined || b.y === undefined) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const absDx = Math.abs(dx);
          const absDy = Math.abs(dy);

          const overlapX = minDX - absDx;
          const overlapY = minDY - absDy;

          if (overlapX > 0 && overlapY > 0) {
            // Push apart along Y axis to maintain clean DAG columns
            const signY = dy >= 0 ? 1 : -1;
            const shiftY = (overlapY / 2) + 2;
            b.y += signY * shiftY;
            a.y -= signY * shiftY;

            // If same level column and horizontally colliding, nudge slightly
            if (a.level === b.level && absDx < 40) {
              const signX = dx >= 0 ? 1 : -1;
              b.x += signX * 8;
              a.x -= signX * 8;
            }
          }
        }
      }
    };

    // D3 Force-Directed Simulation
    const simulation = forceSimulation<SimNode>(simNodes)
      .force(
        "link",
        forceLink<SimNode, SimLink>(simLinks)
          .id((d) => d.id)
          .distance(260)
          .strength(0.75)
      )
      .force("charge", forceManyBody().strength(-1500).distanceMax(1800))
      .force("collide", forceCollide().radius(125).iterations(4))
      .force("x", forceX<SimNode>((d) => d.targetX).strength(0.85)) // Anchors topological left-to-right sequence
      .force("y", forceY<SimNode>((d) => d.targetY).strength(0.22)) // Soft baseline attraction
      .alpha(1)
      .alphaDecay(0.04);

    if (!animated) {
      // Synchronous layout calculation
      simulation.stop();
      for (let i = 0; i < 160; i++) {
        simulation.tick();
      }
      resolveRectangleCollisions(simNodes);

      const nextPos: Record<string, { x: number; y: number }> = {};
      simNodes.forEach((node) => {
        nextPos[node.id] = {
          x: Math.round(node.x ?? 0),
          y: Math.round(node.y ?? 0),
        };
      });

      setAonPositions(nextPos);
      aonPositionsRef.current = nextPos;
      fitToCenter(nextPos);
      return;
    }

    // Animated layout calculation for responsive visual physics feedback
    setIsAutoLayoutRunning(true);
    let step = 0;
    const maxSteps = 45;

    const tickAnim = () => {
      simulation.tick();
      resolveRectangleCollisions(simNodes);

      const intermediatePos: Record<string, { x: number; y: number }> = {};
      simNodes.forEach((node) => {
        intermediatePos[node.id] = {
          x: Math.round(node.x ?? 0),
          y: Math.round(node.y ?? 0),
        };
      });

      setAonPositions(intermediatePos);
      aonPositionsRef.current = intermediatePos;

      step++;
      if (step < maxSteps) {
        animFrameRef.current = requestAnimationFrame(tickAnim);
      } else {
        simulation.stop();
        resolveRectangleCollisions(simNodes);

        const finalPos: Record<string, { x: number; y: number }> = {};
        simNodes.forEach((node) => {
          finalPos[node.id] = {
            x: Math.round(node.x ?? 0),
            y: Math.round(node.y ?? 0),
          };
        });

        setAonPositions(finalPos);
        aonPositionsRef.current = finalPos;
        fitToCenter(finalPos);
        setIsAutoLayoutRunning(false);
      }
    };

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    animFrameRef.current = requestAnimationFrame(tickAnim);
  }, [tasks, cpmResult, fitToCenter]);

  // Initial layout calculation & centering
  useEffect(() => {
    applyForceDirectedLayout(false);

    const timer1 = setTimeout(() => {
      fitToCenter();
    }, 50);

    const timer2 = setTimeout(() => {
      fitToCenter();
    }, 200);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [tasks, cpmResult, applyForceDirectedLayout, fitToCenter]);

  // Observe container resizing (tabs toggle, window resize)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      fitToCenter();
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, [fitToCenter]);

  // When fullscreen changes, trigger fitToCenter after DOM update
  useEffect(() => {
    const timer1 = setTimeout(() => {
      fitToCenter();
    }, 50);
    const timer2 = setTimeout(() => {
      fitToCenter();
    }, 200);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [isFullscreen, fitToCenter]);

  // Canvas Panning Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (draggingAonId) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingAonId) {
      const mouseX = (e.clientX - rect.left - pan.x) / zoom;
      const mouseY = (e.clientY - rect.top - pan.y) / zoom;
      setAonPositions((prev) => {
        const next = {
          ...prev,
          [draggingAonId]: { 
            x: mouseX - dragOffset.x, 
            y: mouseY - dragOffset.y 
          },
        };
        aonPositionsRef.current = next;
        return next;
      });
      return;
    }

    if (isPanning) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);
    setDraggingAonId(null);
  };

  // Wheel zoom handler
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    const newZoom = Math.min(2.5, Math.max(0.15, zoom * zoomFactor));

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Zoom towards mouse position
      setPan({
        x: mouseX - (mouseX - pan.x) * (newZoom / zoom),
        y: mouseY - (mouseY - pan.y) * (newZoom / zoom),
      });
      setZoom(newZoom);
    }
  };

  return (
    <div 
      className={
        isFullscreen
          ? "fixed inset-0 z-50 bg-white flex flex-col w-screen h-screen overflow-hidden shadow-2xl animate-in fade-in duration-200"
          : "bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col h-full w-full min-h-0 relative"
      }
    >
      {/* Sandbox Toolbar */}
      <div className="p-2.5 px-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0 z-10">
        <div className="flex items-center space-x-3">
          {/* Module Label */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            <span>单代号网络图 (AON 六参数)</span>
          </div>

          {/* Dynamic Real-time Critical Path Badge */}
          {cpmResult.criticalPaths && cpmResult.criticalPaths.length > 0 && (
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 shadow-2xs animate-in fade-in duration-300">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
              </span>
              <span className="font-semibold text-rose-950">
                实时关键路线 (Tc={cpmResult.projectDuration}d):
              </span>
              <span className="font-mono font-bold text-rose-700">
                {cpmResult.criticalPaths.map((p) => p.join(" ➔ ")).join(" | ")}
              </span>
            </div>
          )}

          <div className="hidden md:flex items-center space-x-2 text-xs text-slate-500">
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
              <span className="font-medium text-rose-700">关键工序 (TF=0)</span>
            </span>
            <span>·</span>
            <span className="flex items-center space-x-1">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block"></span>
              <span>普通工序</span>
            </span>
          </div>
        </div>

        {/* View Controls & Action Buttons */}
        <div className="flex items-center space-x-1.5">
          {/* 自动布局 / Force-Directed Auto-Layout Button */}
          <button
            onClick={() => applyForceDirectedLayout(true)}
            disabled={isAutoLayoutRunning}
            className={`flex items-center space-x-1 px-2.5 py-1 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 text-blue-700 font-semibold rounded-lg border border-blue-200 transition-all shadow-2xs text-xs cursor-pointer ${
              isAutoLayoutRunning ? "opacity-75 ring-2 ring-blue-300" : ""
            }`}
            title="智能力导向自动排版 (Force-Directed Graph 算法自动排列节点，确保拓扑居中并防止节点重叠)"
          >
            <Sparkles className={`w-3.5 h-3.5 text-blue-600 ${isAutoLayoutRunning ? "animate-spin" : ""}`} />
            <span>自动布局</span>
          </button>

          {/* 居中布局 / Center Layout Button */}
          <button
            onClick={() => fitToCenter()}
            className="flex items-center space-x-1 px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 font-medium rounded-lg border border-slate-200 transition-colors shadow-2xs text-xs cursor-pointer"
            title="居中布局 (将单代号网络图自适应置于画板中心)"
          >
            <Focus className="w-3.5 h-3.5 text-slate-600" />
            <span>居中布局</span>
          </button>

          {/* Full Screen Toggle Button */}
          <button
            onClick={() => setIsFullscreen((prev) => !prev)}
            className={`flex items-center space-x-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors shadow-2xs cursor-pointer ${
              isFullscreen
                ? "bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300"
            }`}
            title={isFullscreen ? "退出全屏 (ESC)" : "全屏沉浸展示"}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>退出全屏</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-slate-600" />
                <span>全屏展示</span>
              </>
            )}
          </button>

          <button
            onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))}
            className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 transition-colors shadow-2xs cursor-pointer"
            title="放大"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(0.15, z - 0.15))}
            className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 transition-colors shadow-2xs cursor-pointer"
            title="缩小"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              applyForceDirectedLayout(false);
            }}
            className="p-1.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-300 transition-colors shadow-2xs cursor-pointer"
            title="重置节点初始排版"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-slate-500 px-1">
            {Math.round(zoom * 100)}%
          </span>

          {isFullscreen && (
            <button
              onClick={() => setIsFullscreen(false)}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors ml-1 cursor-pointer"
              title="关闭全屏 (ESC)"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* SVG Interactive Canvas */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className="flex-1 relative overflow-hidden bg-[#FBFBFD] canvas-grid-pattern cursor-grab active:cursor-grabbing select-none min-h-[380px]"
      >
        <svg
          className="w-full h-full absolute inset-0 pointer-events-auto overflow-visible select-none"
        >
          <defs>
            {/* Arrow Marker for regular dependencies */}
            <marker
              id="arrow-default"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#94A3B8" />
            </marker>

            {/* Arrow Marker for Critical Path */}
            <marker
              id="arrow-critical"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#E11D48" />
            </marker>
          </defs>

          {/* Master Viewport Layer with Pan & Zoom Transform */}
          <g
            className="graph-viewport-layer"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "0 0",
            }}
          >
            <g className="aon-graph-layer">
              {/* Dependency Edges (Smooth Cubic Bezier Connectors) */}
              {tasks.map((task) => {
                const toPos = aonPositions[task.id];
                if (!toPos) return null;

                const nodeWidth = 180;
                const nodeHeight = 90;

                return (task.predecessors || []).map((predId) => {
                  const fromPos = aonPositions[predId];
                  if (!fromPos) return null;

                  const startX = fromPos.x + nodeWidth;
                  const startY = fromPos.y + nodeHeight / 2;
                  const endX = toPos.x;
                  const endY = toPos.y + nodeHeight / 2;

                  // Check if this dependency lies on the critical path
                  const isEdgeCritical =
                    criticalEdgesSet.has(`${predId}->${task.id}`) ||
                    (Boolean(cpmResult.taskDetails[predId]?.isCritical) &&
                      Boolean(cpmResult.taskDetails[task.id]?.isCritical) &&
                      Math.abs((cpmResult.taskDetails[predId]?.ef ?? -1) - (cpmResult.taskDetails[task.id]?.es ?? -2)) < 0.001);

                  // Smooth cubic bezier S-curve
                  const dx = Math.max(30, (endX - startX) * 0.45);
                  const pathData = `M ${startX} ${startY} C ${startX + dx} ${startY}, ${endX - dx} ${endY}, ${endX} ${endY}`;

                  return (
                    <g key={`edge-${predId}-${task.id}`}>
                      {/* Thicker transparent stroke for easy hover & interaction */}
                      <path
                        d={pathData}
                        fill="none"
                        stroke="transparent"
                        strokeWidth="12"
                      />
                      <path
                        d={pathData}
                        fill="none"
                        stroke={isEdgeCritical ? "#E11D48" : "#94A3B8"}
                        strokeWidth={isEdgeCritical ? 2.5 : 1.5}
                        markerEnd={isEdgeCritical ? "url(#arrow-critical)" : "url(#arrow-default)"}
                        className="transition-colors"
                      />
                    </g>
                  );
                });
              })}

              {/* 6-Parameter Standard AON Nodes */}
              {tasks.map((task) => {
                const pos = aonPositions[task.id];
                if (!pos) return null;

                const cDetail = cpmResult.taskDetails[task.id];
                const isCritical = cDetail?.isCritical || false;
                const isSelected = selectedTaskId === task.id;

                const width = 180;
                const height = 90;

                return (
                  <g
                    key={`node-${task.id}`}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    className="cursor-move"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      const rect = containerRef.current?.getBoundingClientRect();
                      if (rect) {
                        const mouseX = (e.clientX - rect.left - pan.x) / zoom;
                        const mouseY = (e.clientY - rect.top - pan.y) / zoom;
                        setDragOffset({
                          x: mouseX - pos.x,
                          y: mouseY - pos.y,
                        });
                      }
                      setDraggingAonId(task.id);
                      onSelectTask(task.id);
                    }}
                    onMouseEnter={() => {
                      const rect = containerRef.current?.getBoundingClientRect();
                      if (rect) {
                        setHoveredTask({
                          task,
                          x: pos.x * zoom + pan.x + (width * zoom) / 2,
                          y: pos.y * zoom + pan.y - 10,
                        });
                      }
                    }}
                    onMouseLeave={() => setHoveredTask(null)}
                  >
                    {/* Outer Node Box */}
                    <rect
                      x="0"
                      y="0"
                      width={width}
                      height={height}
                      rx="10"
                      className={`transition-shadow ${
                        isSelected
                          ? "fill-white stroke-slate-900 stroke-2 shadow-lg"
                          : isCritical
                          ? "fill-white stroke-rose-500 stroke-2"
                          : "fill-white stroke-slate-300 stroke-1 hover:stroke-slate-400"
                      }`}
                      style={{
                        filter: isCritical
                          ? "drop-shadow(0 4px 10px rgba(225, 29, 72, 0.15))"
                          : "drop-shadow(0 2px 5px rgba(0, 0, 0, 0.04))",
                      }}
                    />

                    {/* Top Row: ES | Duration D | EF */}
                    <rect x="0" y="0" width={width} height="28" rx="10" className="fill-slate-50" />
                    <line x1="0" y1="28" x2={width} y2="28" stroke="#E2E8F0" strokeWidth="1" />
                    <line x1="60" y1="0" x2="60" y2="28" stroke="#E2E8F0" strokeWidth="1" />
                    <line x1="120" y1="0" x2="120" y2="28" stroke="#E2E8F0" strokeWidth="1" />

                    <text x="30" y="18" textAnchor="middle" className="text-[11px] font-mono font-bold fill-emerald-700">
                      {cDetail?.es ?? 0}
                    </text>
                    <text x="90" y="18" textAnchor="middle" className="text-[11px] font-mono font-bold fill-slate-800">
                      D={task.duration}
                    </text>
                    <text x="150" y="18" textAnchor="middle" className="text-[11px] font-mono font-bold fill-emerald-700">
                      {cDetail?.ef ?? task.duration}
                    </text>

                    {/* Middle Row: ID & Name */}
                    <text x="16" y="47" className="text-xs font-bold font-mono fill-slate-900">
                      {task.id}
                    </text>
                    <text
                      x="38"
                      y="47"
                      className="text-[11px] font-medium fill-slate-800"
                      style={{ maxWidth: 95 }}
                    >
                      {task.name.length > 7 ? task.name.slice(0, 7) + ".." : task.name}
                    </text>

                    {isCritical && (
                      <g transform="translate(136, 36)">
                        <rect width="36" height="14" rx="3" className="fill-rose-100" />
                        <text x="18" y="10" textAnchor="middle" className="text-[9px] font-bold fill-rose-700">
                          关键
                        </text>
                      </g>
                    )}

                    {/* Bottom Row: LS | Total Float (TF) | LF */}
                    <line x1="0" y1="62" x2={width} y2="62" stroke="#E2E8F0" strokeWidth="1" />
                    <line x1="60" y1="62" x2="60" y2="90" stroke="#E2E8F0" strokeWidth="1" />
                    <line x1="120" y1="62" x2="120" y2="90" stroke="#E2E8F0" strokeWidth="1" />

                    <text x="30" y="80" textAnchor="middle" className="text-[11px] font-mono fill-slate-600">
                      {cDetail?.ls ?? 0}
                    </text>
                    <text
                      x="90"
                      y="80"
                      textAnchor="middle"
                      className={`text-[11px] font-mono font-bold ${
                        isCritical ? "fill-rose-600" : "fill-slate-700"
                      }`}
                    >
                      TF={cDetail?.tf ?? 0}
                    </text>
                    <text x="150" y="80" textAnchor="middle" className="text-[11px] font-mono fill-slate-600">
                      {cDetail?.lf ?? task.duration}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>
        </svg>

        {/* Hovered AON 6-Parameter Bubble (Popper overlay) */}
        {hoveredTask && (
          <div
            className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 bg-slate-900/95 text-white p-3 rounded-xl shadow-2xl border border-slate-700 max-w-xs text-xs animate-in fade-in zoom-in-95 duration-150 backdrop-blur-xs"
            style={{
              left: Math.max(140, Math.min((containerRef.current?.clientWidth || 800) - 140, hoveredTask.x)),
              top: Math.max(10, hoveredTask.y),
            }}
          >
            {(() => {
              const d = cpmResult.taskDetails[hoveredTask.task.id];
              return (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <span className="font-bold text-amber-400 font-mono text-sm">
                      {hoveredTask.task.id}. {hoveredTask.task.name}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        d?.isCritical
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold"
                          : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                      }`}
                    >
                      {d?.isCritical ? "关键路径工序" : "普通缓冲工序"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 text-center font-mono py-1">
                    <div className="bg-slate-800/80 p-1 rounded">
                      <div className="text-[9px] text-slate-400">ES / EF</div>
                      <div className="text-emerald-400 font-bold text-xs">
                        {d?.es} / {d?.ef}
                      </div>
                    </div>
                    <div className="bg-slate-800/80 p-1 rounded">
                      <div className="text-[9px] text-slate-400">工期 (D)</div>
                      <div className="text-white font-bold text-xs">
                        {hoveredTask.task.duration}d
                      </div>
                    </div>
                    <div className="bg-slate-800/80 p-1 rounded">
                      <div className="text-[9px] text-slate-400">LS / LF</div>
                      <div className="text-slate-300 font-bold text-xs">
                        {d?.ls} / {d?.lf}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center bg-slate-800/50 px-2 py-1 rounded text-[11px] font-mono">
                    <span>总时差 (TF = LS - ES):</span>
                    <strong className={d?.isCritical ? "text-rose-400" : "text-amber-400"}>
                      {d?.tf} 天
                    </strong>
                  </div>

                  <div className="flex justify-between items-center bg-slate-800/50 px-2 py-1 rounded text-[11px] font-mono">
                    <span>自由时差 (FF):</span>
                    <strong className="text-blue-400">{d?.ff} 天</strong>
                  </div>

                  <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-1.5 leading-relaxed">
                    {d?.isCritical 
                      ? "⚠️ 位于关键路线上，该工序任何延迟将直接推迟整个工程交付。" 
                      : `💡 拥有 ${d?.tf} 天总时差弹性，可在不推迟项目总工期前提下灵活调度。`}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Collapsible Legend Overlay at bottom-left */}
        <div className="absolute bottom-3 left-3 z-10">
          {showLegend ? (
            <div className="bg-white/95 backdrop-blur-xs p-2.5 rounded-xl border border-slate-200 text-[11px] shadow-sm text-slate-600 max-w-xs space-y-1">
              <div className="font-bold text-slate-900 flex items-center justify-between">
                <div className="flex items-center space-x-1">
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  <span>网络图交互提示</span>
                </div>
                <button
                  onClick={() => setShowLegend(false)}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                  title="收起说明"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                • <strong>平移/缩放:</strong> 鼠标拖拽空白画布平移，滚轮缩放；点击“居中布局”自动将单代号网络图置于画板正中心；
                <br />
                • <strong>拖放节点:</strong> 按住任意六参数方框即可拖拽调整自定义布局；
                <br />
                • <strong>悬停探测:</strong> 鼠标移到工序上方自动弹出 CPM 六参数推导气泡。
              </p>
            </div>
          ) : (
            <button
              onClick={() => setShowLegend(true)}
              className="bg-white/90 hover:bg-white text-slate-600 border border-slate-200 px-2 py-1 rounded-lg text-[11px] shadow-2xs flex items-center space-x-1"
            >
              <Info className="w-3 h-3 text-slate-400" />
              <span>操作提示</span>
              <ChevronUp className="w-3 h-3 text-slate-400" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
