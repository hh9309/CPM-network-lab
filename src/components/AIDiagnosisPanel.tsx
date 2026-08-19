import React, { useState, useEffect, useRef } from "react";
import { 
  Bot, 
  Send, 
  Settings, 
  Key, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  X, 
  Sliders, 
  Check, 
  MessageSquare, 
  Wand2, 
  Zap, 
  Eye, 
  EyeOff, 
  HelpCircle,
  Cpu,
  TrendingDown,
  Clock,
  Shuffle
} from "lucide-react";
import { Task, CPMResult, PERTResult } from "../types";

export type LLMModelType = "gemini-3-flash" | "deepseek-v4-pro";

interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
}

interface AIDiagnosisPanelProps {
  tasks: Task[];
  cpmResult: CPMResult;
  pertResult: PERTResult;
  onApplyGeneratedTasks: (tasks: Task[]) => void;
  onClose: () => void;
}

export const AIDiagnosisPanel: React.FC<AIDiagnosisPanelProps> = ({
  tasks,
  cpmResult,
  pertResult,
  onApplyGeneratedTasks,
  onClose,
}) => {
  // Tabs: "qa" (大模型问答窗口) | "optimize" (当前项目优化) | "diagnose" (运筹风险一键诊断)
  const [activeTab, setActiveTab] = useState<"qa" | "optimize" | "diagnose">("qa");

  // Model & API Key Settings
  const [selectedModel, setSelectedModel] = useState<LLMModelType>("gemini-3-flash");
  const [apiKey, setApiKey] = useState<string>("");
  const [showApiKeyInput, setShowApiKeyInput] = useState<boolean>(false);
  const [isApiKeyMasked, setIsApiKeyMasked] = useState<boolean>(true);
  const [keySavedToast, setKeySavedToast] = useState<boolean>(false);

  // Settings Modal / Popover
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Chat Q&A State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "您好！我是网络计划与项目运筹大模型助手。已读取当前项目的 " + tasks.length + " 项工序、计算总工期 (Tc=" + cpmResult.projectDuration + "天) 以及关键路线情况。请在右上角齿轮设置输入并确认 API-Key 后，随时发起问答或进行当前项目优化推演！",
      timestamp: new Date().toLocaleTimeString().slice(0, 5),
    }
  ]);
  const [inputQuestion, setInputQuestion] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Current Project Optimization & Intelligent Reconstruction State
  const [optimizeGoal, setOptimizeGoal] = useState<"crash" | "leveling" | "rebuild">("crash");
  const [customOptimizePrompt, setCustomOptimizePrompt] = useState<string>("");
  const [optimizedTasksPreview, setOptimizedTasksPreview] = useState<Task[] | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load persisted API Key and Model choice from localStorage (safe for client-side GitHub/Netlify)
  useEffect(() => {
    const savedKey = localStorage.getItem("npl_llm_api_key");
    const savedModel = localStorage.getItem("npl_llm_model") as LLMModelType;
    if (savedKey) {
      setApiKey(savedKey);
    } else {
      setShowApiKeyInput(true);
    }
    if (savedModel && (savedModel === "gemini-3-flash" || savedModel === "deepseek-v4-pro")) {
      setSelectedModel(savedModel);
    }
  }, []);

  // Save Settings
  const handleSaveSettings = () => {
    localStorage.setItem("npl_llm_api_key", apiKey.trim());
    localStorage.setItem("npl_llm_model", selectedModel);
    setKeySavedToast(true);
    setIsSettingsOpen(false);
    setTimeout(() => setKeySavedToast(false), 2000);
  };

  // Scroll chat to bottom
  useEffect(() => {
    if (activeTab === "qa") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab]);

  // Handle LLM API Call
  const callLLM = async (userPrompt: string, systemContext?: string): Promise<string> => {
    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      setShowApiKeyInput(true);
      setIsSettingsOpen(true);
      throw new Error("调用失败：请先点击右上角设置齿轮输入并保存 API-Key！");
    }

    // Context description for the model
    const contextPrompt = systemContext || `当前工程项目包含 ${tasks.length} 项工序，计算总工期 Tc=${cpmResult.projectDuration} 天。
关键路径: [${cpmResult.criticalPaths.map(p => p.join(" -> ")).join("; ")}]
工序明细: ${JSON.stringify(tasks.map(t => ({ id: t.id, name: t.name, duration: t.duration, pred: t.predecessors, tf: cpmResult.taskDetails[t.id]?.tf })))}
PERT 期望工期 Te: ${pertResult.criticalExpectedDuration.toFixed(2)}d, 方差: ${pertResult.criticalVariance.toFixed(2)}`;

    // Real Direct Browser Calling for GitHub / Netlify (Gemini / DeepSeek API)
    if (selectedModel === "gemini-3-flash") {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(trimmedKey)}`;
      
      const payload = {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `你是一位精通运筹学、网络计划技术、关键路径法 (CPM) 与工期成本优化的资深大模型专家。\n\n[项目当前状态背景]\n${contextPrompt}\n\n[用户指令]\n${userPrompt}`
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048,
        }
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `Gemini API 请求失败 (HTTP ${res.status}): 请检查 API-Key 是否有效。`);
      }

      const data = await res.json();
      const answer = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!answer) {
        throw new Error("Gemini 大模型未返回有效文本内容");
      }
      return answer;

    } else {
      const endpoint = `https://api.deepseek.com/chat/completions`;
      
      const payload = {
        model: "deepseek-chat",
        messages: [
          {
            role: "system",
            content: `你是一位精通运筹学、双/单代号网络图与工程进度优化的旗舰大模型顾问 (DeepSeek-V4-Pro)。\n背景数据：\n${contextPrompt}`
          },
          {
            role: "user",
            content: userPrompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2048
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${trimmedKey}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `DeepSeek API 请求失败 (HTTP ${res.status}): 请检查 DeepSeek API-Key 是否有效。`);
      }

      const data = await res.json();
      const answer = data.choices?.[0]?.message?.content;
      if (!answer) {
        throw new Error("DeepSeek 大模型未返回有效文本");
      }
      return answer;
    }
  };

  // Send Message in Q&A Chat
  const handleSendMessage = async () => {
    if (!inputQuestion.trim() || isGenerating) return;

    const userQ = inputQuestion.trim();
    setInputQuestion("");
    setErrorMessage(null);

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: "user",
      content: userQ,
      timestamp: new Date().toLocaleTimeString().slice(0, 5),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsGenerating(true);

    try {
      const answer = await callLLM(userQ);
      const botMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: "assistant",
        content: answer,
        timestamp: new Date().toLocaleTimeString().slice(0, 5),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setErrorMessage(err.message || "大模型请求发生错误");
      const errBotMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: "system",
        content: `❌ 请求失败: ${err.message || "请确认 API-Key 与网络连接"}`,
        timestamp: new Date().toLocaleTimeString().slice(0, 5),
      };
      setMessages((prev) => [...prev, errBotMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  // Execute Current Project Optimization or Re-generation
  const handleExecuteProjectOptimization = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    setOptimizedTasksPreview(null);

    let instruction = "";
    if (optimizeGoal === "crash") {
      instruction = `对当前项目进行【关键路径赶工压缩优化】：优先压缩位于关键路径上（当前关键路径: ${cpmResult.criticalPaths.map(p => p.join("->")).join(";")}）且工期较长或赶工潜力大的工序，目标是将总工期降低约 15%~25%，同时合理调整紧前关系，保证网络图不产生闭环(DAG)并维持各工序逻辑完整。`;
    } else if (optimizeGoal === "leveling") {
      instruction = `对当前项目进行【资源削峰与工序平滑优化】：合理利用非关键工序的总时差(TF)与自由时差(FF)，调整平行工序的工期与顺序，平滑每日资源需求峰值。`;
    } else {
      instruction = customOptimizePrompt.trim() 
        ? `根据用户定制需求重构并优化当前工程网络：${customOptimizePrompt}`
        : `请全面优化当前项目的工序层级分解结构，补全紧前依赖并生成均衡合理的工期分配。`;
    }

    const promptText = `请对以下当前工程项目进行运筹优化重构。
【当前已有工序列表】：
${JSON.stringify(tasks, null, 2)}

【优化目标要求】：
${instruction}

【输出规范】：
必须严格输出合法的 JSON 数组，不输出任何解释性文字或 markdown 标记。格式如下：
[
  {
    "id": "A",
    "name": "工序名称",
    "duration": 5,
    "predecessors": [],
    "optimistic": 4,
    "mostLikely": 5,
    "pessimistic": 8,
    "resourceDemand": 4
  }
]`;

    try {
      const answer = await callLLM(promptText, "你是一个专用于输出工程网络计划 JSON 优化结果的大模型引擎。只输出合法 JSON 数组。");
      const jsonMatch = answer.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error("大模型未能返回有效的工序 JSON 数组，请点击重试");
      }

      const parsed = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("解析工序数据为空");
      }

      setOptimizedTasksPreview(parsed);
    } catch (err: any) {
      setErrorMessage(err.message || "当前项目优化生成失败，请检查 API-Key 配置");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl max-w-4xl w-full h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden relative">
        
        {/* Modal Header */}
        <div className="p-3.5 px-4 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white shrink-0">
          
          {/* Title & Selected Model Info */}
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-500/50 flex items-center justify-center text-blue-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold tracking-tight">
                  大模型问答窗口与智能助手
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800 font-mono">
                  {selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                纯前端安全调用 · 适配 GitHub / Netlify 部署
              </p>
            </div>
          </div>

          {/* Right Header Actions: Settings Gear & Close */}
          <div className="flex items-center space-x-2">
            <button
              id="open-llm-settings-btn"
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                apiKey.trim()
                  ? "bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700 hover:text-white"
                  : "bg-amber-600 text-white border-amber-500 animate-pulse"
              }`}
              title="设置大模型与手工输入 API-Key"
            >
              <Settings className={`w-3.5 h-3.5 ${isSettingsOpen ? "rotate-90 text-amber-400" : ""}`} />
              <span className="hidden sm:inline">
                {apiKey.trim() ? "模型与 Key 设置" : "输入 API-Key (必填)"}
              </span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation: 精炼且明确的标题 */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 shrink-0">
          <button
            onClick={() => setActiveTab("qa")}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-all flex items-center space-x-1.5 ${
              activeTab === "qa"
                ? "border-blue-600 text-blue-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>大模型问答窗口</span>
          </button>
          
          <button
            onClick={() => setActiveTab("optimize")}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-all flex items-center space-x-1.5 ${
              activeTab === "optimize"
                ? "border-blue-600 text-blue-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>当前项目优化</span>
          </button>

          <button
            onClick={() => setActiveTab("diagnose")}
            className={`py-2.5 px-4 text-xs font-semibold border-b-2 transition-all flex items-center space-x-1.5 ${
              activeTab === "diagnose"
                ? "border-blue-600 text-blue-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span>运筹风险诊断</span>
          </button>
        </div>

        {/* SETTINGS OVERLAY MODAL */}
        {isSettingsOpen && (
          <div className="absolute top-14 left-0 right-0 z-40 bg-slate-900/98 text-white p-5 border-b border-slate-700 shadow-2xl animate-in slide-in-from-top-2 duration-150">
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center space-x-2">
                  <Key className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-bold">大模型参数与 API-Key 密钥配置</h4>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  收起面板 ✕
                </button>
              </div>

              {/* Model Choice: Gemini 3 Flash vs DeepSeek-V4-Pro */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1">
                  <span>选择大模型驱动引擎：</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setSelectedModel("gemini-3-flash")}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      selectedModel === "gemini-3-flash"
                        ? "bg-blue-900/40 border-blue-500 ring-1 ring-blue-400"
                        : "bg-slate-800/60 border-slate-700 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs text-white">Gemini 3 Flash</div>
                      {selectedModel === "gemini-3-flash" && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      谷歌新一代极速大模型，擅长复杂工程拓扑与 CPM 矩阵数学推导。
                    </p>
                  </div>

                  <div
                    onClick={() => setSelectedModel("deepseek-v4-pro")}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      selectedModel === "deepseek-v4-pro"
                        ? "bg-indigo-900/40 border-indigo-500 ring-1 ring-indigo-400"
                        : "bg-slate-800/60 border-slate-700 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-xs text-white">DeepSeek-V4-Pro</div>
                      {selectedModel === "deepseek-v4-pro" && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      深度求索旗舰大模型，擅长运筹学逻辑严谨推理与工期成本均衡优化。
                    </p>
                  </div>
                </div>
              </div>

              {/* API Key Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center space-x-1">
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>手工输入 {selectedModel === "gemini-3-flash" ? "Google Gemini" : "DeepSeek"} API-Key：</span>
                  </label>
                  <button
                    onClick={() => setIsApiKeyMasked(!isApiKeyMasked)}
                    className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center space-x-1"
                  >
                    {isApiKeyMasked ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{isApiKeyMasked ? "显示密钥" : "隐藏密钥"}</span>
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={isApiKeyMasked ? "password" : "text"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={
                      selectedModel === "gemini-3-flash"
                        ? "AIzaSy..."
                        : "sk-..."
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-emerald-400 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-slate-600"
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                  <span>🔒 密钥仅安全保存在本地浏览器 LocalStorage 中，支持直接部署在 GitHub / Netlify。</span>
                  {selectedModel === "gemini-3-flash" ? (
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-400 hover:underline"
                    >
                      获取免费 Gemini Key ↗
                    </a>
                  ) : (
                    <a
                      href="https://platform.deepseek.com/api_keys"
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-400 hover:underline"
                    >
                      获取 DeepSeek Key ↗
                    </a>
                  )}
                </div>
              </div>

              {/* Confirm Button */}
              <div className="flex justify-end pt-2">
                <button
                  id="confirm-llm-settings-btn"
                  onClick={handleSaveSettings}
                  disabled={!apiKey.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center space-x-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>确认大模型与保存 API-Key</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* API-Key Warning */}
        {!apiKey.trim() && (
          <div className="p-2.5 px-4 bg-amber-50 border-b border-amber-200 text-amber-800 text-xs flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>提醒：</strong>当前尚未配置 API-Key。请点击右上角齿轮手工输入 Key 后方可调用大模型。
              </span>
            </div>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-bold"
            >
              立即配置 Key
            </button>
          </div>
        )}

        {keySavedToast && (
          <div className="p-2 px-4 bg-emerald-600 text-white text-xs text-center font-bold animate-in fade-in shrink-0">
            ✓ 大模型与 API-Key 已成功确认并保存在浏览器中！
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: 大模型问答窗口 (Q&A Chat Interface) */}
        {/* ========================================================================= */}
        {activeTab === "qa" && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-50/50">
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-br-xs shadow-xs"
                        : msg.role === "system"
                        ? "bg-rose-50 text-rose-800 border border-rose-200"
                        : "bg-white text-slate-800 border border-slate-200/80 shadow-2xs rounded-bl-xs"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1 text-[10px] opacity-70 font-mono">
                      <span>
                        {msg.role === "user" ? "您 (工程经理)" : selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <div className="whitespace-pre-wrap font-sans">{msg.content}</div>
                  </div>
                </div>
              ))}

              {isGenerating && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 rounded-2xl p-3 text-xs text-slate-500 flex items-center space-x-2 shadow-2xs">
                    <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <span>{selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"} 正在推导中...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Prompt suggestions */}
            <div className="px-4 py-1.5 bg-slate-100/80 border-t border-slate-200 flex items-center space-x-1.5 overflow-x-auto text-[11px] shrink-0">
              <span className="text-slate-400 font-medium shrink-0">咨询建议：</span>
              {[
                "如何压缩关键路径工期并控制成本？",
                "总时差 TF=0 的工序风险管控措施",
                "PERT 计算的 95% 置信工期如何落地？",
              ].map((q, i) => (
                <button
                  key={i}
                  onClick={() => setInputQuestion(q)}
                  className="bg-white hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded border border-slate-300 shrink-0 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <div className="p-3 bg-white border-t border-slate-200 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center space-x-2"
              >
                <input
                  type="text"
                  value={inputQuestion}
                  onChange={(e) => setInputQuestion(e.target.value)}
                  placeholder={
                    apiKey.trim()
                      ? `基于当前工程网络向 ${selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"} 提问...`
                      : "请先点击右上角设置齿轮输入 API-Key..."
                  }
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={isGenerating || !inputQuestion.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs flex items-center space-x-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>发送</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: 当前项目优化 (Current Project Optimization & Re-generation) */}
        {/* ========================================================================= */}
        {activeTab === "optimize" && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200/80 text-xs text-blue-950 leading-relaxed flex items-start space-x-2.5">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong>当前项目运筹优化：</strong>大模型将基于当前项目的 <strong>{tasks.length} 项工序</strong> 与总工期 <strong>{cpmResult.projectDuration} 天</strong>，针对关键路径工期压缩、资源均衡或特定工期指标进行智能推导，输出并一键替换为优化后的全新工序矩阵。
              </div>
            </div>

            {/* Optimization Goals Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-900">选择优化推演目标：</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  onClick={() => setOptimizeGoal("crash")}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    optimizeGoal === "crash"
                      ? "bg-rose-50 border-rose-400 ring-1 ring-rose-400 text-rose-950"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center space-x-1.5 font-bold text-xs mb-1">
                    <TrendingDown className="w-4 h-4 text-rose-600" />
                    <span>关键路径赶工压缩</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    针对关键路径上高耗时工序进行赶工压缩，缩减总工期 15%~25%。
                  </p>
                </div>

                <div
                  onClick={() => setOptimizeGoal("leveling")}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    optimizeGoal === "leveling"
                      ? "bg-blue-50 border-blue-400 ring-1 ring-blue-400 text-blue-950"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center space-x-1.5 font-bold text-xs mb-1">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span>资源均衡与时差利用</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    利用非关键工序时差平滑资源峰值，避免多项高耗能工序并行冲突。
                  </p>
                </div>

                <div
                  onClick={() => setOptimizeGoal("rebuild")}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    optimizeGoal === "rebuild"
                      ? "bg-purple-50 border-purple-400 ring-1 ring-purple-400 text-purple-950"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center space-x-1.5 font-bold text-xs mb-1">
                    <Shuffle className="w-4 h-4 text-purple-600" />
                    <span>自定义定制优化需求</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    输入特定要求（如：工期限制在40天内，新增质检工序等）。
                  </p>
                </div>
              </div>
            </div>

            {/* Custom Prompt Box if Rebuild or Additional Instructions */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 flex items-center justify-between">
                <span>补充或定制优化说明 (选填)：</span>
                <span className="text-[11px] text-slate-500 font-normal">
                  当前调用: {selectedModel === "gemini-3-flash" ? "Gemini 3 Flash" : "DeepSeek-V4-Pro"}
                </span>
              </label>
              <textarea
                value={customOptimizePrompt}
                onChange={(e) => setCustomOptimizePrompt(e.target.value)}
                placeholder="例如：请将关键路径上的主体结构施工时间压缩3天，并增加一项安全验收工序..."
                rows={3}
                className="w-full p-3 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-between items-center pt-1">
              <div className="text-[11px] text-slate-500">
                推演完成后可一键将优化矩阵载入到拓扑图与甘特图中
              </div>
              <button
                onClick={handleExecuteProjectOptimization}
                disabled={isGenerating}
                className="inline-flex items-center space-x-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{isGenerating ? "大模型正在运筹推演中..." : "启动当前项目优化推演"}</span>
              </button>
            </div>

            {/* Preview Optimized Tasks */}
            {optimizedTasksPreview && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-700 flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>优化方案推演成功：共包含 {optimizedTasksPreview.length} 项工序</span>
                  </span>
                  <button
                    onClick={() => {
                      onApplyGeneratedTasks(optimizedTasksPreview);
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center space-x-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>应用该优化方案 (载入沙盒与甘特图)</span>
                  </button>
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 font-medium">
                      <tr>
                        <th className="py-1.5 px-2.5">ID</th>
                        <th className="py-1.5 px-2.5">工序名称</th>
                        <th className="py-1.5 px-2.5 text-center">优化后工期(天)</th>
                        <th className="py-1.5 px-2.5">紧前工序</th>
                        <th className="py-1.5 px-2.5 text-center">资源需求</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {optimizedTasksPreview.map((t) => (
                        <tr key={t.id}>
                          <td className="py-1.5 px-2.5 font-bold text-slate-900">{t.id}</td>
                          <td className="py-1.5 px-2.5 font-sans">{t.name}</td>
                          <td className="py-1.5 px-2.5 text-center text-blue-600 font-bold">{t.duration}</td>
                          <td className="py-1.5 px-2.5 text-slate-500">
                            {(t.predecessors || []).join(", ") || "-"}
                          </td>
                          <td className="py-1.5 px-2.5 text-center">{t.resourceDemand || 3}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: 运筹风险一键诊断 */}
        {/* ========================================================================= */}
        {activeTab === "diagnose" && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200/80 text-xs text-blue-950 leading-relaxed">
              <strong>诊断分析范围：</strong>模型将对当前 <strong>{tasks.length} 项工序</strong>、
              计算总工期 <strong>{cpmResult.projectDuration} 天</strong>、
              关键路径 <strong>{cpmResult.criticalPaths.length} 条</strong> 以及 PERT 标准差 (±
              {pertResult.criticalStdDev.toFixed(1)}d) 进行运筹学分析，排查逻辑冗余、断路、赶工瓶颈及资源冲突。
            </div>

            <div className="text-center py-6">
              <button
                onClick={async () => {
                  setIsGenerating(true);
                  setErrorMessage(null);
                  try {
                    const prompt = "请全面诊断当前工程网络计划的潜在延误风险、关键路径敏感度、赶工压缩方案与资源负荷均衡建议。";
                    const answer = await callLLM(prompt);
                    setActiveTab("qa");
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: String(Date.now()),
                        role: "user",
                        content: prompt,
                        timestamp: new Date().toLocaleTimeString().slice(0, 5),
                      },
                      {
                        id: String(Date.now() + 1),
                        role: "assistant",
                        content: answer,
                        timestamp: new Date().toLocaleTimeString().slice(0, 5),
                      }
                    ]);
                  } catch (err: any) {
                    setErrorMessage(err.message);
                  } finally {
                    setIsGenerating(false);
                  }
                }}
                disabled={isGenerating}
                className="inline-flex items-center space-x-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all hover:shadow-lg"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>{isGenerating ? "大模型正在深度推导中..." : "启动 AI 智能运筹诊断"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Error message banner */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border-t border-rose-200 text-rose-700 text-xs flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold"
            >
              检查 Key
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
