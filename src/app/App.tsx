import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  Plus, MessageSquare, Trash2, Pencil, Settings, PanelLeft, PanelRight,
  Send, Hexagon, Globe, X, Moon, Sun, Search, BookOpen, Lightbulb,
  CheckCircle2, Circle, Pin, PinOff, Bot, User, Loader2, Sparkles,
  Square, Mic, Image as ImageIcon, MessageCircle, ChevronDown, BarChart2,
  Map, FileText, Star, RefreshCw, Eye, EyeOff, Cpu, Cloud, Zap,
  Thermometer, Brain, CheckCheck, AlertCircle, ChevronRight, Server,
} from "lucide-react";

// ─── Provider / model catalogue ───────────────────────────────────────────────

type ProviderTier = "local" | "cloud";

interface Provider {
  id: string;
  label: string;
  tier: ProviderTier;
  icon: string;
  description: string;
  needsKey: boolean;
  keyLabel?: string;
  keyPlaceholder?: string;
  defaultUrl?: string;
  urlEditable?: boolean;
  models: { id: string; label: string; tags?: string[] }[];
}

const PROVIDERS: Provider[] = [
  {
    id: "ollama",
    label: "Ollama",
    tier: "local",
    icon: "🦙",
    description: "Run any model locally via Ollama",
    needsKey: false,
    defaultUrl: "http://localhost:11434",
    urlEditable: true,
    models: [
      { id: "llama3.2:3b", label: "Llama 3.2 3B", tags: ["fast"] },
      { id: "llama3.1:8b", label: "Llama 3.1 8B" },
      { id: "llama3.1:70b", label: "Llama 3.1 70B", tags: ["large"] },
      { id: "qwen2.5:7b", label: "Qwen 2.5 7B", tags: ["tools"] },
      { id: "qwen2.5:32b", label: "Qwen 2.5 32B", tags: ["large", "tools"] },
      { id: "mistral:7b", label: "Mistral 7B" },
      { id: "deepseek-r1:8b", label: "DeepSeek-R1 8B", tags: ["reasoning"] },
      { id: "phi4:14b", label: "Phi-4 14B", tags: ["fast"] },
    ],
  },
  {
    id: "mlx",
    label: "MLX-LM",
    tier: "local",
    icon: "",
    description: "Apple Silicon — runs models via mlx-lm server",
    needsKey: false,
    defaultUrl: "http://localhost:8080",
    urlEditable: true,
    models: [
      { id: "mlx-community/Llama-3.2-3B-Instruct-4bit", label: "Llama 3.2 3B (4-bit)", tags: ["fast"] },
      { id: "mlx-community/Qwen2.5-7B-Instruct-4bit", label: "Qwen 2.5 7B (4-bit)" },
      { id: "mlx-community/Mistral-7B-Instruct-v0.3-4bit", label: "Mistral 7B (4-bit)" },
      { id: "mlx-community/DeepSeek-R1-Distill-Qwen-7B-4bit", label: "DeepSeek-R1 7B (4-bit)", tags: ["reasoning"] },
      { id: "mlx-community/Phi-4-4bit", label: "Phi-4 (4-bit)" },
    ],
  },
  {
    id: "llamacpp",
    label: "llama.cpp",
    tier: "local",
    icon: "🔧",
    description: "llama.cpp server (openai-compatible)",
    needsKey: false,
    defaultUrl: "http://localhost:8080",
    urlEditable: true,
    models: [
      { id: "default", label: "Loaded model (auto-detect)" },
    ],
  },
  {
    id: "lmstudio",
    label: "LM Studio",
    tier: "local",
    icon: "🖥️",
    description: "LM Studio local server",
    needsKey: false,
    defaultUrl: "http://localhost:1234",
    urlEditable: true,
    models: [
      { id: "default", label: "Active model in LM Studio" },
    ],
  },
  {
    id: "ollama-cloud",
    label: "Ollama Cloud",
    tier: "cloud",
    icon: "🦙",
    description: "Ollama-hosted cloud inference",
    needsKey: true,
    keyLabel: "API Key",
    keyPlaceholder: "ollama_...",
    defaultUrl: "https://api.ollama.com",
    models: [
      { id: "llama3.1:8b", label: "Llama 3.1 8B" },
      { id: "llama3.1:70b", label: "Llama 3.1 70B", tags: ["large"] },
      { id: "qwen2.5:32b", label: "Qwen 2.5 32B", tags: ["tools"] },
    ],
  },
  {
    id: "anthropic",
    label: "Anthropic",
    tier: "cloud",
    icon: "◆",
    description: "Claude models via Anthropic API",
    needsKey: true,
    keyLabel: "API Key",
    keyPlaceholder: "sk-ant-...",
    models: [
      { id: "claude-opus-4-5", label: "Claude Opus 4.5", tags: ["large", "reasoning"] },
      { id: "claude-sonnet-4-5", label: "Claude Sonnet 4.5", tags: ["balanced"] },
      { id: "claude-haiku-4-5", label: "Claude Haiku 4.5", tags: ["fast"] },
      { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
      { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku", tags: ["fast"] },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    tier: "cloud",
    icon: "⬡",
    description: "GPT-4o, o3, and more via OpenAI API",
    needsKey: true,
    keyLabel: "API Key",
    keyPlaceholder: "sk-...",
    models: [
      { id: "gpt-4o", label: "GPT-4o", tags: ["balanced"] },
      { id: "gpt-4o-mini", label: "GPT-4o mini", tags: ["fast"] },
      { id: "o3", label: "o3", tags: ["reasoning", "large"] },
      { id: "o3-mini", label: "o3 mini", tags: ["reasoning"] },
      { id: "o1", label: "o1", tags: ["reasoning"] },
      { id: "o1-mini", label: "o1 mini", tags: ["reasoning", "fast"] },
    ],
  },
  {
    id: "cohere",
    label: "Cohere",
    tier: "cloud",
    icon: "◎",
    description: "Command R models via Cohere API",
    needsKey: true,
    keyLabel: "API Key",
    keyPlaceholder: "...",
    models: [
      { id: "command-r-plus-08-2024", label: "Command R+ (Aug 2024)", tags: ["large", "tools"] },
      { id: "command-r-08-2024", label: "Command R (Aug 2024)", tags: ["tools"] },
      { id: "command-r7b-12-2024", label: "Command R7B", tags: ["fast"] },
    ],
  },
  {
    id: "mistral",
    label: "Mistral AI",
    tier: "cloud",
    icon: "𝙼",
    description: "Mistral, Codestral, and more",
    needsKey: true,
    keyLabel: "API Key",
    keyPlaceholder: "...",
    models: [
      { id: "mistral-large-latest", label: "Mistral Large", tags: ["large"] },
      { id: "mistral-small-latest", label: "Mistral Small", tags: ["fast"] },
      { id: "codestral-latest", label: "Codestral", tags: ["code"] },
      { id: "mistral-nemo", label: "Mistral Nemo", tags: ["fast"] },
    ],
  },
  {
    id: "xai",
    label: "xAI",
    tier: "cloud",
    icon: "𝕏",
    description: "Grok models via xAI API",
    needsKey: true,
    keyLabel: "API Key",
    keyPlaceholder: "xai-...",
    models: [
      { id: "grok-3", label: "Grok 3", tags: ["large"] },
      { id: "grok-3-mini", label: "Grok 3 Mini", tags: ["fast", "reasoning"] },
      { id: "grok-2-1212", label: "Grok 2", tags: ["balanced"] },
    ],
  },
];

const TAG_STYLES: Record<string, string> = {
  fast: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  large: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  reasoning: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  tools: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  balanced: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  code: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
};

// ─── Persistent settings store ────────────────────────────────────────────────

const LS_KEY = "geepers-settings-v1";

interface AppSettings {
  providerId: string;
  modelId: string;
  serverUrl: string;
  apiKeys: Record<string, string>; // provider id → key
  temperature: number;
  maxTokens: number;
  enableTools: boolean;
  enableThinking: boolean;
  streamResponses: boolean;
  enableSmartRouting: boolean;
  systemPrompt: string;
  sttProvider: string;
  darkMode: boolean;
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...defaultSettings(), ...JSON.parse(raw) };
  } catch {}
  return defaultSettings();
}

function defaultSettings(): AppSettings {
  return {
    providerId: "anthropic",
    modelId: "claude-sonnet-4-5",
    serverUrl: "",
    apiKeys: {},
    temperature: 0.7,
    maxTokens: 4096,
    enableTools: true,
    enableThinking: true,
    streamResponses: true,
    enableSmartRouting: false,
    systemPrompt: "",
    sttProvider: "browser",
    darkMode: false,
  };
}

function saveSettings(s: AppSettings) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch {}
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "user" | "assistant" | "tool";
type ViewMode = "chat" | "grid";
type ConnStatus = "connected" | "disconnected" | "testing";

interface Message {
  id: string;
  role: Role;
  content: string;
  toolName?: string;
  toolDetail?: string;
  thinking?: string;
  timestamp: number;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  viewMode: ViewMode;
  updatedAt: number;
}

// ─── Sample data ──────────────────────────────────────────────────────────────

const SAMPLE_MESSAGES: Message[] = [
  { id: "1", role: "user", content: "What are the main differences between WebSockets and Server-Sent Events?", timestamp: Date.now() - 120000 },
  { id: "t1", role: "tool", toolName: "web_search", content: "", toolDetail: "3 sources · developer.mozilla.org, stackoverflow.com, ietf.org", timestamp: Date.now() - 115000 },
  {
    id: "2", role: "assistant",
    thinking: "The user is asking about a technical comparison. I should cover bidirectionality, protocol, reconnection, and use cases.",
    content: "Great question! Here's a quick breakdown:\n\n**WebSockets**\n- Full-duplex: both client and server can send messages freely\n- Requires a protocol upgrade handshake (HTTP → WS)\n- You manage reconnection yourself\n- Best for: real-time chat, collaborative tools, live games\n\n**Server-Sent Events (SSE)**\n- One-directional: server → client only\n- Built on regular HTTP — no protocol upgrade needed\n- Automatic reconnection built in\n- Best for: live feeds, notifications, streaming AI responses\n\nFor a streaming AI assistant, SSE is the obvious pick.",
    timestamp: Date.now() - 110000,
  },
  { id: "3", role: "user", content: "Show me a minimal SSE server in Node.js", timestamp: Date.now() - 60000 },
  {
    id: "4", role: "assistant",
    content: "Here's a minimal SSE server:\n\n```js\nimport http from 'http';\n\nhttp.createServer((req, res) => {\n  if (req.url !== '/events') return res.end();\n\n  res.writeHead(200, {\n    'Content-Type': 'text/event-stream',\n    'Cache-Control': 'no-cache',\n    'Connection': 'keep-alive',\n  });\n\n  const send = (data) =>\n    res.write(`data: ${JSON.stringify(data)}\\n\\n`);\n\n  const iv = setInterval(() =>\n    send({ time: Date.now() }), 1000);\n\n  req.on('close', () => clearInterval(iv));\n}).listen(3000);\n```\n\nOn the client: `new EventSource('/events')` — the browser handles reconnection automatically.",
    timestamp: Date.now() - 55000,
  },
];

const INIT_CONVERSATIONS: Conversation[] = [
  { id: "c1", title: "WebSockets vs SSE", messages: SAMPLE_MESSAGES, viewMode: "chat", updatedAt: Date.now() - 55000 },
  { id: "c2", title: "Rust async patterns", messages: [], viewMode: "chat", updatedAt: Date.now() - 3600000 },
  { id: "c3", title: "Kyoto weekend trip plan", messages: [], viewMode: "chat", updatedAt: Date.now() - 86400000 },
];

const SUGGESTIONS = [
  { icon: Globe, bg: "bg-blue-50", ic: "text-blue-500", label: "Look something up", prompt: "What's the latest on Starship's orbital flight tests?" },
  { icon: Search, bg: "bg-violet-50", ic: "text-violet-500", label: "Research a topic", prompt: "Explain the CAP theorem and when to apply it" },
  { icon: BookOpen, bg: "bg-emerald-50", ic: "text-emerald-500", label: "Summarize something", prompt: "Summarize the key ideas from Thinking Fast and Slow" },
  { icon: Lightbulb, bg: "bg-amber-50", ic: "text-amber-500", label: "Generate ideas", prompt: "5 side project ideas for a developer who loves Rust" },
];

const REF_ITEMS = [
  { id: "r1", title: "MDN: Server-Sent Events", source: "developer.mozilla.org", excerpt: "Server-sent events (SSE) is a server push technology enabling a client to receive automatic updates from a server via an HTTP connection.", pinned: true },
  { id: "r2", title: "WebSocket API — MDN", source: "developer.mozilla.org", excerpt: "The WebSocket API makes it possible to open a two-way interactive communication session between the user's browser and a server.", pinned: false },
  { id: "r3", title: "RFC 6455: The WebSocket Protocol", source: "ietf.org", excerpt: "The WebSocket Protocol enables two-way communication between a client running untrusted code and a remote host that has opted-in.", pinned: false },
];

const HEX_NODES = [
  { q: 0, r: 0, text: "SSE vs WebSockets", type: "root", color: "primary" },
  { q: 1, r: -1, text: "Reconnection", type: "branch", color: "blue" },
  { q: 1, r: 0, text: "Protocol overhead", type: "branch", color: "violet" },
  { q: 0, r: 1, text: "Use cases", type: "branch", color: "emerald" },
  { q: -1, r: 1, text: "Browser support", type: "branch", color: "amber" },
  { q: -1, r: 0, text: "Security", type: "branch", color: "rose" },
  { q: 0, r: -1, text: "Scalability", type: "branch", color: "indigo" },
  { q: 2, r: -1, text: "Auto-retry", type: "leaf", color: "blue" },
  { q: 2, r: -2, text: "Last-Event-ID", type: "leaf", color: "blue" },
  { q: 0, r: 2, text: "Live dashboards", type: "leaf", color: "emerald" },
  { q: 1, r: 1, text: "AI streaming", type: "leaf", color: "emerald" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function cn(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

function formatAge(ts: number) {
  const d = Math.floor((Date.now() - ts) / 86400000);
  if (d === 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function parseBlocks(content: string) {
  const blocks: { type: "text" | "code"; lang?: string; content: string }[] = [];
  const re = /```(\w*)\n([\s\S]*?)```/g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    if (m.index > last) blocks.push({ type: "text", content: content.slice(last, m.index) });
    blocks.push({ type: "code", lang: m[1] || "text", content: m[2].trimEnd() });
    last = m.index + m[0].length;
  }
  if (last < content.length) blocks.push({ type: "text", content: content.slice(last) });
  return blocks;
}

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*")) return <em key={i}>{p.slice(1, -1)}</em>;
    return <span key={i}>{p}</span>;
  });
}

function renderTextBlock(text: string) {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("### ")) return <h3 key={i} className="font-bold text-base mt-3 mb-1">{renderInline(line.slice(4))}</h3>;
    if (line.startsWith("## ")) return <h2 key={i} className="font-bold text-lg mt-4 mb-1">{renderInline(line.slice(3))}</h2>;
    if (line.startsWith("- ") || line.startsWith("• ")) return <li key={i} className="ml-5 list-disc leading-relaxed mb-0.5">{renderInline(line.slice(2))}</li>;
    if (line.trim() === "") return <div key={i} className="h-2" />;
    return <p key={i} className="leading-relaxed mb-0.5">{renderInline(line)}</p>;
  });
}

