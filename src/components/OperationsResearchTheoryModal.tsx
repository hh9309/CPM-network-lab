import React from "react";
import { 
  BookOpen, 
  X, 
  CheckCircle2, 
  Network, 
  Calculator, 
  Activity, 
  DollarSign, 
  Users, 
  Compass, 
  Layers, 
  TrendingUp, 
  AlertTriangle,
  FileCode2,
  Workflow,
  Sparkles,
  ArrowRight,
  GitCommit
} from "lucide-react";

interface OperationsResearchTheoryModalProps {
  onClose?: () => void;
  isInlineView?: boolean;
}

export const OperationsResearchTheoryModal: React.FC<OperationsResearchTheoryModalProps> = ({
  onClose,
  isInlineView = false,
}) => {
  const content = (
    <div className="space-y-8 text-xs text-slate-700 leading-relaxed">
      
      {/* Overview Banner */}
      <div className="p-4 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-slate-50 rounded-xl border border-blue-100 flex items-start space-x-3.5">
        <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0 shadow-xs mt-0.5">
          <Network className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-slate-900">
            单代号网络计划技术 (AON / Activity on Node) 理论体系
          </h4>
          <p className="text-slate-600 text-[11px]">
            国家标准 GB/T 13400 网络计划技术规范。单代号网络图以<strong>节点表示工作</strong>，以<strong>箭线表示逻辑关系</strong>，具有无二义性、无需虚工序、易于计算机矩阵处理等核心优势，是现代项目管理与运筹规划的国际主流标准。
          </p>
        </div>
      </div>

      {/* Section 1: AON Modeling & Topology Rules */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <Network className="w-4 h-4 text-blue-600" />
          <span>1. 单代号网络图 (AON) 拓扑建模准则与节点结构规范</span>
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Node Structure */}
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
            <div className="font-bold text-slate-900 text-xs flex items-center justify-between">
              <span>单代号六参数标准矩阵节点</span>
              <span className="text-[10px] text-blue-700 font-mono bg-blue-50 px-2 py-0.5 rounded border border-blue-200 font-semibold">
                标准六参数方格
              </span>
            </div>
            <p className="text-slate-600 text-[11px]">
              单代号网络图中，每个独立工序由一个矩形节点承载，内部按照统一规范排布六大时间参数与工作属性：
            </p>
            
            {/* Visual 6-parameter Grid */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 font-mono text-center text-[11px] space-y-1">
              <div className="grid grid-cols-3 gap-1 bg-white p-1.5 rounded border border-slate-200 text-emerald-800 font-bold">
                <div>ES (最早开始)</div>
                <div className="text-slate-700">D (持续工期)</div>
                <div>EF (最早完成)</div>
              </div>
              <div className="bg-blue-50/70 py-1 rounded border border-blue-100 font-sans font-bold text-slate-800 text-xs">
                工作代号 / 工作名称 (Task ID & Name)
              </div>
              <div className="grid grid-cols-3 gap-1 bg-white p-1.5 rounded border border-slate-200 text-indigo-800 font-bold">
                <div>LS (最迟开始)</div>
                <div className="text-rose-600">TF (总时差)</div>
                <div>LF (最迟完成)</div>
              </div>
            </div>
            
            <p className="text-[11px] text-slate-500">
              此外还包括<strong>自由时差 (FF)</strong>，通过紧后工序的最早开始时间与本工序最早完成时间差额计算求得。
            </p>
          </div>

          {/* 4 Golden Topology Rules */}
          <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
            <div className="font-bold text-slate-900 text-xs flex items-center justify-between">
              <span>单代号网络图绘制四大拓扑准则</span>
              <span className="text-[10px] text-emerald-700 font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                DAG 有向无环图
              </span>
            </div>
            <ul className="space-y-2 text-[11px] text-slate-600">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>① 单一始发与终点节点：</strong>单代号网络图必须且只能有一个起点节点（无紧前工作）和一个终点节点（无紧后工作）。若出现多项起点或终点工序，须设立虚拟 Start/Finish 节点进行收敛。
                </div>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>② 严禁回路与反向箭线：</strong>网络图中严禁出现循环闭合回路，箭线方向严格自左向右单向推进，保证拓扑可排序性。
                </div>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>③ 逻辑关系直接表达：</strong>节点之间通过箭线直连表达紧前紧后依赖（如 FTS 结束-开始关系），绝不产生二义性，<strong>无需使用任何虚工作</strong>。
                </div>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong>④ 节点编号单向递增：</strong>箭尾节点的编号必须小于箭头节点的编号（$i &lt; j$），便于矩阵拓扑扫描与动态规划。
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Section 2: CPM 6 Parameters Rigorous Math */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <Calculator className="w-4 h-4 text-emerald-600" />
          <span>2. 单代号 CPM 关键路径法六大时间参数严密数学递推算法</span>
        </h4>
        
        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-emerald-400 font-mono text-[11px] space-y-2.5 shadow-inner">
          <div className="text-slate-400 border-b border-slate-800 pb-1.5 flex items-center justify-between">
            <span>// 阶段一：前推递推计算 (Forward Pass) —— 求解最早时间与项目总工期</span>
            <span className="text-[10px] text-emerald-500 font-sans">正向从起点至终点</span>
          </div>
          <div>• <strong>最早开始时间 (ES)</strong>：ES_i = max&#123; EF_p | p ∈ Pred(i) &#125; ，起点工序 ES = 0</div>
          <div>• <strong>最早完成时间 (EF)</strong>：EF_i = ES_i + D_i</div>
          <div>• <strong>项目计算总工期 (Tc)</strong>：Tc = max&#123; EF_i | i ∈ AllTasks &#125;</div>

          <div className="text-slate-400 border-b border-slate-800 pb-1.5 pt-3 flex items-center justify-between">
            <span>// 阶段二：逆推递推计算 (Backward Pass) —— 求解最迟时间</span>
            <span className="text-[10px] text-indigo-400 font-sans">逆向从终点至起点</span>
          </div>
          <div>• <strong>最迟完成时间 (LF)</strong>：LF_i = min&#123; LS_s | s ∈ Succ(i) &#125; ，终点工序 LF = Tc（或合同要求工期 Tr）</div>
          <div>• <strong>最迟开始时间 (LS)</strong>：LS_i = LF_i - D_i</div>

          <div className="text-slate-400 border-b border-slate-800 pb-1.5 pt-3 flex items-center justify-between">
            <span>// 阶段三：时差演算与关键路线判定定理 (Float & Critical Path Theorem)</span>
            <span className="text-[10px] text-rose-400 font-sans">判据与弹性</span>
          </div>
          <div>• <strong>总时差 (Total Float, TF)</strong>：TF_i = LS_i - ES_i = LF_i - EF_i</div>
          <div>• <strong>相邻工作时间间隔 (LAG)</strong>：LAG(i, j) = ES_j - EF_i（工序 i 与紧后工序 j 之间的间歇时间）</div>
          <div>• <strong>自由时差 (Free Float, FF)</strong>：FF_i = min&#123; LAG(i, s) | s ∈ Succ(i) &#125; = min&#123; ES_s | s ∈ Succ(i) &#125; - EF_i</div>
          <div className="text-amber-300 font-bold">
            • <strong>关键工作判据定理</strong>：当且仅当 TF_i = 0 时，工序 i 为关键工作。从起点到终点由 LAG(i, j) = 0 且 TF = 0 的关键节点构成的完整路径为<strong>关键线路 (Critical Path)</strong>。
          </div>
        </div>
      </div>

      {/* Section 3: Float Theory Analysis */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <Compass className="w-4 h-4 text-cyan-600" />
          <span>3. 单代号时差本质剖析：总时差 (TF) 与自由时差 (FF) 的管理应用法则</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-cyan-50/60 rounded-xl border border-cyan-100 space-y-2">
            <div className="font-bold text-cyan-950 text-xs flex items-center justify-between">
              <span>总时差 (Total Float, TF) —— 线路共有缓冲池</span>
              <span className="text-[10px] text-cyan-700 font-mono bg-white px-1.5 py-0.5 rounded border border-cyan-200">
                线路级机动
              </span>
            </div>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              在<strong>不影响项目计算总工期 Tc</strong> 的前提下，该工作可以灵活推迟或延长的最大时间跨度。
            </p>
            <div className="p-2 bg-white rounded border border-cyan-200/80 text-[11px] text-slate-700 space-y-1">
              <div className="font-semibold text-rose-700">★ 施工管控警示：</div>
              <div>总时差是该线路上<strong>串联工序共同拥有</strong>的公共资源。如果紧前工序用尽了总时差，后续工序的总时差将全部降为 0，从而转化为新的关键线路！</div>
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-2">
            <div className="font-bold text-emerald-950 text-xs flex items-center justify-between">
              <span>自由时差 (Free Float, FF) —— 单工序独享缓冲量</span>
              <span className="text-[10px] text-emerald-700 font-mono bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                节点级专属
              </span>
            </div>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              在<strong>不影响任何紧后工作最早开始时间 ES</strong> 的硬前提下，该工序可以推迟开工或延长作业的最大机动时间。
            </p>
            <div className="p-2 bg-white rounded border border-emerald-200/80 text-[11px] text-slate-700 space-y-1">
              <div className="font-semibold text-emerald-700">★ 独立作业优势：</div>
              <div>自由时差为本工序独立独享。只要延误不超过 FF，<strong>绝不会对后道工序产生任何连锁推迟扰动</strong>。数学恒等关系：0 ≤ FF_i ≤ TF_i。</div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: PERT Theory */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <Activity className="w-4 h-4 text-indigo-600" />
          <span>4. 单代号 PERT 计划评审技术与三点估计正态分布模型</span>
        </h4>
        <p className="text-slate-600 text-[11px]">
          在不确定性工程环境中，单代号网络节点采用基于 Beta 分布的三点估计法评估随机工期风险：
        </p>
        <div className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-100 font-mono text-[11px] space-y-2 text-indigo-950">
          <div>• <strong>三点参数估计</strong>：乐观工期 a（概率 ≤ 1%）、最可能工期 m（Mode 众数）、悲观工期 b（概率 ≥ 99%）</div>
          <div>• <strong>单工序期望工期</strong>：Te = (a + 4m + b) / 6</div>
          <div>• <strong>单工序工期方差</strong>：σ² = ((b - a) / 6)²</div>
          <div>• <strong>关键路径总期望工期</strong>：Tep = ∑ Te,k （k 为关键路径上的所有工序）</div>
          <div>• <strong>关键路径总标准差</strong>：σp = √( ∑ σ_k² )（依据<strong>中心极限定理 CLT</strong>，多工序累加后总工期严格收敛于正态分布 N(Tep, σp²)）</div>
          <div>• <strong>目标要求工期 Td 的达标概率</strong>：Z = (Td - Tep) / σp  ⟹  P(T ≤ Td) = Φ(Z)</div>
        </div>
      </div>

      {/* Section 5: Crashing & Cost Optimization */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <DollarSign className="w-4 h-4 text-amber-600" />
          <span>5. 单代号网络计划的工期-成本优化 (Crashing / Time-Cost Trade-off)</span>
        </h4>
        <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 text-slate-700 space-y-2 text-[11px]">
          <div>
            <strong>赶工费用变动率（成本斜率 Cost Slope）：</strong>
            <span className="font-mono font-semibold text-amber-900"> S = ΔC / ΔT = (赶工直接费 - 正常直接费) / (正常工期 - 极限工期)</span>（即压缩每天工期所增加的额外直接成本）。
          </div>
          <div>
            <strong>单代号迭代压缩四步法：</strong>
            <ol className="list-decimal pl-4 space-y-1 mt-1.5">
              <li>计算初始单代号网络计划的关键路线与计算总工期 Tc；</li>
              <li>在<strong>关键路线上</strong>寻找赶工费用率 S 最小的关键工序作为优先压缩对象；</li>
              <li>若压缩导致非关键线路的总时差归零并形成<strong>并列关键线路</strong>，则必须在所有并列关键线路上<strong>组合协同压缩</strong>，使组合费率 ∑ S 最小；</li>
              <li>当追加的直接费率超过每天节省的现场间接管理费与早完工奖励时（或达到不可逾越的技术极限工期），达到数学最优工期成本平衡点。</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Section 6: Resource Leveling */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <Users className="w-4 h-4 text-rose-600" />
          <span>6. 单代号网络计划的资源优化理论：资源均衡 vs 资源有限</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-100 space-y-2">
            <div className="font-bold text-rose-950 text-xs">① 工期固定，资源均衡 (Resource Leveling)</div>
            <p className="text-slate-600 text-[11px]">
              在<strong>项目总工期严格不变</strong>的硬约束下，充分利用各非关键工序的时差区间（在 ES 与 LF 之间灵活平移开工时间），错开劳动力与大型施工机械的高峰期，实现资源日消耗直方图的“削峰填谷”，最小化日资源需求方差。
            </p>
          </div>

          <div className="p-3.5 bg-rose-50/50 rounded-xl border border-rose-100 space-y-2">
            <div className="font-bold text-rose-950 text-xs">② 资源有限，工期最短 (Resource Constrained)</div>
            <p className="text-slate-600 text-[11px]">
              在<strong>每日可用资源总量不超过刚性上限</strong>的限制下，当多项并行工序发生资源争夺冲突时，通过启发式排队规则（优先保障总时差最小、后续紧要度最高的核心工序），将低优先级工序顺延开工，寻求工期延误最小的排产方案。
            </p>
          </div>
        </div>
      </div>

      {/* Section 7: Computer Algorithm Architecture */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-200 pb-2">
          <Workflow className="w-4 h-4 text-slate-700" />
          <span>7. 单代号网络图的计算机数据结构与拓扑算法实现</span>
        </h4>
        <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 text-slate-200 font-mono text-[11px] space-y-2">
          <div className="text-blue-400 font-bold">// 单代号拓扑排序 (Kahn's Algorithm) 与动态规划六参数求解</div>
          <div>1. <strong>入度数组与拓扑队列</strong>：计算每个节点入度 in_degree[u]。将所有入度为 0 的起点压入队列，执行广度优先扫描，生成拓扑有序序列 topological_order。</div>
          <div>2. <strong>前推 DP 求解</strong>：按拓扑升序，令 ES[v] = max(EF[u] for u in Pred[v])，EF[v] = ES[v] + Duration[v]，时间复杂度严格为 O(V + E)。</div>
          <div>3. <strong>逆推 DP 求解</strong>：按拓扑逆序，令 LF[u] = min(LS[v] for v in Succ[u])，LS[u] = LF[u] - Duration[u]，时间复杂度 O(V + E)。</div>
        </div>
      </div>

    </div>
  );

  if (isInlineView) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col p-5 sm:p-6">
        {content}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-500/50 flex items-center justify-center text-amber-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">单代号网络计划理论与运筹全手册</h3>
              <p className="text-[11px] text-slate-400">
                单代号网络图 (AON) · CPM六参数推导 · 时差理论 · PERT概率 · 赶工优化 · 资源均衡
              </p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {content}
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 font-mono">
            GB/T 13400 单代号网络计划技术标准 · 运筹学建模手册
          </span>
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer"
            >
              返回主实验台
            </button>
          )}
        </div>

      </div>
    </div>
  );
};

