import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getSharedDesign } from '../api/design';
import { exportPDF } from '../utils/exportPDF';
import ArchitectureDiagram from '../components/ArchitectureDiagram';
import { buildDiagram, buildWorkflowDiagram } from '../utils/buildDiagram';
import {
  GitBranch,
  Server,
  Database,
  Code2,
  ChevronDown,
  ChevronUp,
  Layers,
  FileDown,
  Cpu,
  TrendingUp,
  ShieldCheck,
  Workflow,
} from 'lucide-react';

// ── Collapsible section (mirrors DesignPage) ──────────────────────────────────
function Section({ icon: Icon, title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700
      shadow-sm overflow-hidden">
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

// ── Skeleton ──────────────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3].map(n => (
        <div key={n} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200
          dark:border-slate-700 p-6">
          <div className="h-3 w-32 bg-slate-200 dark:bg-slate-700 rounded mb-4" />
          <div className="space-y-2">
            <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-3 w-5/6 bg-slate-200 dark:bg-slate-700 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function SharedDesignPage() {
  const { shareToken } = useParams();
  const [entry, setEntry]               = useState(null);
  const [loading, setLoading]           = useState(true);
  const [notFound, setNotFound]         = useState(false);
  const [exporting, setExporting]       = useState(false);
  const [diagramTab, setDiagramTab]     = useState('architecture');
  const [selectedWorkflow, setSelectedWorkflow] = useState(0);
  const resultsRef = useRef(null);

  async function handleExportPDF() {
    if (!resultsRef.current) return;
    setExporting(true);
    try {
      await exportPDF(resultsRef.current, 'system-design.pdf');
    } catch {
      // silently fail on the public page (no toast context available here)
      console.error('PDF export failed');
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    async function load() {
      try {
        const data = await getSharedDesign(shareToken);
        setEntry(data);
      } catch (err) {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [shareToken]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-200">

      {/* Top bar */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700
        sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Layers className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
              AI System Design Mentor
            </span>
          </div>
          <Link
            to="/signup"
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white
              bg-indigo-600 hover:bg-indigo-700 transition-colors"
          >
            Try it free
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">

        {loading && <Skeleton />}

        {notFound && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">
              This shared design link is invalid or has expired.
            </p>
            <Link
              to="/signup"
              className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white
                bg-indigo-600 hover:bg-indigo-700 transition-colors"
            >
              Create your own designs
            </Link>
          </div>
        )}

        {entry && (
          <div ref={resultsRef}>
            {/* Header */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200
              dark:border-slate-700 shadow-sm p-6">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                Shared System Design
              </p>
              <h1 className="text-slate-800 dark:text-slate-100 font-bold text-lg leading-snug">
                {entry.idea}
              </h1>
            </div>

            {/* ── Diagram section with tab switcher ── */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200
              dark:border-slate-700 shadow-sm overflow-hidden">

              {/* Tab bar */}
              <div className="flex items-center gap-1 px-4 pt-4 pb-0">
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

              <div className="border-t border-slate-200 dark:border-slate-700 mx-4" />

              {diagramTab === 'workflow' && entry.result.workflows?.length > 1 && (
                <div className="px-6 pt-3 pb-0">
                  <div className="flex flex-wrap gap-2">
                    {entry.result.workflows.map((wf, i) => (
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
                  {entry.result.workflows[selectedWorkflow]?.description && (
                    <p className="mt-2 text-xs text-slate-400 dark:text-slate-500 italic">
                      {entry.result.workflows[selectedWorkflow].description}
                    </p>
                  )}
                </div>
              )}

              <div className="px-6 pb-6 pt-4">
                {diagramTab === 'architecture'
                  ? <ArchitectureDiagram key="arch" diagram={buildDiagram(entry.result)} />
                  : <ArchitectureDiagram
                      key={`flow-${selectedWorkflow}`}
                      diagram={buildWorkflowDiagram(entry.result, selectedWorkflow)}
                    />
                }
              </div>

              <p className="px-6 pb-4 text-xs text-slate-400 dark:text-slate-500">
                {diagramTab === 'architecture'
                  ? 'Shows the static component structure and data-flow connections between services.'
                  : `Shows the step-by-step flow${entry.result.workflows?.length > 1 ? ` — ${entry.result.workflows.length} workflows detected` : ''}.`
                }
              </p>
            </div>

            <Section icon={Server} title="Architecture Overview">
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed
                bg-slate-50 dark:bg-slate-900/50 rounded-lg p-4 border-l-4 border-indigo-400">
                {entry.result.architecture}
              </p>
            </Section>

            <Section icon={Server} title="Services">
              <div className="flex flex-wrap gap-2">
                {entry.result.services.map((s, i) => (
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
                {entry.result.database.map((table, i) => (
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
                {entry.result.apis.map((api, i) => (
                  <li key={i} className="flex items-center gap-3 bg-slate-900 dark:bg-slate-950 rounded-lg px-4 py-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                    <code className="text-emerald-400 text-xs font-mono">{api}</code>
                  </li>
                ))}
              </ul>
            </Section>

            {entry.result.techStack && (
              <Section icon={Cpu} title="Tech Stack">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Object.entries(entry.result.techStack).map(([category, items]) => (
                    <div key={category}>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 capitalize">
                        {category}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((item, i) => (
                          <span key={i} className="inline-flex items-center px-2.5 py-1 rounded-full
                            text-xs font-medium
                            bg-purple-50 dark:bg-purple-900/30
                            text-purple-700 dark:text-purple-300
                            border border-purple-100 dark:border-purple-800">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            )}

            {entry.result.scaling && (
              <Section icon={TrendingUp} title="Scaling Strategy">
                <ul className="space-y-2.5">
                  {entry.result.scaling.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {entry.result.security && (
              <Section icon={ShieldCheck} title="Security Recommendations">
                <ul className="space-y-2.5">
                  {entry.result.security.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* CTA */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-6 text-center">
              <p className="text-white font-semibold text-base mb-1">
                Want to design your own systems with AI?
              </p>
              <p className="text-indigo-200 text-sm mb-4">
                Sign up free and generate professional system designs in seconds.
              </p>
              <Link
                to="/signup"
                className="inline-flex items-center px-5 py-2.5 rounded-lg text-sm font-semibold
                  bg-white text-indigo-700 hover:bg-indigo-50 transition-colors shadow-sm"
              >
                Get started for free
              </Link>
            </div>

            {/* Export PDF */}
            <div className="flex justify-end">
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

          </div>
        )}

      </main>
    </div>
  );
}
