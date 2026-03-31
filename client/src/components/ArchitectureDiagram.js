/**
 * ArchitectureDiagram
 *
 * Renders a Mermaid diagram and provides SVG + PNG export.
 *
 * ─── WHY BLANK EXPORTS HAPPEN WHEN SWITCHING DIAGRAMS ────────────────────────
 *
 * Switching tabs (Architecture ↔ Workflow) unmounts the old component and
 * mounts a fresh one. Several independent bugs then converge:
 *
 * Bug 1 — Layout timing
 *   setRendered(true) fires immediately after `container.innerHTML = svg`.
 *   At that exact moment the browser has parsed the DOM but has NOT run layout
 *   yet. So getBoundingClientRect() → {width:0, height:0}. The canvas is
 *   allocated at 0×0 pixels → blank PNG. The SVG file has width="0" height="0"
 *   → blank file.
 *   FIX → wait two requestAnimationFrame ticks (one to commit the DOM, one for
 *   the browser to compute layout) before setting rendered=true.
 *   Extra safety: add a 300 ms delay on the export buttons themselves.
 *
 * Bug 2 — html2canvas doesn't render SVG elements
 *   html2canvas has no SVG renderer. It walks the DOM and recreates elements
 *   using its own drawing engine, which simply skips <svg> nodes. The result
 *   is a correctly-sized white rectangle.
 *   FIX → drop html2canvas for PNG. Use the same SVG serialization path as the
 *   SVG export, then draw the serialized SVG onto a canvas via new Image().
 *
 * Bug 3 — CDATA-wrapped <style> breaks standalone SVG
 *   XMLSerializer preserves <![CDATA[...]]> literally. Browsers do NOT execute
 *   CDATA-wrapped CSS when the SVG is used as img.src or opened as a file.
 *   FIX → strip <![CDATA[ ... ]]> wrappers after serializing.
 *
 * Bug 4 — Race condition on rapid tab switches
 *   When tabs switch quickly, the previous mermaid.render() call is still in
 *   flight. Its callback fires after the new component mounts, writing stale
 *   SVG into the new container. The export then captures the wrong diagram.
 *   FIX → cancellation flag per effect invocation. The callback checks whether
 *   it was cancelled before touching the DOM.
 *
 * Bug 5 — Stale Mermaid scratch element
 *   Mermaid renders into a hidden scratch element identified by the safeId.
 *   If a previous render with the same ID was not fully cleaned up, the new
 *   render returns the old cached SVG.
 *   FIX → append a per-render counter to the safeId so it is always unique.
 *
 * Bug 6 — <foreignObject> from htmlLabels: true
 *   Browsers refuse to render <foreignObject> when SVG is used as img.src.
 *   FIX → htmlLabels: false (plain SVG <text> nodes).
 */

import React, { useEffect, useRef, useId, useState, useCallback } from 'react';
import mermaid from 'mermaid';

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    primaryColor: '#f8fafc', // slate-50
    primaryBorderColor: '#6366f1', // indigo-500
    primaryTextColor: '#1e293b', // slate-800
    lineColor: '#94a3b8', // slate-400
    secondaryColor: '#f1f5f9', // slate-100
    tertiaryColor: '#ffffff',
    noteBkgColor: '#fff9c4',
    noteTextColor: '#333',
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    fontSize: '13px',
    // Flowchart specific
    nodeBorder: '#e2e8f0',
    clusterBkg: '#f8fafc',
    clusterBorder: '#cbd5e1',
    edgeLabelBackground: '#ffffff',
  },
  flowchart: {
    useMaxWidth: true,
    htmlLabels: false,
    curve: 'basis',
    nodeSpacing: 50,
    rankSpacing: 50,
    padding: 20,
  },
});

// ── Global render counter — makes every safeId unique across all calls ─────────
let renderCount = 0;

