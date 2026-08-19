import React from "react";
import { 
  Network, 
  Table2, 
  GitCommit, 
  Calculator, 
  BarChart2, 
  Sliders, 
  Terminal,
  Activity,
  BookOpen
} from "lucide-react";

export type NavTabKey = 
  | "cockpit"
  | "topology" 
  | "editor_gantt" 
  | "timescaled" 
  | "cpm_derivation" 
  | "pert_probability" 
  | "optimization" 
  | "python_engine"
  | "handbook";

interface NavigationSlicesProps {
  activeTab: NavTabKey;
  onSelectTab: (tab: NavTabKey) => void;
  criticalCount: number;
  totalDuration: number;
}

export const NavigationSlices: React.FC<NavigationSlicesProps> = ({
  activeTab,
  onSelectTab,
  criticalCount,
  totalDuration,
}) => {
  const tabs: { key: NavTabKey; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      key: "topology",
      label: "单代号拓扑图",
      icon: <Network className="w-4 h-4" />,
      badge: "AON六参数",
    },
    {
      key: "editor_gantt",
      label: "工序表 & 动态甘特图",
      icon: <Table2 className="w-4 h-4" />,
    },
    {
      key: "timescaled",
      label: "时标网络计划 (波形线)",
      icon: <GitCommit className="w-4 h-4" />,
      badge: "时标时差",
    },
    {
      key: "cpm_derivation",
      label: "CPM六参数推导",
      icon: <Calculator className="w-4 h-4" />,
      badge: `Tc=${totalDuration}d`,
    },
    {
      key: "pert_probability",
      label: "PERT工期概率",
      icon: <Activity className="w-4 h-4" />,
      badge: "三点估计",
    },
    {
      key: "optimization",
      label: "工期压缩与资源均衡",
      icon: <Sliders className="w-4 h-4" />,
      badge: "Crashing",
    },
    {
      key: "python_engine",
      label: "Python/NetworkX引擎",
      icon: <Terminal className="w-4 h-4" />,
      badge: ".py源码",
    },
    {
      key: "handbook",
      label: "运筹手册",
      icon: <BookOpen className="w-4 h-4" />,
      badge: "单代号AON",
    },
  ];

  return (
    <div className="bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex items-center justify-start overflow-x-auto no-scrollbar space-x-1 py-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              id={`nav-tab-${tab.key}`}
              onClick={() => onSelectTab(tab.key)}
              className={`flex items-center space-x-2 px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-all ${
                isActive
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <span className={isActive ? "text-amber-400" : "text-slate-400"}>
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    isActive
                      ? "bg-slate-800 text-amber-300 border border-slate-700"
                      : "bg-slate-100 text-slate-500 border border-slate-200"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
