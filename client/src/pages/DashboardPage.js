import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { fetchDesigns, generateShareLink } from '../api/design';
import Layout from '../components/Layout';
import ArchitectureDiagram from '../components/ArchitectureDiagram';
import { buildDiagram, buildWorkflowDiagram } from '../utils/buildDiagram';
import {
  PlusCircle,
  ChevronDown,
  ChevronUp,
  Calendar,
  Layers,
  Code2,
  Inbox,
  ArrowRight,
  Link2,
  Check,
  Search,
  X,
  Cpu,
  Shield,
  TrendingUp,
  Server,
  Zap,
  Globe,
  GitBranch,
  Workflow,
  Share2,
  Mail,
  MessageCircle,
  Copy,
  Sparkles,
} from 'lucide-react';

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function formatRelative(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}

function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-5 animate-pulse">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 flex-shrink-0" />
        <div className="flex-1">
          <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded mb-3" />
          <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded mb-3" />
          <div className="flex gap-2">
            <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full" />
            <div className="h-5 w-20 bg-slate-200 dark:bg-slate-700 rounded-full" />
            <div className="h-5 w-14 bg-slate-200 dark:bg-slate-700 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

const CARD_ACCENT_COLORS = [
  { bg: 'bg-indigo-50 dark:bg-indigo-900/30', icon: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-200 dark:border-indigo-500/40', tag: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border-indigo-100 dark:border-indigo-800' },
  { bg: 'bg-violet-50 dark:bg-violet-900/30', icon: 'text-violet-600 dark:text-violet-400', border: 'border-violet-200 dark:border-violet-500/40', tag: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border-violet-100 dark:border-violet-800' },
  { bg: 'bg-emerald-50 dark:bg-emerald-900/30', icon: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-500/40', tag: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-800' },
  { bg: 'bg-amber-50 dark:bg-amber-900/30', icon: 'text-amber-600 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-500/40', tag: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border-amber-100 dark:border-amber-800' },
  { bg: 'bg-pink-50 dark:bg-pink-900/30', icon: 'text-pink-600 dark:text-pink-400', border: 'border-pink-200 dark:border-pink-500/40', tag: 'bg-pink-50 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300 border-pink-100 dark:border-pink-800' },
];

function getAccent(index) {
  return CARD_ACCENT_COLORS[index % CARD_ACCENT_COLORS.length];
}

function TechBadge({ tech, colorClass }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}>
      {tech}
    </span>
  );
}