// ── Utility ───────────────────────────────────────────────────────────────────
function triggerDownload(url, filename) {
  const a = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

/**
 * waitForLayout()
 *
 * Resolves after two requestAnimationFrame ticks.
 *
 * One rAF tick: DOM mutations committed.
 * Two rAF ticks: browser has computed layout (widths / heights available).
 *
 * We need two because rAF fires before paint but also before the layout
 * phase on the first tick in some browsers.
 */
function waitForLayout() {
  return new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

/**
 * wait(ms) — explicit delay as a safety net for slow render environments.
 */
function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * buildExportSvg(svgEl)
 *
 * Produces an export-safe SVG string from a live DOM <svg> element.
 *
 * Steps:
 *   1. Measure real pixel dimensions via getBoundingClientRect()
 *   2. Clone the element (never mutate live DOM)
 *   3. Stamp pixel width/height on the clone
 *   4. Ensure xmlns attribute is present (required for standalone SVG files)
 *   5. Insert a white background <rect> as the first child
 *   6. XMLSerializer → string
 *   7. Strip CDATA wrappers (see Bug 3 above)
 *
 * Returns { svgString, width, height } or null if dimensions are zero.
 */
function buildExportSvg(svgEl) {
  const { width, height } = svgEl.getBoundingClientRect();

  console.log('[Export] getBoundingClientRect →', { width, height });

  if (!width || !height) {
    console.error('[Export] Zero dimensions — layout not ready yet');
    return null;
  }

  const clone = svgEl.cloneNode(true);

  clone.setAttribute('width',  String(width));
  clone.setAttribute('height', String(height));

  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }

  // White background rect — SVG is transparent by default
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('width',  '100%');
  bg.setAttribute('height', '100%');
  bg.setAttribute('fill',   'white');
  clone.insertBefore(bg, clone.firstChild);

  let svgString = new XMLSerializer().serializeToString(clone);

  // Strip CDATA so browsers execute the <style> content when the SVG is used
  // as img.src or opened as a standalone file (Bug 3)
  svgString = svgString
    .replace(/<!\[CDATA\[/g, '')
    .replace(/\]\]>/g, '');

  return { svgString, width, height };
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function ArchitectureDiagram({ diagram }) {
  const containerRef  = useRef(null);
  const diagramId     = useId();

  const [error,     setError]     = useState('');
  const [rendered,  setRendered]  = useState(false);
  const [exporting, setExporting] = useState(false);

  // ── Render ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!diagram || !containerRef.current) return;

    // Cancellation flag — if the component unmounts or diagram changes while
    // mermaid.render() is still running, we discard the stale result (Bug 4)
    let cancelled = false;

    // Unique ID per render call prevents Mermaid from returning cached output
    // from a previous call with the same ID (Bug 5)
    const safeId = `mermaid${diagramId.replace(/:/g, '-')}${++renderCount}`;

    async function render() {
      try {
        setError('');
        setRendered(false);

        // Clear stale content before issuing a new render — prevents a flash
        // of the old diagram while the new one is being generated
        if (containerRef.current) {
          containerRef.current.innerHTML = '';
        }

        console.log('[Mermaid] Starting render, safeId:', safeId);
        const { svg } = await mermaid.render(safeId, diagram);
        console.log('[Mermaid] render() complete, SVG length:', svg.length);

        // Guard: discard result if the component was unmounted or the diagram
        // changed before this async call resolved
        if (cancelled || !containerRef.current) {
          console.log('[Mermaid] Render cancelled or container gone, discarding');
          return;
        }

        containerRef.current.innerHTML = svg;

        const svgEl = containerRef.current.querySelector('svg');
        if (!svgEl) {
          console.error('[Mermaid] No <svg> found after innerHTML inject');
          return;
        }

        // Set responsive width — height follows automatically
        svgEl.setAttribute('width', '100%');
        svgEl.removeAttribute('height');     // let the browser compute it
        svgEl.style.height = 'auto';

        console.log('[Mermaid] SVG injected into DOM ✓');

        // Wait for the browser to run layout before enabling export buttons
        // (Bug 1 fix — two rAF ticks ensure getBoundingClientRect is non-zero)
        await waitForLayout();

        // Extra 300 ms safety net: Mermaid sometimes defers finalising its
        // SVG output (animating edge paths, etc.) by a frame or two more
        await wait(300);

        if (!cancelled) {
          const rect = svgEl.getBoundingClientRect();
          console.log('[Mermaid] Post-layout dimensions:', rect.width, '×', rect.height);
          setRendered(true);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('[Mermaid] Render error:', err);
          setError('Could not render the architecture diagram.');
        }
      }
    }

    render();

    // Cleanup: mark this render as stale so its async callback is a no-op
    return () => {
      cancelled = true;
      console.log('[Mermaid] Effect cleanup — render cancelled');
    };
  }, [diagram, diagramId]);

  // ── SVG export ──────────────────────────────────────────────────────────────
  const exportSVG = useCallback(() => {
    const svgEl = containerRef.current?.querySelector('svg');

    if (!svgEl) {
      console.error('[Export SVG] No <svg> element found in container');
      return;
    }
    console.log('[Export SVG] SVG element found ✓');

    const result = buildExportSvg(svgEl);
    if (!result) return;

    console.log('[Export SVG] String length:', result.svgString.length, '✓');

    const blob = new Blob([result.svgString], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(URL.createObjectURL(blob), 'architecture-diagram.svg');
    console.log('[Export SVG] Download triggered ✓');
  }, []);

  // ── PNG export ──────────────────────────────────────────────────────────────
  //
  // Pipeline:
  //   Serialize SVG (same path as SVG export, CDATA stripped)
  //     → data:image/svg+xml URL
  //     → load into new Image()
  //     → draw onto <canvas> at 2× scale
  //     → canvas.toBlob → download
  //
  // We intentionally do NOT use html2canvas here. html2canvas walks the DOM
  // and recreates elements with its own engine — it skips <svg> nodes entirely,
  // producing a white rectangle (Bug 2).
  //
  const exportPNG = useCallback(async () => {
    const svgEl = containerRef.current?.querySelector('svg');

    if (!svgEl) {
      console.error('[Export PNG] No <svg> element found in container');
      return;
    }
    console.log('[Export PNG] SVG element found ✓');

    setExporting(true);

    try {
      const result = buildExportSvg(svgEl);
      if (!result) return;

      const { svgString, width, height } = result;
      console.log('[Export PNG] Dimensions:', width, '×', height);

      // data: URL is more reliable than blob: URL as img.src across browsers
      const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

      await new Promise((resolve, reject) => {
        const img    = new Image();
        const scale  = 2;

        img.onload = () => {
          console.log('[Export PNG] Image loaded, drawing to canvas…');

          const canvas  = document.createElement('canvas');
          canvas.width  = width  * scale;
          canvas.height = height * scale;

          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(blob => {
            if (!blob) {
              reject(new Error('canvas.toBlob returned null'));
              return;
            }
            triggerDownload(URL.createObjectURL(blob), 'architecture-diagram.png');
            console.log('[Export PNG] Download triggered ✓');
            resolve();
          }, 'image/png');
        };

        img.onerror = err => {
          console.error('[Export PNG] Image failed to load:', err);
          reject(err);
        };

        img.src = dataUrl;
      });
    } catch (err) {
      console.error('[Export PNG] Failed:', err);
    } finally {
      setExporting(false);
    }
  }, []);

  // ── JSX ─────────────────────────────────────────────────────────────────────
  if (error) {
    return <div className="diagram-error"><p>{error}</p></div>;
  }

  return (
    <div className="diagram-wrapper">
      {/* Spinner shown while Mermaid is rendering */}
      {!rendered && !error && (
        <div className="flex items-center justify-center py-8 text-slate-400 text-sm gap-2">
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10"
              stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor"
              d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Rendering diagram…
        </div>
      )}

      {/* Container where Mermaid injects the SVG */}
      <div ref={containerRef} className="diagram-container" />

      {/* Export buttons — only shown after render + layout are fully complete */}
      {rendered && (
        <div className="diagram-export-bar">
          <span className="diagram-export-label">Export:</span>

          <button
            className="diagram-export-btn"
            onClick={exportSVG}
            disabled={exporting}
          >
            SVG
          </button>

          <button
            className="diagram-export-btn"
            onClick={exportPNG}
            disabled={exporting}
          >
            {exporting ? 'Exporting…' : 'PNG'}
          </button>
        </div>
      )}
    </div>
  );
}
