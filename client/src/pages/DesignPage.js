import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { chatWithDesign, criticizeDesign } from '../api/design';
import { exportPDF } from '../utils/exportPDF';
import { exportMarkdown } from '../utils/exportMarkdown';
import Layout from '../components/Layout';
import ArchitectureDiagram from '../components/ArchitectureDiagram';
import { buildDiagram, buildWorkflowDiagram } from '../utils/buildDiagram';
import {
  Sparkles,
  Server,
  Database,
  Code2,
  GitBranch,
  ChevronDown,
  ChevronUp,
  FileDown,
  Cpu,
  TrendingUp,
  ShieldCheck,
  Workflow,
  MessageCircle,
  Send,
  Bot,
  User as UserIcon,
  FileText,
  Copy,
  Check,
  AlertTriangle,
  Gift,
} from 'lucide-react';

const FREE_TIER_PROVIDERS = [
  'Vercel', 'Netlify', 'Supabase', 'Firebase', 'MongoDB Atlas', 'PlanetScale', 
  'Upstash', 'Neon', 'CockroachDB', 'Render', 'Railway', 'Fly.io', 'Auth0', 
  'Clerk', 'Stripe', 'SendGrid', 'Postmark', 'Cloudflare', 'AWS Free Tier',
  'Node.js', 'Express', 'React', 'PostgreSQL', 'MySQL', 'Redis', 'Docker',
  'Tailwind', 'Python', 'Go', 'Rust', 'Nginx', 'Apache', 'FastAPI', 'Django'
];

function isFreeTier(tech) {
  if (!tech) return false;
  return FREE_TIER_PROVIDERS.some(p => 
    tech.toLowerCase().includes(p.toLowerCase())
  );
}