// ─── Hex geometry ─────────────────────────────────────────────────────────────

const HEX_SIZE = 52;
const HEX_H = HEX_SIZE * Math.sqrt(3);
function hexToPixel(q: number, r: number) { return { x: HEX_SIZE * 1.5 * q, y: HEX_H * (r + q * 0.5) }; }
function hexPath(cx: number, cy: number, sz: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${cx + sz * Math.cos(a)},${cy + sz * Math.sin(a)}`;
  }).join(" L ");
}
const HEX_COLORS: Record<string, { fill: string; stroke: string; text: string }> = {
  primary: { fill: "oklch(0.65 0.18 35 / 0.15)", stroke: "oklch(0.65 0.18 35)", text: "oklch(0.45 0.15 35)" },
  blue:    { fill: "oklch(0.6 0.15 240 / 0.12)", stroke: "oklch(0.55 0.15 240)", text: "oklch(0.4 0.15 240)" },
  violet:  { fill: "oklch(0.55 0.18 280 / 0.12)", stroke: "oklch(0.5 0.18 280)", text: "oklch(0.4 0.18 280)" },
  emerald: { fill: "oklch(0.6 0.15 150 / 0.12)", stroke: "oklch(0.5 0.15 150)", text: "oklch(0.38 0.15 150)" },
  amber:   { fill: "oklch(0.7 0.15 70 / 0.15)", stroke: "oklch(0.6 0.18 60)", text: "oklch(0.45 0.15 60)" },
  rose:    { fill: "oklch(0.6 0.18 10 / 0.12)", stroke: "oklch(0.55 0.18 10)", text: "oklch(0.42 0.18 10)" },
  indigo:  { fill: "oklch(0.55 0.18 260 / 0.12)", stroke: "oklch(0.5 0.18 260)", text: "oklch(0.4 0.18 260)" },
};

// ─── Subcomponents ────────────────────────────────────────────────────────────

function Toggle({ value, onToggle }: { value: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={cn("relative rounded-full transition-colors shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/40", value ? "bg-primary" : "bg-border")}
      style={{ width: 40, height: 22 }}
      role="switch"
      aria-checked={value}
    >
      <span
        className="absolute top-0.5 left-0.5 rounded-full bg-white shadow-sm transition-transform"
        style={{ width: 18, height: 18, transform: value ? "translateX(18px)" : "translateX(0)" }}
      />
    </button>
  );
}

function ApiKeyInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "Paste API key…"}
        className="w-full rounded-xl border border-border bg-background px-3 py-2 pr-9 text-sm font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-muted-foreground transition-colors"
        tabIndex={-1}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function ConnBadge({ status }: { status: ConnStatus }) {
  if (status === "connected") return (
    <span className="flex items-center gap-1 text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />Connected
    </span>
  );
  if (status === "testing") return (
    <span className="flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
      <Loader2 className="w-3 h-3 animate-spin" />Testing…
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-[10px] text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full font-medium">
      <AlertCircle className="w-3 h-3" />Disconnected
    </span>
  );
}

// ─── Settings Panel ───────────────────────────────────────────────────────────

function SettingsPanel({
  settings,
  onUpdate,
  onClose,
}: {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"provider" | "options" | "voice">("provider");
  const [connStatus, setConnStatus] = useState<ConnStatus>("disconnected");
  const [customModel, setCustomModel] = useState("");

  const provider = PROVIDERS.find((p) => p.id === settings.providerId) ?? PROVIDERS[0];
  const apiKey = settings.apiKeys[settings.providerId] ?? "";

  const setKey = (key: string) => {
    onUpdate({ apiKeys: { ...settings.apiKeys, [settings.providerId]: key } });
  };

  const testConnection = () => {
    setConnStatus("testing");
    setTimeout(() => {
      const key = settings.apiKeys[settings.providerId] ?? "";
      setConnStatus(provider.needsKey && !key ? "disconnected" : "connected");
    }, 1200);
  };

  const localProviders = PROVIDERS.filter((p) => p.tier === "local");
  const cloudProviders = PROVIDERS.filter((p) => p.tier === "cloud");

  const serverUrl = settings.serverUrl || provider.defaultUrl || "";

  return (
    <div className="h-full flex flex-col bg-card border-l border-border w-[340px] shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
        <h3 className="text-sm font-semibold">Settings</h3>
        <button onClick={onClose} className="h-7 w-7 rounded-full hover:bg-accent flex items-center justify-center transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border shrink-0">
        {(["provider", "options", "voice"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 py-2 text-xs font-medium transition-colors capitalize",
              tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "none" }}>

        {/* ── Provider tab ── */}
        {tab === "provider" && (
          <div className="p-4 space-y-5">
            {/* Local */}
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Cpu className="w-3 h-3" /> Local
              </p>
              <div className="space-y-1.5">
                {localProviders.map((p) => (
                  <ProviderCard
                    key={p.id}
                    provider={p}
                    selected={settings.providerId === p.id}
                    onSelect={() => {
                      onUpdate({ providerId: p.id, modelId: p.models[0].id, serverUrl: p.defaultUrl ?? "" });
                      setConnStatus("disconnected");
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Cloud */}
            <div>
              <p className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Cloud className="w-3 h-3" /> Cloud
              </p>
              <div className="space-y-1.5">
                {cloudProviders.map((p) => (
                  <ProviderCard
                    key={p.id}
                    provider={p}
                    selected={settings.providerId === p.id}
                    hasKey={!!(settings.apiKeys[p.id])}
                    onSelect={() => {
                      onUpdate({ providerId: p.id, modelId: p.models[0].id, serverUrl: "" });
                      setConnStatus("disconnected");
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Selected provider config */}
            <div className="border border-border rounded-2xl overflow-hidden">
              <div className="px-3 py-2 bg-muted/40 border-b border-border flex items-center gap-2">
                <span className="text-base">{provider.icon}</span>
                <span className="text-sm font-semibold">{provider.label}</span>
                <div className="ml-auto"><ConnBadge status={connStatus} /></div>
              </div>

              <div className="p-3 space-y-3">
                {/* Server URL — local providers */}
                {provider.urlEditable && (
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">Server URL</label>
                    <input
                      value={serverUrl}
                      onChange={(e) => onUpdate({ serverUrl: e.target.value })}
                      placeholder={provider.defaultUrl}
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                )}

                {/* API key — cloud providers */}
                {provider.needsKey && (
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">{provider.keyLabel ?? "API Key"}</label>
                    <ApiKeyInput value={apiKey} onChange={setKey} placeholder={provider.keyPlaceholder} />
                    {apiKey && (
                      <p className="text-[10px] text-emerald-600 mt-1 flex items-center gap-1">
                        <CheckCheck className="w-3 h-3" /> Key saved locally
                      </p>
                    )}
                  </div>
                )}

                {/* Model picker */}
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Model</label>
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5" style={{ scrollbarWidth: "thin" }}>
                    {provider.models.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => onUpdate({ modelId: m.id })}
                        className={cn(
                          "w-full flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left transition-all text-sm",
                          settings.modelId === m.id
                            ? "border-primary/40 bg-primary/8 text-foreground"
                            : "border-transparent hover:border-border hover:bg-muted/50"
                        )}
                      >
                        <div className="flex-1 min-w-0">
                          <p className={cn("text-xs font-medium truncate", settings.modelId === m.id && "text-primary")}>{m.label}</p>
                        </div>
                        {m.tags?.map((tag) => (
                          <span key={tag} className={cn("text-[9px] px-1.5 py-0.5 rounded-full shrink-0", TAG_STYLES[tag] ?? "bg-muted text-muted-foreground")}>
                            {tag}
                          </span>
                        ))}
                        {settings.modelId === m.id && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
                      </button>
                    ))}
                    {/* Custom model name */}
                    <div className="flex gap-1.5 mt-1 pt-1 border-t border-border/50">
                      <input
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        placeholder="Custom model name…"
                        className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                      <button
                        onClick={() => { if (customModel.trim()) { onUpdate({ modelId: customModel.trim() }); setCustomModel(""); } }}
                        className="px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
                      >
                        Use
                      </button>
                    </div>
                  </div>
                </div>

                {/* Test connection */}
                <button
                  onClick={testConnection}
                  disabled={connStatus === "testing"}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-border bg-background hover:bg-accent text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={cn("w-3.5 h-3.5", connStatus === "testing" && "animate-spin")} />
                  {connStatus === "testing" ? "Testing…" : "Test connection"}
                </button>
              </div>
            </div>

            {/* System prompt */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">System prompt</label>
              <textarea
                rows={4}
                value={settings.systemPrompt}
                onChange={(e) => onUpdate({ systemPrompt: e.target.value })}
                placeholder="Add custom instructions for the assistant…"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
              />
            </div>
          </div>
        )}

        {/* ── Options tab ── */}
        {tab === "options" && (
          <div className="p-4 space-y-5">
            <Section title="Generation" icon={<Thermometer className="w-4 h-4 text-primary" />}>
              <SliderRow
                label="Temperature"
                value={settings.temperature}
                min={0} max={2} step={0.1}
                format={(v) => v.toFixed(1)}
                hint={["Precise", "Creative"]}
                onChange={(v) => onUpdate({ temperature: v })}
              />
              <SliderRow
                label="Max tokens"
                value={settings.maxTokens}
                min={256} max={16384} step={256}
                format={(v) => v.toLocaleString()}
                hint={["Short", "Long"]}
                onChange={(v) => onUpdate({ maxTokens: v })}
              />
            </Section>

            <div className="border-t border-border" />

            <Section title="Features" icon={<Zap className="w-4 h-4 text-primary" />}>
              {[
                { key: "enableTools", label: "Tool use", hint: "Weather, search, Wikipedia, etc." },
                { key: "enableThinking", label: "Show thinking", hint: "Display extended reasoning blocks" },
                { key: "streamResponses", label: "Streaming", hint: "Show tokens as they generate" },
                { key: "enableSmartRouting", label: "Smart routing", hint: "Auto-pick best model per query" },
              ].map(({ key, label, hint }) => (
                <div key={key} className="flex items-start justify-between gap-4 py-1">
                  <div>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground/60 mt-0.5">{hint}</p>
                  </div>
                  <Toggle
                    value={settings[key as keyof AppSettings] as boolean}
                    onToggle={() => onUpdate({ [key]: !settings[key as keyof AppSettings] })}
                  />
                </div>
              ))}
            </Section>

            <div className="border-t border-border" />

            <Section title="Background model" icon={<Brain className="w-4 h-4 text-muted-foreground" />}>
              <p className="text-xs text-muted-foreground/60 -mt-1 mb-2">Small model for titles and summaries</p>
              <input
                placeholder="Small model name (optional)"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </Section>
          </div>
        )}

        {/* ── Voice tab ── */}
        {tab === "voice" && (
          <div className="p-4 space-y-4">
            <Section title="Speech-to-text" icon={<Mic className="w-4 h-4 text-primary" />}>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Provider</label>
                <select
                  value={settings.sttProvider}
                  onChange={(e) => onUpdate({ sttProvider: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="browser">Browser (built-in)</option>
                  <option value="whisper">Whisper (server-side)</option>
                  <option value="openai-whisper">OpenAI Whisper API</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Language (BCP-47)</label>
                <input
                  defaultValue="en-US"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </Section>

            <div className="border-t border-border" />

            <Section title="Text-to-speech" icon={<Sparkles className="w-4 h-4 text-primary" />}>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Provider</label>
                <select
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option>Browser (built-in)</option>
                  <option>OpenAI TTS</option>
                  <option>ElevenLabs</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Voice name</label>
                <input
                  placeholder="nova / alloy / shimmer / voice-id"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <p className="text-[10px] text-muted-foreground/50 mt-1">OpenAI: nova, alloy, echo, fable, onyx, shimmer. Any ElevenLabs voice ID works too.</p>
              </div>
              <div className="flex items-start justify-between gap-4 py-1">
                <div>
                  <p className="text-sm font-medium">Auto-speak replies</p>
                  <p className="text-xs text-muted-foreground/60 mt-0.5">Read responses aloud when they finish</p>
                </div>
                <Toggle value={false} onToggle={() => {}} />
              </div>
            </Section>
          </div>
        )}
      </div>
    </div>
  );
}

function ProviderCard({ provider, selected, hasKey, onSelect }: { provider: Provider; selected: boolean; hasKey?: boolean; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all",
        selected ? "border-primary/40 bg-primary/8" : "border-border/50 hover:border-primary/20 hover:bg-muted/50"
      )}
    >
      <span className="text-lg w-6 text-center shrink-0 leading-none">{provider.icon}</span>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold", selected && "text-primary")}>{provider.label}</p>
        <p className="text-xs text-muted-foreground/60 truncate">{provider.description}</p>
      </div>
      {provider.needsKey && (
        <span className={cn("text-[9px] px-1.5 py-0.5 rounded-full shrink-0 font-medium", hasKey ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground/60")}>
          {hasKey ? "Key set" : "Needs key"}
        </span>
      )}
      {selected && <div className="w-2 h-2 rounded-full bg-primary shrink-0" />}
    </button>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {icon}
        <h4 className="text-sm font-semibold">{title}</h4>
      </div>
      {children}
    </div>
  );
}

function SliderRow({ label, value, min, max, step, format, hint, onChange }: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; hint: [string, string]; onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span className="text-xs font-mono bg-muted px-2 py-0.5 rounded text-muted-foreground">{format(value)}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary cursor-pointer"
      />
      <div className="flex justify-between text-[10px] text-muted-foreground/40 mt-0.5">
        <span>{hint[0]}</span><span>{hint[1]}</span>
      </div>
    </div>
  );
}

// ─── Chat message components ──────────────────────────────────────────────────

function ToolCard({ msg }: { msg: Message }) {
  return (
    <div className="mx-4 sm:mx-6 my-1 flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-muted/40 w-fit text-xs text-muted-foreground">
      <Globe className="w-3.5 h-3.5 text-muted-foreground/50" />
      <span className="font-medium capitalize">{(msg.toolName ?? "").replace(/_/g, " ")}</span>
      {msg.toolDetail && <><span className="text-muted-foreground/30">·</span><span className="text-muted-foreground/60">{msg.toolDetail}</span></>}
    </div>
  );
}

function ThinkingBlock({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-2 text-xs border border-border/60 rounded-xl overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-2 px-3 py-2 bg-muted/40 hover:bg-muted/70 transition-colors text-muted-foreground">
        <Sparkles className="w-3.5 h-3.5 text-primary/60" />
        <span className="font-medium">Thinking</span>
        <ChevronDown className={cn("w-3.5 h-3.5 ml-auto transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="px-3 py-2 text-muted-foreground/70 leading-relaxed bg-muted/20 border-t border-border/60 whitespace-pre-wrap">{text}</div>}
    </div>
  );
}

function CodeBlock({ lang, content }: { lang: string; content: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="my-2 rounded-xl overflow-hidden border border-border/60 text-xs font-mono">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[oklch(0.18_0.01_260)] text-[oklch(0.65_0.01_80)]">
        <span>{lang || "code"}</span>
        <button onClick={() => { navigator.clipboard.writeText(content).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="hover:text-white transition-colors">{copied ? "Copied!" : "Copy"}</button>
      </div>
      <pre className="overflow-x-auto p-3 bg-[oklch(0.14_0.01_260)] text-[oklch(0.88_0.005_80)] leading-relaxed">{content}</pre>
    </div>
  );
}

function AssistantMessage({ msg }: { msg: Message }) {
  const blocks = parseBlocks(msg.content);
  return (
    <div className="flex gap-3 px-4 sm:px-6 py-2">
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center shrink-0 shadow-sm mt-0.5">
        <Bot className="w-3.5 h-3.5 text-white" />
      </div>
      <div className="flex-1 min-w-0 text-sm">
        {msg.thinking && <ThinkingBlock text={msg.thinking} />}
        {blocks.map((b, i) => b.type === "code" ? <CodeBlock key={i} lang={b.lang ?? ""} content={b.content} /> : <div key={i}>{renderTextBlock(b.content)}</div>)}
      </div>
    </div>
  );
}

function UserMessage({ msg }: { msg: Message }) {
  return (
    <div className="flex gap-3 px-4 sm:px-6 py-2 flex-row-reverse">
      <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-0.5"><User className="w-3.5 h-3.5 text-secondary-foreground" /></div>
      <div className="max-w-[72%] px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-primary text-primary-foreground text-sm leading-relaxed shadow-sm">{msg.content}</div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 px-4 sm:px-6 py-2">
      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center shrink-0 shadow-sm"><Bot className="w-3.5 h-3.5 text-white" /></div>
      <div className="flex items-center gap-1 pt-2">
        {[0, 1, 2].map((i) => <span key={i} className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" style={{ animation: `typingBounce 1.4s ${i * 0.16}s ease-in-out infinite` }} />)}
      </div>
    </div>
  );
}

function EmptyState({ onSend }: { onSend: (msg: string) => void }) {
  const [input, setInput] = useState("");
  const greetings = ["hallo!", "oh hey", "what's on your mind?", "ask me things", "hit me with a question"];
  const [greeting] = useState(() => greetings[Math.floor(Math.random() * greetings.length)]);
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 overflow-y-auto">
      <div className="text-center max-w-lg w-full">
        <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center shadow-lg">
          <Sparkles className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-2xl font-bold mb-2">{greeting}</h1>
        <p className="text-muted-foreground text-sm mb-8">Research companion with tools. I look things up and cite sources — you decide what to believe.</p>
        <div className="grid grid-cols-2 gap-3 max-w-md mx-auto mb-4">
          {SUGGESTIONS.map((s, i) => (
            <button key={i} onClick={() => onSend(s.prompt)} className="flex items-start gap-3 p-3.5 rounded-xl border border-border bg-card hover:bg-accent/50 hover:border-primary/20 transition-all text-left group">
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", s.bg, s.ic)}><s.icon className="w-4 h-4" /></div>
              <div className="min-w-0">
                <p className="text-sm font-semibold group-hover:text-primary transition-colors">{s.label}</p>
                <p className="text-xs text-muted-foreground/60 line-clamp-2 mt-0.5">{s.prompt}</p>
              </div>
            </button>
          ))}
          <button onClick={() => onSend("__brainstorm__")} className="col-span-2 flex items-center justify-center gap-2.5 p-3.5 rounded-xl border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 hover:border-amber-500/40 transition-all group">
            <Hexagon className="w-5 h-5 text-amber-400 group-hover:text-amber-500" />
            <span className="text-sm font-semibold group-hover:text-amber-500 transition-colors">Brainstorm on a hex grid</span>
          </button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) { onSend(input.trim()); setInput(""); } }} className="flex gap-2 max-w-md mx-auto">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="or just ask anything…" className="flex-1 rounded-xl border border-border bg-card px-3 py-2.5 text-sm placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all" />
          <button type="submit" className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity shrink-0">Go</button>
        </form>
      </div>
    </div>
  );
}

function ChatInputBar({ onSend, sending, onStop, viewMode, onViewMode }: {
  onSend: (msg: string) => void; sending: boolean; onStop: () => void;
  viewMode: ViewMode; onViewMode: (m: ViewMode) => void;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (!ref.current) return; ref.current.style.height = "auto"; ref.current.style.height = Math.min(ref.current.scrollHeight, 180) + "px"; }, [value]);
  const submit = () => { if (!value.trim() || sending) return; onSend(value.trim()); setValue(""); };
  return (
    <div className="shrink-0 border-t border-border bg-background/80 backdrop-blur-sm px-3 py-2">
      <div className="max-w-3xl mx-auto space-y-1.5">
        <div className="flex items-center justify-center">
          <div className="flex bg-muted/60 rounded-full p-0.5 gap-0.5">
            {(["chat", "grid"] as ViewMode[]).map((m) => (
              <button key={m} onClick={() => onViewMode(m)} className={cn("flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-all", viewMode === m ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                {m === "chat" ? <MessageCircle className="w-3 h-3" /> : <Hexagon className="w-3 h-3" />}
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>
        {sending && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-3 h-3 animate-spin" /><span>Generating…</span>
            <button onClick={onStop} className="text-destructive hover:underline ml-auto">Stop</button>
          </div>
        )}
        <div className="flex items-end gap-2 p-2 rounded-2xl border border-border bg-card shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/40 transition-all">
          <button className="h-8 w-8 rounded-lg hover:bg-accent flex items-center justify-center transition-colors text-muted-foreground shrink-0 mb-0.5"><ImageIcon className="w-4 h-4" /></button>
          <textarea ref={ref} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} placeholder={viewMode === "grid" ? "Type a topic to brainstorm…" : "Ask anything…"} rows={1} disabled={sending} className="flex-1 resize-none bg-transparent text-sm placeholder:text-muted-foreground/40 focus:outline-none max-h-44 py-1.5 leading-relaxed disabled:opacity-50" />
          <button className="h-8 w-8 rounded-lg hover:bg-accent flex items-center justify-center transition-colors text-muted-foreground shrink-0 mb-0.5"><Mic className="w-4 h-4" /></button>
          {sending
            ? <button onClick={onStop} className="h-8 w-8 rounded-lg bg-destructive text-destructive-foreground flex items-center justify-center shrink-0 mb-0.5"><Square className="w-4 h-4" /></button>
            : <button onClick={submit} disabled={!value.trim()} className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0 mb-0.5 hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all"><Send className="w-4 h-4" /></button>}
        </div>
        <p className="text-center text-[10px] text-muted-foreground/30">Geepers can make mistakes. Double-check important info.</p>
      </div>
    </div>
  );
}

function HexGrid({ onSendToChat }: { onSendToChat: () => void }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [starred, setStarred] = useState(new Set([0]));
  const points = HEX_NODES.map((n) => hexToPixel(n.q, n.r));
  const pad = HEX_SIZE * 1.3;
  const minX = Math.min(...points.map((p) => p.x)) - pad, maxX = Math.max(...points.map((p) => p.x)) + pad;
  const minY = Math.min(...points.map((p) => p.y)) - pad, maxY = Math.max(...points.map((p) => p.y)) + pad;
  return (
    <div className="flex-1 flex flex-col min-h-0 relative overflow-hidden bg-[oklch(0.97_0.005_80)]">
      <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
        <button onClick={onSendToChat} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card shadow-sm text-xs font-medium hover:bg-accent transition-colors">
          <MessageCircle className="w-3.5 h-3.5 text-primary" />Send to chat
        </button>
      </div>
      {selected !== null && (
        <div className="absolute top-3 left-3 z-10 bg-card border border-border rounded-xl shadow-md p-3 max-w-[180px]">
          <p className="text-xs font-semibold">{HEX_NODES[selected].text}</p>
          <p className="text-[11px] text-muted-foreground/60 mt-0.5 capitalize">{HEX_NODES[selected].type}</p>
          <div className="flex gap-1 mt-2">
            <button onClick={() => setStarred((s) => { const n = new Set(s); n.has(selected) ? n.delete(selected) : n.add(selected); return n; })} className="flex items-center gap-1 px-2 py-0.5 rounded-lg border border-border text-[10px] hover:bg-accent transition-colors">
              <Star className={cn("w-3 h-3", starred.has(selected) ? "fill-amber-400 text-amber-400" : "text-muted-foreground")} />{starred.has(selected) ? "Starred" : "Star"}
            </button>
            <button className="flex items-center gap-1 px-2 py-0.5 rounded-lg border border-border text-[10px] hover:bg-accent transition-colors"><RefreshCw className="w-3 h-3 text-muted-foreground" />Regen</button>
          </div>
        </div>
      )}
      <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} className="w-full h-full">
        {HEX_NODES.filter((n) => n.type !== "root").map((node, i) => {
          const parent = node.type === "leaf" ? HEX_NODES.find((n2) => n2.type === "branch" && Math.abs(n2.q - node.q) <= 1 && Math.abs(n2.r - node.r) <= 1) : HEX_NODES[0];
          if (!parent) return null;
          const a = hexToPixel(node.q, node.r), b = hexToPixel(parent.q, parent.r);
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="oklch(0.85 0.01 80)" strokeWidth={1} strokeDasharray={node.type === "leaf" ? "3 3" : undefined} />;
        })}
        {HEX_NODES.map((node, i) => {
          const { x, y } = hexToPixel(node.q, node.r);
          const sz = node.type === "root" ? HEX_SIZE * 0.95 : node.type === "branch" ? HEX_SIZE * 0.82 : HEX_SIZE * 0.65;
          const col = HEX_COLORS[node.color] ?? HEX_COLORS.blue;
          const isSel = selected === i;
          return (
            <g key={i} onClick={() => setSelected(i === selected ? null : i)} style={{ cursor: "pointer" }}>
              <path d={`M ${hexPath(x, y, sz)} Z`} fill={col.fill} stroke={isSel ? col.stroke : "oklch(0.88 0.01 80)"} strokeWidth={isSel ? 2 : 1} />
              {starred.has(i) && <text x={x + sz * 0.5} y={y - sz * 0.5} textAnchor="middle" fontSize={10} fill="oklch(0.7 0.15 70)">★</text>}
              <foreignObject x={x - sz * 0.8} y={y - sz * 0.5} width={sz * 1.6} height={sz * 1}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", padding: "2px" }}>
                  <span style={{ fontSize: node.type === "root" ? 10 : node.type === "branch" ? 9 : 8, fontWeight: node.type === "root" ? 700 : 600, color: col.text, textAlign: "center", lineHeight: 1.2, fontFamily: "'Plus Jakarta Sans', sans-serif", wordBreak: "break-word" }}>{node.text}</span>
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function SidebarPanel({ conversations, activeId, settings, onSelect, onNew, onClose, onSettings }: {
  conversations: Conversation[]; activeId: string; settings: AppSettings;
  onSelect: (id: string) => void; onNew: () => void; onClose?: () => void; onSettings: () => void;
}) {
  const grouped = useMemo(() => conversations.reduce<Record<string, Conversation[]>>((acc, c) => {
    const label = formatAge(c.updatedAt);
    (acc[label] ??= []).push(c);
    return acc;
  }, {}), [conversations]);

  const provider = PROVIDERS.find((p) => p.id === settings.providerId);
  const modelLabel = provider?.models.find((m) => m.id === settings.modelId)?.label ?? settings.modelId;

  return (
    <div className="h-full flex flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center justify-between px-4 py-3 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center shrink-0 shadow-sm"><Bot className="w-4 h-4 text-white" /></div>
          <span className="font-semibold text-sm">Chats</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onNew} className="h-8 w-8 rounded-full hover:bg-sidebar-accent flex items-center justify-center transition-colors"><Plus className="w-4 h-4" /></button>
          {onClose && <button onClick={onClose} className="h-8 w-8 rounded-full hover:bg-sidebar-accent flex items-center justify-center transition-colors"><X className="w-4 h-4" /></button>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2 px-2" style={{ scrollbarWidth: "none" }}>
        {Object.entries(grouped).map(([label, convs]) => (
          <div key={label} className="mb-3">
            <p className="text-[10px] font-semibold text-muted-foreground/50 px-3 py-1 uppercase tracking-widest">{label}</p>
            {convs.map((c) => (
              <div key={c.id} onClick={() => onSelect(c.id)} className={cn("group flex items-center gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors", c.id === activeId ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50")}>
                {c.viewMode === "grid" ? <Hexagon className="w-4 h-4 shrink-0 text-amber-400/70" /> : <MessageSquare className="w-4 h-4 shrink-0 text-muted-foreground/60" />}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{c.title}</p>
                  <p className="text-xs text-muted-foreground/50 truncate">{c.messages.length} message{c.messages.length !== 1 ? "s" : ""}</p>
                </div>
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="h-6 w-6 rounded-md hover:bg-accent flex items-center justify-center" onClick={(e) => e.stopPropagation()}><Pencil className="w-3 h-3" /></button>
                  <button className="h-6 w-6 rounded-md hover:bg-destructive/10 hover:text-destructive flex items-center justify-center" onClick={(e) => e.stopPropagation()}><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-sidebar-border space-y-2">
        {/* Provider + model pill */}
        <button onClick={onSettings} className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card hover:bg-accent transition-colors text-left group">
          <span className="text-base leading-none">{provider?.icon ?? "◆"}</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate">{provider?.label ?? "No provider"}</p>
            <p className="text-[10px] text-muted-foreground/60 truncate">{modelLabel}</p>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0" />
        </button>

        <div className="flex gap-2">
          <button onClick={onNew} className="flex-1 flex items-center gap-2 h-10 px-3 rounded-xl border border-border bg-card hover:bg-accent text-sm font-medium transition-colors"><Plus className="w-4 h-4" />New Chat</button>
          <button onClick={onSettings} className="h-10 w-10 rounded-xl border border-border bg-card hover:bg-accent flex items-center justify-center transition-colors"><Settings className="w-4 h-4" /></button>
        </div>
        <p className="text-center text-[10px] text-muted-foreground/30">lukesteuber.com · dr.eamer.dev</p>
      </div>
    </div>
  );
}

function RefPanel({ onClose }: { onClose: () => void }) {
  const [pins, setPins] = useState(new Set(["r1"]));
  const toggle = (id: string) => setPins((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <div className="h-full flex flex-col bg-card border-l border-border w-72 shrink-0">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <h3 className="text-sm font-semibold">References</h3>
        <button onClick={onClose} className="h-7 w-7 rounded-full hover:bg-accent flex items-center justify-center transition-colors"><X className="w-3.5 h-3.5" /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2" style={{ scrollbarWidth: "none" }}>
        {REF_ITEMS.map((item) => (
          <div key={item.id} className={cn("p-3 rounded-xl border transition-colors", pins.has(item.id) ? "border-primary/30 bg-primary/5" : "border-border bg-background")}>
            <div className="flex items-start gap-2 mb-1">
              <FileText className="w-3.5 h-3.5 text-muted-foreground/50 shrink-0 mt-0.5" />
              <p className="text-xs font-semibold leading-snug flex-1">{item.title}</p>
              <button onClick={() => toggle(item.id)} className="shrink-0 hover:text-primary transition-colors">{pins.has(item.id) ? <Pin className="w-3.5 h-3.5 text-primary" /> : <PinOff className="w-3.5 h-3.5 text-muted-foreground/40" />}</button>
            </div>
            <p className="text-xs text-muted-foreground/60 line-clamp-3">{item.excerpt}</p>
            <p className="text-[10px] text-muted-foreground/40 mt-1.5">{item.source}</p>
          </div>
        ))}
        <div className="pt-2">
          <p className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest mb-2">Plans</p>
          {[{ id: "p1", text: "Compare SSE reconnection strategies", done: true }, { id: "p2", text: "Test WebSocket latency on mobile", done: false }, { id: "p3", text: "Write a minimal SSE client example", done: false }].map((p) => (
            <div key={p.id} className="flex items-start gap-2 py-2 border-b border-border/40 last:border-0">
              {p.done ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> : <Circle className="w-4 h-4 text-muted-foreground/30 shrink-0 mt-0.5" />}
              <span className={cn("text-xs leading-snug", p.done && "line-through text-muted-foreground/40")}>{p.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [settings, setSettingsRaw] = useState<AppSettings>(loadSettings);
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettingsRaw((s) => { const next = { ...s, ...patch }; saveSettings(next); return next; });
  }, []);

  const dark = settings.darkMode;
  const setDark = (v: boolean) => updateSettings({ darkMode: v });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [rightPanel, setRightPanel] = useState<"none" | "reference" | "settings">("none");
  const [conversations, setConversations] = useState<Conversation[]>(INIT_CONVERSATIONS);
  const [activeId, setActiveId] = useState("c1");
  const [sending, setSending] = useState(false);
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const active = conversations.find((c) => c.id === activeId)!;
  const msgs = active?.messages ?? [];
  const hasMessages = msgs.length > 0;
  const viewMode = active?.viewMode ?? "chat";

  const setViewMode = (m: ViewMode) => setConversations((prev) => prev.map((c) => c.id === activeId ? { ...c, viewMode: m } : c));

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length, sending]);

  const handleSend = (content: string) => {
    if (sending) return;
    if (content === "__brainstorm__") { setViewMode("grid"); return; }
    const userMsg: Message = { id: `m${Date.now()}`, role: "user", content, timestamp: Date.now() };
    setConversations((prev) => prev.map((c) => c.id === activeId
      ? { ...c, messages: [...c.messages, userMsg], updatedAt: Date.now(), title: c.title === "New conversation" ? content.slice(0, 40) : c.title }
      : c));
    setSending(true);
    setTimeout(() => {
      const reply: Message = { id: `m${Date.now() + 1}`, role: "assistant", content: "This is a static prototype — in the real Geepers, I'd search for sources, stream a cited answer, and add references to the right panel.", timestamp: Date.now() };
      setConversations((prev) => prev.map((c) => c.id === activeId ? { ...c, messages: [...c.messages, reply] } : c));
      setSending(false);
    }, 1400);
  };

  const handleNew = () => {
    const id = `c${Date.now()}`;
    setConversations((prev) => [{ id, title: "New conversation", messages: [], viewMode: "chat", updatedAt: Date.now() }, ...prev]);
    setActiveId(id);
    setMobileSidebar(false);
  };

  const toggleRight = (panel: "reference" | "settings") => setRightPanel((p) => p === panel ? "none" : panel);
  const provider = PROVIDERS.find((p) => p.id === settings.providerId);
  const modelLabel = provider?.models.find((m) => m.id === settings.modelId)?.label ?? settings.modelId;

  return (
    <div className={dark ? "dark" : ""} style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <style>{`
        @keyframes typingBounce { 0%,80%,100%{transform:translateY(0);opacity:.4}40%{transform:translateY(-4px);opacity:1} }
      `}</style>

      <div className="h-full flex flex-col bg-background text-foreground overflow-hidden" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
        {/* Mobile sidebar overlay */}
        {mobileSidebar && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileSidebar(false)} />
            <div className="relative w-72 h-full bg-sidebar shadow-xl">
              <SidebarPanel conversations={conversations} activeId={activeId} settings={settings} onSelect={(id) => { setActiveId(id); setMobileSidebar(false); }} onNew={handleNew} onClose={() => setMobileSidebar(false)} onSettings={() => { toggleRight("settings"); setMobileSidebar(false); }} />
            </div>
          </div>
        )}

        {/* Header */}
        <header className="flex items-center justify-between px-2 py-2 border-b border-border bg-background shrink-0 z-10">
          <button onClick={() => window.innerWidth < 1024 ? setMobileSidebar((o) => !o) : setSidebarOpen((o) => !o)} className={cn("h-9 w-9 rounded-full flex items-center justify-center hover:bg-accent transition-colors", sidebarOpen && "bg-accent")}>
            <PanelLeft className="w-5 h-5" />
          </button>

          {/* Center: logo + active provider chip */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center shadow-sm shrink-0"><Sparkles className="w-4 h-4 text-white" /></div>
            <span className="text-sm font-semibold">Geepers</span>
            {/* Provider chip — hidden on small screens */}
            <button onClick={() => toggleRight("settings")} className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-muted/60 hover:bg-accent transition-colors text-xs font-medium text-muted-foreground">
              <span>{provider?.icon}</span>
              <span className="max-w-[120px] truncate">{modelLabel}</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button onClick={() => setDark(!dark)} className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-accent transition-colors" title="Toggle theme">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={() => toggleRight("reference")} className={cn("h-9 w-9 rounded-full flex items-center justify-center hover:bg-accent transition-colors", rightPanel === "reference" && "bg-accent")} title="References">
              <PanelRight className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {sidebarOpen && (
            <div className="hidden lg:flex w-72 shrink-0 border-r border-border overflow-hidden">
              <SidebarPanel conversations={conversations} activeId={activeId} settings={settings} onSelect={setActiveId} onNew={handleNew} onSettings={() => toggleRight("settings")} />
            </div>
          )}

          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 flex min-h-0">
              <div className="flex-1 flex flex-col min-w-0">
                {viewMode === "grid" ? (
                  <><HexGrid onSendToChat={() => setViewMode("chat")} /><ChatInputBar onSend={handleSend} sending={sending} onStop={() => setSending(false)} viewMode={viewMode} onViewMode={setViewMode} /></>
                ) : !hasMessages ? (
                  <EmptyState onSend={handleSend} />
                ) : (
                  <>
                    <div className="flex-1 overflow-y-auto py-4" style={{ scrollbarWidth: "thin", scrollbarColor: "oklch(0.88 0.008 80) transparent" }}>
                      {msgs.map((msg) =>
                        msg.role === "tool" ? <ToolCard key={msg.id} msg={msg} /> :
                        msg.role === "user" ? <UserMessage key={msg.id} msg={msg} /> :
                        <AssistantMessage key={msg.id} msg={msg} />
                      )}
                      {sending && <TypingIndicator />}
                      <div ref={bottomRef} />
                    </div>
                    <ChatInputBar onSend={handleSend} sending={sending} onStop={() => setSending(false)} viewMode={viewMode} onViewMode={setViewMode} />
                  </>
                )}
              </div>

              {rightPanel === "reference" && <RefPanel onClose={() => setRightPanel("none")} />}
              {rightPanel === "settings" && (
                <SettingsPanel
                  settings={settings}
                  onUpdate={updateSettings}
                  onClose={() => setRightPanel("none")}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