function DesignCard({ entry, index, expanded, onToggle, onNewDesign, onShare }) {
  const isOpen = expanded === entry.id;
  const [copied, setCopied] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [diagramTab, setDiagramTab] = useState('architecture');
  const [selectedWorkflow, setSelectedWorkflow] = useState(0);
  const accent = getAccent(index);

  async function getOrFetchUrl() {
    if (shareUrl) return shareUrl;
    const url = await onShare(entry.id);
    if (url) setShareUrl(url);
    return url;
  }

  async function handleCopy() {
    const url = await getOrFetchUrl();
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleEmail() {
    const url = await getOrFetchUrl();
    if (!url) return;
    const subject = encodeURIComponent(`Check out this system design: ${entry.idea}`);
    const body = encodeURIComponent(`Hi,\n\nI created a system design for "${entry.idea}" and wanted to share it with you.\n\nView it here: ${url}\n\nGenerated with AI System Design Mentor.`);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_self');
    setShareMenuOpen(false);
  }

  async function handleWhatsApp() {
    const url = await getOrFetchUrl();
    if (!url) return;
    const text = encodeURIComponent(`Check out this system design I created for "${entry.idea}": ${url}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
    setShareMenuOpen(false);
  }

  const allTechs = [
    ...(entry.result.techStack?.frontend || []),
    ...(entry.result.techStack?.backend || []),
  ].slice(0, 4);

  return (
    <div className={`rounded-[2rem] border transition-all duration-300
      bg-white/40 dark:bg-slate-900/40 backdrop-blur-md
      ${isOpen
        ? `${accent.border} shadow-2xl shadow-indigo-500/10 scale-[1.01]`
        : 'border-white/20 dark:border-slate-800/20 hover:border-indigo-400/50 dark:hover:border-indigo-500/50 hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1'
      }`}
    >
      <button
        className="w-full flex items-start gap-4 p-5 text-left"
        onClick={() => onToggle(entry.id)}
      >
        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl ${accent.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
          <Layers className={`w-5 h-5 ${accent.icon}`} />
        </div>

        <div className="flex-1 min-w-0">
          {/* Date */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-1">
            <Calendar className="w-3 h-3" />
            {formatRelative(entry.createdAt)}
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span>{formatDate(entry.createdAt)}</span>
          </div>

          {/* Title */}
          <p className="text-slate-800 dark:text-slate-100 text-sm font-semibold leading-snug line-clamp-2 mb-2.5">
            {entry.idea}
          </p>

          {/* Tags row — services + tech */}
          <div className="flex flex-wrap gap-1.5">
            {entry.result.services.slice(0, 3).map((s, i) => (
              <TechBadge key={`svc-${i}`} tech={s} colorClass={accent.tag} />
            ))}
            {allTechs.slice(0, 2).map((t, i) => (
              <span key={`tech-${i}`} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-600">
                {t}
              </span>
            ))}
            {(entry.result.services.length + allTechs.length) > 5 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-500">
                +{entry.result.services.length + allTechs.length - 5} more
              </span>
            )}
          </div>
        </div>

        {/* Meta column */}
        <div className="flex-shrink-0 flex flex-col items-end gap-2 mt-0.5">
          <div className={`transition-colors duration-200
            ${isOpen ? accent.icon : 'text-slate-400 dark:text-slate-500'}`}>
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
          <span className="hidden sm:block text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
            {entry.result.apis?.length ?? 0} endpoints
          </span>
        </div>
      </button>

      {/* Expanded content */}
      {isOpen && (
        <div className="border-t border-slate-100 dark:border-slate-700 px-5 pb-5 pt-4 space-y-5">

          {/* Diagram tabs */}
          <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            {/* Tab bar */}
            <div className="flex items-center gap-1 px-3 pt-3 pb-0 border-b border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setDiagramTab('architecture')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold
                  border-b-2 transition-colors duration-150 -mb-px
                  ${diagramTab === 'architecture'
                    ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-800'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
              >
                <GitBranch className="w-3 h-3" /> Architecture
              </button>
              <button
                onClick={() => setDiagramTab('workflow')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold
                  border-b-2 transition-colors duration-150 -mb-px
                  ${diagramTab === 'workflow'
                    ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-800'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
              >
                <Workflow className="w-3 h-3" /> Workflow
              </button>
            </div>

            {/* Workflow selector */}
            {diagramTab === 'workflow' && entry.result.workflows?.length > 1 && (
              <div className="px-4 pt-3 flex flex-wrap gap-1.5">
                {entry.result.workflows.map((wf, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedWorkflow(i)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors duration-150
                      ${selectedWorkflow === i
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
                      }`}
                  >
                    {wf.name}
                  </button>
                ))}
              </div>
            )}

            {/* Diagram */}
            <div className="p-4">
              {diagramTab === 'architecture'
                ? <ArchitectureDiagram key={`arch-${entry.id}`} diagram={buildDiagram(entry.result)} />
                : <ArchitectureDiagram key={`flow-${entry.id}-${selectedWorkflow}`} diagram={buildWorkflowDiagram(entry.result, selectedWorkflow)} />
              }
            </div>
          </div>

          {/* Architecture */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Cpu className="w-3 h-3" /> Architecture Overview
            </h3>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed
              bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4 border-l-4 border-indigo-400">
              {entry.result.architecture}
            </p>
          </div>

          {/* Tech stack */}
          {entry.result.techStack && (
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
                <Zap className="w-3 h-3" /> Tech Stack
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Frontend', items: entry.result.techStack.frontend, color: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300' },
                  { label: 'Backend',  items: entry.result.techStack.backend,  color: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300' },
                  { label: 'Database', items: entry.result.techStack.database, color: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300' },
                  { label: 'Infra',    items: entry.result.techStack.infrastructure, color: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300' },
                ].map(({ label, items, color }) => items?.length > 0 && (
                  <div key={label} className={`rounded-xl border p-3 ${color.split(' ').slice(0, 2).join(' ')} ${color.split(' ').slice(2, 4).join(' ')}`}>
                    <p className={`text-xs font-bold uppercase tracking-wide mb-1.5 ${color.split(' ').slice(4).join(' ')}`}>{label}</p>
                    <ul className="space-y-0.5">
                      {items.map((t, i) => (
                        <li key={i} className="text-xs text-slate-600 dark:text-slate-300 font-medium">{t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* API endpoints */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <Code2 className="w-3 h-3" /> API Endpoints
            </h3>
            <div className="rounded-xl overflow-hidden border border-slate-800 dark:border-slate-900">
              {entry.result.apis.map((api, i) => {
                const method = api.split(' ')[0];
                const methodColor = {
                  GET:    'text-emerald-400',
                  POST:   'text-blue-400',
                  PUT:    'text-amber-400',
                  PATCH:  'text-amber-400',
                  DELETE: 'text-red-400',
                }[method] || 'text-slate-400';
                return (
                  <div key={i} className={`bg-slate-900 dark:bg-slate-950 px-3 py-2 flex items-start gap-2
                    ${i < entry.result.apis.length - 1 ? 'border-b border-slate-800 dark:border-slate-800/60' : ''}`}>
                    <code className={`text-xs font-mono font-bold w-12 flex-shrink-0 ${methodColor}`}>
                      {method}
                    </code>
                    <code className="text-slate-300 text-xs font-mono">{api.slice(method.length + 1)}</code>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Security & Scaling pills */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {entry.result.security?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Shield className="w-3 h-3" /> Security
                </h3>
                <ul className="space-y-1">
                  {entry.result.security.slice(0, 3).map((s, i) => (
                    <li key={i} className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                      <span className="text-emerald-500 mt-0.5">✓</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {entry.result.scaling?.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" /> Scaling
                </h3>
                <ul className="space-y-1">
                  {entry.result.scaling.slice(0, 3).map((s, i) => (
                    <li key={i} className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-1.5">
                      <span className="text-indigo-400 mt-0.5">↑</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1 border-t border-slate-100 dark:border-slate-700">
            <button
              onClick={onNewDesign}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold
                text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800
                transition-colors duration-150 shadow-sm group"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              New Design
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>

            {/* Share menu */}
            <div className="relative">
              <button
                onClick={() => setShareMenuOpen(o => !o)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold
                  text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200
                  border border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500
                  hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>

              {shareMenuOpen && (
                <>
                  {/* Backdrop to close on outside click */}
                  <div className="fixed inset-0 z-10" onClick={() => setShareMenuOpen(false)} />

                  <div className="absolute left-0 bottom-full mb-2 z-20 w-52
                    bg-white dark:bg-slate-800
                    border border-slate-200 dark:border-slate-700
                    rounded-xl shadow-xl shadow-slate-200/60 dark:shadow-slate-900/60
                    overflow-hidden">

                    <p className="px-3 pt-2.5 pb-1 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Share via
                    </p>

                    {/* Copy link */}
                    <button
                      onClick={handleCopy}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm
                        text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50
                        transition-colors"
                    >
                      {copied
                        ? <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                        : <Copy className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      }
                      <span className={copied ? 'text-emerald-500 font-semibold' : ''}>
                        {copied ? 'Link copied!' : 'Copy link'}
                      </span>
                    </button>

                    <div className="mx-3 border-t border-slate-100 dark:border-slate-700" />

                    {/* Email */}
                    <button
                      onClick={handleEmail}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm
                        text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50
                        transition-colors"
                    >
                      <Mail className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      Email
                    </button>

                    {/* WhatsApp */}
                    <button
                      onClick={handleWhatsApp}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-sm
                        text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50
                        transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                      WhatsApp
                    </button>

                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const STAT_CONFIG = [
  {
    label: 'Total Designs',
    key: d => d.length,
    icon: Layers,
    gradient: 'from-indigo-500 to-violet-600',
    bg: 'bg-indigo-50 dark:bg-indigo-900/20',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    valueColor: 'text-indigo-700 dark:text-indigo-300',
    desc: 'architectures saved',
  },
  {
    label: 'Unique Services',
    key: d => [...new Set(d.flatMap(x => x.result.services))].length,
    icon: Server,
    gradient: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50 dark:bg-violet-900/20',
    iconColor: 'text-violet-600 dark:text-violet-400',
    valueColor: 'text-violet-700 dark:text-violet-300',
    desc: 'across all designs',
  },
  {
    label: 'API Endpoints',
    key: d => d.reduce((n, x) => n + x.result.apis.length, 0),
    icon: Globe,
    gradient: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    valueColor: 'text-emerald-700 dark:text-emerald-300',
    desc: 'endpoints defined',
  },
];

export default function DashboardPage() {
  const { token, user, logoutUser } = useAuth();
  const navigate                    = useNavigate();
  const [designs, setDesigns]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [expanded, setExpanded]     = useState(null);
  const [search, setSearch]         = useState('');

  async function handleShare(designId) {
    try {
      const { shareUrl } = await generateShareLink(designId, token);
      return shareUrl;
    } catch {
      toast.error('Could not generate share link. Please try again.');
      return null;
    }
  }

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchDesigns(token);
        setDesigns(data);
      } catch (err) {
        if (err.response?.status === 401) { logoutUser(); navigate('/login'); }
        else toast.error('Could not load your designs. Please refresh.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token, logoutUser, navigate]);

  function toggleExpand(id) {
    setExpanded(prev => (prev === id ? null : id));
  }

  const filtered = useMemo(() =>
    designs.filter(d => d.idea.toLowerCase().includes(search.toLowerCase())),
    [designs, search]
  );

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  return (
    <Layout title="Dashboard">
      <div className="animate-in-up">
        {/* ── Welcome Hero ─────────────────────────────────────────────── */}
        <div className="relative rounded-3xl overflow-hidden mb-8
          bg-slate-900 dark:bg-black
          shadow-2xl shadow-indigo-500/20 p-6 md:p-10 min-h-[220px] flex items-center">
          
          {/* Animated Gradient Orbs */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-indigo-600/30 blur-[100px] rounded-full animate-pulse" />
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-96 h-96 bg-purple-600/20 blur-[100px] rounded-full" />
          
          {/* Mesh Grid overlay */}
          <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 w-full">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-widest mb-4">
                <Sparkles className="w-3 h-3" /> AI-Powered Architect
              </div>
              <p className="text-indigo-200/80 text-sm font-medium mb-1">{greeting}, {user?.name?.split(' ')[0] ?? 'there'} 👋</p>
              <h2 className="text-white text-3xl md:text-4xl font-black tracking-tight mb-2">Design Hub</h2>
              <p className="text-slate-400 text-sm max-w-md leading-relaxed">
                {loading ? 'Fetching your architectural history...' : designs.length === 0
                  ? 'Ready to blueprint your next big idea? Start your first system design below.'
                  : `You have architected ${designs.length} systems. What's next on the roadmap?`
                }
              </p>
            </div>
            <button
              onClick={() => navigate('/design')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold
                text-white bg-indigo-600 hover:bg-indigo-500 shadow-xl shadow-indigo-600/30
                transition-all duration-200 hover:scale-105 active:scale-95 flex-shrink-0 self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" />
              New Architecture
            </button>
          </div>
        </div>

      {/* ── Stat cards Bento Grid ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-10">
        {STAT_CONFIG.map((stat, idx) => {
          const Icon = stat.icon;
          const value = loading ? null : stat.key(designs);
          // Bento spans: First card is large, others smaller
          const span = idx === 0 ? 'md:col-span-6' : 'md:col-span-3';
          
          return (
            <div key={stat.label}
              className={`${span} bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] border border-white/20 dark:border-slate-800/20
                p-8 shadow-sm hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-500 group hover:-translate-y-2`}>
              <div className="flex items-start justify-between mb-6">
                <div className={`w-14 h-14 rounded-2xl ${stat.bg} flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 shadow-lg shadow-black/5`}>
                  <Icon className={`w-7 h-7 ${stat.iconColor}`} />
                </div>
                <div className={`text-5xl font-black tracking-tighter ${stat.valueColor}`}>
                  {loading ? (
                    <span className="inline-block w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
                  ) : value}
                </div>
              </div>
              <p className="text-slate-900 dark:text-slate-100 text-lg font-bold tracking-tight">{stat.label}</p>
              <p className="text-slate-400 text-sm mt-1 font-medium opacity-80">{stat.desc}</p>
            </div>
          );
        })}
      </div>

      {/* ── Section header + search ───────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <div>
          <h2 className="text-slate-800 dark:text-slate-100 font-bold text-lg">Previous Designs</h2>
          {!loading && designs.length > 0 && (
            <p className="text-slate-400 text-xs mt-0.5">
              {filtered.length} of {designs.length} design{designs.length > 1 ? 's' : ''}
              {search ? ` matching "${search}"` : ''}
            </p>
          )}
        </div>

        {!loading && designs.length > 0 && (
          <div className="sm:ml-auto relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search designs…"
              className="pl-8 pr-8 py-2 rounded-lg text-sm
                bg-white dark:bg-slate-800
                border border-slate-200 dark:border-slate-700
                text-slate-700 dark:text-slate-200
                placeholder-slate-400 dark:placeholder-slate-500
                focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400
                transition-colors w-full sm:w-56"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Skeleton ─────────────────────────────────────────────────── */}
      {loading && (
        <div className="space-y-3">
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────────── */}
      {!loading && designs.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="relative mb-5">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-100 to-violet-100
              dark:from-indigo-900/30 dark:to-violet-900/30
              flex items-center justify-center shadow-inner">
              <Inbox className="w-9 h-9 text-indigo-400 dark:text-indigo-500" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-indigo-600
              flex items-center justify-center shadow-md">
              <PlusCircle className="w-4 h-4 text-white" />
            </div>
          </div>
          <h3 className="text-slate-700 dark:text-slate-200 font-bold text-lg mb-2">No designs yet</h3>
          <p className="text-slate-400 text-sm mb-6 max-w-xs">
            Generate your first AI-powered system architecture and it will appear here.
          </p>
          <button
            onClick={() => navigate('/design')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold
              text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-200 dark:shadow-indigo-900/40"
          >
            <PlusCircle className="w-4 h-4" />
            Create First Design
          </button>
        </div>
      )}

      {/* ── No search results ────────────────────────────────────────── */}
      {!loading && designs.length > 0 && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">No designs match "{search}"</p>
          <button onClick={() => setSearch('')} className="mt-2 text-indigo-500 text-xs hover:underline">
            Clear search
          </button>
        </div>
      )}

      {/* ── Cards ────────────────────────────────────────────────────── */}
      {!loading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((entry, index) => (
            <DesignCard
              key={entry.id}
              entry={entry}
              index={index}
              expanded={expanded}
              onToggle={toggleExpand}
              onNewDesign={() => navigate('/design')}
              onShare={handleShare}
            />
          ))}
        </div>
      )}
      </div>
    </Layout>
  );
}