function BudgetSummary({ design }) {
  const allTech = Object.values(design.techStack || {}).flat();
  const freeTech = allTech.filter(isFreeTier);
  const score = allTech.length > 0 
    ? Math.round((freeTech.length / allTech.length) * 100) 
    : 0;

  return (
    <div className="bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/40 rounded-xl p-6 shadow-sm mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
            <Gift className="w-5 h-5 text-emerald-600 dark:text-emerald-500" />
          </div>
          <div>
            <h3 className="text-emerald-900 dark:text-emerald-100 font-bold text-lg">Budget Analysis</h3>
            <p className="text-emerald-700/60 dark:text-emerald-400/60 text-xs">Free-tier compatibility score</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{score}%</div>
          <p className="text-[10px] uppercase font-bold tracking-widest text-emerald-500">Free Tier Ready</p>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mt-2">
        <div className="bg-white/50 dark:bg-slate-900/40 rounded-lg p-3 border border-emerald-100 dark:border-emerald-900/30">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Identified Free Tools</p>
          <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{freeTech.length} <span className="text-xs font-normal text-slate-500">of {allTech.length} total</span></p>
        </div>
        <div className="bg-white/50 dark:bg-slate-900/40 rounded-lg p-3 border border-emerald-100 dark:border-emerald-900/30">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Estimated Cost</p>
          <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">$0 <span className="text-xs font-normal text-slate-500">per month (Startup)</span></p>
        </div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

function Section({ icon: Icon, title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700
      shadow-sm overflow-hidden transition-colors duration-200">
      <button
        className="w-full flex items-center gap-3 px-6 py-4 text-left
          hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors duration-150"
        onClick={() => setOpen(o => !o)}
      >
        <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-900/30
          flex items-center justify-center flex-shrink-0">
          <Icon className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
        </div>
        <h2 className="flex-1 text-slate-800 dark:text-slate-100 font-semibold text-sm">{title}</h2>
        {open
          ? <ChevronUp   className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          : <ChevronDown className="w-4 h-4 text-slate-400 dark:text-slate-500" />
        }
      </button>
      {open && <div className="px-6 pb-6 pt-1">{children}</div>}
    </div>
  );
}

const SUGGESTED_QUESTIONS = [
  'Why did you choose this database?',
  'How would this scale to 1M users?',
  'What are the main security risks?',
  'How should I structure the team?',
  'What would you change for mobile?',
];

function DesignChat({ design }) {
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState('');
  const [thinking, setThinking]   = useState(false);
  const bottomRef                 = useRef(null);
  const inputRef                  = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  async function sendMessage(text) {
    const question = (text || input).trim();
    if (!question || thinking) return;

    const userMsg = { role: 'user', content: question };
    const next = [...messages, userMsg];
    setMessages(next);
    setInput('');
    setThinking(true);

    try {
      // history sent to the API is everything except the message we just added
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const answer = await chatWithDesign(question, design, history);
      setMessages([...next, { role: 'assistant', content: answer }]);
    } catch {
      setMessages([...next, {
        role: 'assistant',
        content: "Sorry, I couldn't process that. Please try again.",
        error: true,
      }]);
    } finally {
      setThinking(false);
      inputRef.current?.focus();
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 dark:border-slate-700
        bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-900/20 dark:to-violet-900/20">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
          <MessageCircle className="w-4 h-4 text-white" />
        </div>
        <div>
          <h2 className="text-slate-800 dark:text-slate-100 font-semibold text-sm">Ask a follow-up question</h2>
          <p className="text-slate-400 text-xs">Ask anything about this design — architecture, scaling, trade-offs…</p>
        </div>
      </div>

      {/* Suggested prompts — shown only before first message */}
      {messages.length === 0 && (
        <div className="px-6 pt-5 pb-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Suggested questions</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map(q => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="px-3 py-1.5 rounded-full text-xs font-medium
                  bg-indigo-50 dark:bg-indigo-900/30
                  text-indigo-700 dark:text-indigo-300
                  border border-indigo-100 dark:border-indigo-800
                  hover:bg-indigo-100 dark:hover:bg-indigo-900/50
                  transition-colors duration-150"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Message thread */}
      {messages.length > 0 && (
        <div className="px-6 py-4 space-y-4 max-h-96 overflow-y-auto">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              {/* Avatar */}
              <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0
                ${msg.role === 'user'
                  ? 'bg-indigo-600'
                  : 'bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600'
                }`}>
                {msg.role === 'user'
                  ? <UserIcon className="w-3.5 h-3.5 text-white" />
                  : <Bot className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                }
              </div>

              {/* Bubble */}
              <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed
                ${msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-sm'
                  : msg.error
                    ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-tl-sm'
                    : 'bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-tl-sm'
                }`}>
                {msg.content}
              </div>
            </div>
          ))}

          {/* Thinking indicator */}
          {thinking && (
            <div className="flex gap-3">
              <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600
                flex items-center justify-center flex-shrink-0">
                <Bot className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700
                rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Input area */}
      <div className={`px-4 pb-4 ${messages.length === 0 ? 'pt-3' : 'pt-2'}`}>
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask anything about this design…"
            disabled={thinking}
            className="flex-1 resize-none px-4 py-2.5 rounded-xl text-sm
              bg-slate-50 dark:bg-slate-900/50
              border border-slate-200 dark:border-slate-600
              text-slate-800 dark:text-slate-100
              placeholder-slate-400 dark:placeholder-slate-500
              focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400
              disabled:opacity-60 transition-colors"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || thinking}
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0
              bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800
              disabled:opacity-40 disabled:cursor-not-allowed
              transition-colors duration-150 shadow-sm self-end mb-0.5"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1.5 px-1">Press Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}

export default function DesignPage() {
  const { token, logoutUser } = useAuth();
  const navigate              = useNavigate();

  const [idea, setIdea]                     = useState('');
  const [design, setDesign]                 = useState(null);
  const [loading, setLoading]               = useState(false);
  const [exporting, setExporting]           = useState(false);
  const [diagramTab, setDiagramTab]         = useState('architecture');
  const [selectedWorkflow, setSelectedWorkflow] = useState(0);
  const [copiedMermaid, setCopiedMermaid]   = useState(false);
  const [criticism, setCriticism]           = useState(null);
  const [loadingCritic, setLoadingCritic]   = useState(false);
  const resultsRef = useRef(null);

  useEffect(() => {
    const id = axios.interceptors.request.use(cfg => {
      if (token) cfg.headers.Authorization = `Bearer ${token}`;
      return cfg;
    });
    return () => axios.interceptors.request.eject(id);
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setDesign(null);
    setCriticism(null);
    setDiagramTab('architecture');
    setSelectedWorkflow(0);
    setLoading(true);

    // toast.promise ties the toast lifecycle to the async operation:
    //   pending → "Generating…" spinner toast
    //   success → green success toast  (returned value is the generated design)
    //   error   → red error toast      (thrown error message)
    const toastId = toast.loading('Generating your system design…');
    try {
      const res = await axios.post('/api/design', { idea });
      const generated = res.data.data;
      setDesign(generated);

      toast.success('Design generated and saved!', { id: toastId });
    } catch (err) {
      if (err.response?.status === 401) {
        toast.dismiss(toastId);
        logoutUser();
        navigate('/login');
      } else {
        toast.error(err.response?.data?.message || 'Something went wrong. Please try again.', { id: toastId });
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleExportPDF() {
    if (!resultsRef.current) return;
    setExporting(true);
    try {
      await exportPDF(resultsRef.current, 'system-design.pdf');
    } catch {
      toast.error('PDF export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  }

  function handleExportMarkdown() {
    if (!design) return;
    try {
      exportMarkdown({ idea, result: design }, 'system-design.md');
      toast.success('Markdown exported successfully!');
    } catch {
      toast.error('Markdown export failed.');
    }
  }

  async function handleCopyMermaid() {
    const mermaidCode = diagramTab === 'architecture' 
      ? buildDiagram(design) 
      : buildWorkflowDiagram(design, selectedWorkflow);
    
    await navigator.clipboard.writeText(mermaidCode);
    setCopiedMermaid(true);
    toast.success('Mermaid code copied to clipboard!');
    setTimeout(() => setCopiedMermaid(false), 2000);
  }

  async function handleCriticize() {
    if (!design || loadingCritic) return;
    setLoadingCritic(true);
    const tid = toast.loading('Architect is reviewing the design...');
    try {
      const result = await criticizeDesign(idea, design);
      setCriticism(result);
      toast.success('Review complete!', { id: tid });
    } catch {
      toast.error('Review failed. Please try again.', { id: tid });
    } finally {
      setLoadingCritic(false);
    }
  }

  return (
    <Layout title="New System Design">
      <div className="max-w-3xl mx-auto space-y-6 animate-in-up">

        {/* Input card */}
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700
          shadow-sm p-6 transition-colors duration-200">
          <h2 className="text-slate-800 dark:text-slate-100 font-semibold text-base mb-1">
            Describe your app idea
          </h2>
          <p className="text-slate-400 dark:text-slate-500 text-sm mb-4">
            The more detail you give, the better the design.
          </p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              className="w-full px-4 py-3 rounded-lg border text-sm resize-none
                bg-slate-50 dark:bg-slate-900/50
                border-slate-200 dark:border-slate-600
                text-slate-800 dark:text-slate-100
                placeholder-slate-400 dark:placeholder-slate-500
                focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
                transition-colors duration-150"
              placeholder="e.g. A real-time collaboration tool for remote architects with whiteboard and video…"
              rows={5}
              value={idea}
              onChange={e => setIdea(e.target.value)}
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg
                text-sm font-semibold text-white
                bg-gradient-to-r from-indigo-500 to-purple-600
                hover:from-indigo-600 hover:to-purple-700
                focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2
                dark:focus:ring-offset-slate-800
                disabled:opacity-60 disabled:cursor-not-allowed
                transition-all duration-200 shadow-md hover:shadow-lg"
            >
              {loading
                ? <><Spinner /> Generating design…</>
                : <><Sparkles className="w-4 h-4" /> Generate System Design</>
              }
            </button>
          </form>
        </div>

        {/* Results */}
        {design && (
          <div className="space-y-4" ref={resultsRef}>

            {/* ── Diagram section with tab switcher ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200
              dark:border-slate-700 shadow-sm overflow-hidden">

              {/* Tab bar */}
              <div className="flex items-center justify-between px-4 pt-4 pb-0">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDiagramTab('architecture')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-t-lg text-xs font-semibold
                      border-b-2 transition-colors duration-150
                      ${diagramTab === 'architecture'
                        ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    Architecture
                  </button>
                  <button
                    onClick={() => setDiagramTab('workflow')}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-t-lg text-xs font-semibold
                      border-b-2 transition-colors duration-150
                      ${diagramTab === 'workflow'
                        ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                  >
                    <Workflow className="w-3.5 h-3.5" />
                    Workflow
                  </button>
                </div>

                <button
                  onClick={handleCopyMermaid}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider
                    text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400
                    hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all duration-150"
                  title="Copy Mermaid source code"
                >
                  {copiedMermaid ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedMermaid ? 'Copied!' : 'Copy Source'}
                </button>
              </div>

              {/* Divider */}
              <div className="border-t border-slate-200 dark:border-slate-700 mx-4" />

              {/* Workflow selector — shown only on workflow tab when multiple exist */}
              {diagramTab === 'workflow' && design.workflows?.length > 1 && (
                <div className="px-6 pt-3 pb-0">
                  <div className="flex flex-wrap gap-2">
                    {design.workflows.map((wf, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedWorkflow(i)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150
                          ${selectedWorkflow === i
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                          }`}
                      >
                        {wf.name}
                      </button>
                    ))}
                  </div>
                  {/* Description of selected workflow */}
                  {design.workflows[selectedWorkflow]?.description && (
                    <p className="mt-2 text-xs text-slate-400 dark:text-slate-500 italic">
                      {design.workflows[selectedWorkflow].description}
                    </p>
                  )}
                </div>
              )}

              {/* Diagram */}
              <div className="px-6 pb-6 pt-4">
                {diagramTab === 'architecture'
                  ? <ArchitectureDiagram key="arch" diagram={buildDiagram(design)} />
                  : <ArchitectureDiagram
                      key={`flow-${selectedWorkflow}`}
                      diagram={buildWorkflowDiagram(design, selectedWorkflow)}
                    />
                }
              </div>

              {/* Helper text */}
              <p className="px-6 pb-4 text-xs text-slate-400 dark:text-slate-500">
                {diagramTab === 'architecture'
                  ? 'Shows the static component structure and data-flow connections between services.'
                  : `Shows the step-by-step flow${design.workflows?.length > 1 ? ` — ${design.workflows.length} workflows detected` : ''}.`
                }
              </p>
            </div>

            {/* AI Critic Section */}
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/40 rounded-xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-500" />
                  </div>
                  <div>
                    <h3 className="text-amber-900 dark:text-amber-100 font-semibold text-sm">Design Critic</h3>
                    <p className="text-amber-700/60 dark:text-amber-400/60 text-xs">Identify potential bottlenecks and single points of failure.</p>
                  </div>
                </div>
                {!criticism && (
                  <button
                    onClick={handleCriticize}
                    disabled={loadingCritic}
                    className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors shadow-sm disabled:opacity-50"
                  >
                    {loadingCritic ? 'Reviewing...' : 'Review Design'}
                  </button>
                )}
              </div>
              {criticism && (
                <div className="px-6 pb-6 pt-0 space-y-2">
                  {criticism.map((c, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-200">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                      {c}
                    </div>
                  ))}
                  <button 
                    onClick={() => setCriticism(null)}
                    className="text-[10px] uppercase tracking-wider font-bold text-amber-600 dark:text-amber-500 hover:underline mt-2"
                  >
                    Clear Review
                  </button>
                </div>
              )}
            </div>

            {/* Budget Refinement Section */}
            <BudgetSummary design={design} />

            <Section icon={Server} title="Architecture Overview">
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed
                bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 border-l-4 border-indigo-400">
                {design.architecture}
              </p>
            </Section>

            <Section icon={Server} title="Services">
              <div className="flex flex-wrap gap-2">
                {design.services.map((s, i) => (
                  <span key={i} className="inline-flex items-center px-3 py-1 rounded-full
                    text-sm font-medium
                    bg-indigo-50 dark:bg-indigo-900/30
                    text-indigo-700 dark:text-indigo-300
                    border border-indigo-100 dark:border-indigo-800">
                    {s}
                  </span>
                ))}
              </div>
            </Section>

            <Section icon={Database} title="Database Tables">
              <div className="space-y-4">
                {design.database.map((table, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600">
                      <span className="text-white text-xs font-bold uppercase tracking-wide">
                        {table.name}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-900/50">
                          <tr>
                            {table.columns.map((col, j) => (
                              <th key={j} className="px-4 py-2.5 text-left font-semibold whitespace-nowrap
                                text-slate-500 dark:text-slate-400
                                border-b border-slate-200 dark:border-slate-700">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                          {table.rows.map((row, j) => (
                            <tr key={j} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                              {row.map((cell, k) => (
                                <td key={k} className="px-4 py-2.5 whitespace-nowrap
                                  text-slate-600 dark:text-slate-300">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            <Section icon={Code2} title="API Endpoints">
              <ul className="space-y-2">
                {design.apis.map((api, i) => (
                  <li key={i} className="flex items-center gap-3 bg-slate-900 dark:bg-slate-950 rounded-lg px-4 py-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                    <code className="text-emerald-400 text-xs font-mono">{api}</code>
                  </li>
                ))}
              </ul>
            </Section>

            {design.techStack && (
              <Section icon={Cpu} title="Tech Stack">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(design.techStack).map(([category, items]) => (
                    <div key={category}>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 capitalize">
                        {category}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item, i) => (
                          <span key={i} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                            text-xs font-medium border transition-colors
                            ${isFreeTier(item) 
                              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-800'
                              : 'bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-100 dark:border-purple-800'
                            }`}>
                            {item}
                            {isFreeTier(item) && (
                              <Gift className="w-3 h-3 text-emerald-500" title="Free Tier Available" />
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {design.scaling && (
              <Section icon={TrendingUp} title="Scaling Strategy">
                <ul className="space-y-2.5">
                  {design.scaling.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {design.security && (
              <Section icon={ShieldCheck} title="Security Recommendations">
                <ul className="space-y-2.5">
                  {design.security.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* Export buttons */}
            <div className="flex justify-end gap-3">
              <button
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold
                  text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 
                  border border-slate-200 dark:border-slate-700
                  hover:bg-slate-50 dark:hover:bg-slate-700
                  transition-colors duration-150 shadow-sm"
              >
                <FileText className="w-4 h-4" />
                Export Markdown
              </button>
              <button
                onClick={handleExportPDF}
                disabled={exporting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold
                  text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800
                  disabled:opacity-60 disabled:cursor-not-allowed
                  transition-colors duration-150 shadow-sm"
              >
                <FileDown className="w-4 h-4" />
                {exporting ? 'Generating PDF…' : 'Export PDF'}
              </button>
            </div>

            {/* AI Follow-up Chat */}
            <DesignChat design={{ idea, result: design }} />

          </div>
        )}
      </div>
    </Layout>
  );
}
