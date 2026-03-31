/**
 * exportPDF(element, filename)
 *
 * ─── HOW IT WORKS ────────────────────────────────────────────────────────────
 *
 * 1. html2canvas walks the DOM element and paints it onto a <canvas>.
 *    scale:2 doubles the pixel density so text and lines stay crisp in the PDF.
 *
 * 2. We read the canvas as a PNG data URL.
 *
 * 3. jsPDF creates an A4 document (portrait, mm units).
 *    The content width fills the page minus left/right margins.
 *
 * 4. If the rendered content is taller than one A4 page, we slice the canvas
 *    into page-height strips and add each strip as a separate PDF page.
 *    This avoids content being cropped or scaled down so small it's unreadable.
 *
 * ─── PAGE GEOMETRY ───────────────────────────────────────────────────────────
 *
 *   A4 portrait in jsPDF (mm):  210 × 297
 *   margin:                     10 mm on each side
 *   usable width:               190 mm
 *   usable height per page:     277 mm  (297 − 10 top − 10 bottom)
 *
 *   scale factor (canvas px → mm):
 *     imgWidth  = 190 mm
 *     pxPerMm   = canvas.width / imgWidth
 *     imgHeight = canvas.height / pxPerMm
 *
 * @param {HTMLElement} element   - The DOM node to capture
 * @param {string}      filename  - Output file name (should end with .pdf)
 */
export async function exportPDF(element, filename = 'system-design.pdf') {
  // Dynamic imports keep these large libraries out of the initial bundle —
  // they're only downloaded when the user actually clicks "Export PDF".
  const html2canvas         = (await import('html2canvas')).default;
  const { jsPDF }           = await import('jspdf');

  // ── 1. Capture the element ─────────────────────────────────────────────────
  const canvas = await html2canvas(element, {
    scale: 2,              // 2× pixel density for sharp output
    useCORS: true,         // allow cross-origin images (e.g. Mermaid SVG data URLs)
    logging: false,
    backgroundColor: '#f8fafc',  // slate-50 — prevents transparent background in PDF
  });

  const imgData = canvas.toDataURL('image/png');

  // ── 2. Set up the PDF document ─────────────────────────────────────────────
  const PDF_WIDTH   = 210;  // A4 mm
  const PDF_HEIGHT  = 297;  // A4 mm
  const MARGIN      = 10;   // mm on every side

  const usableWidth  = PDF_WIDTH  - MARGIN * 2;  // 190 mm
  const usableHeight = PDF_HEIGHT - MARGIN * 2;  // 277 mm

  // How many mm does one canvas pixel represent?
  const pxPerMm  = canvas.width / usableWidth;

  // Total image height in mm
  const imgHeightMm = canvas.height / pxPerMm;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── 3. Slice across pages if needed ───────────────────────────────────────
  //
  // Each iteration adds one page worth of content. We track how many mm of
  // the image we've already placed (`yOffset`) and advance by `usableHeight`
  // each time.
  //
  //  ┌─────────────── canvas (full height) ───────────────────┐
  //  │░░░░░░░░░░░ page 1 slice (usableHeight mm) ░░░░░░░░░░░░│
  //  │────────────────────────────────────────────────────────│
  //  │░░░░░░░░░░░ page 2 slice (usableHeight mm) ░░░░░░░░░░░░│
  //  │────────────────────────────────────────────────────────│
  //  │░░░░░░░░░░░ page 3 slice (remainder)       ░░░░░░░░░░░░│
  //  └────────────────────────────────────────────────────────┘
  //
  // addImage() accepts (imgData, format, x, y, w, h) where x/y is where the
  // image's top-left is placed on the page. To show only the current slice we
  // pass a negative y offset equal to how far down the image we already are.

  let yOffset = 0;
  let isFirstPage = true;

  while (yOffset < imgHeightMm) {
    if (!isFirstPage) pdf.addPage();
    isFirstPage = false;

    // Place the image so that the current slice aligns with the top margin.
    // Negative y shifts the image "up", revealing the next section.
    pdf.addImage(
      imgData,
      'PNG',
      MARGIN,                   // x: left margin
      MARGIN - yOffset,         // y: top margin, offset for current page
      usableWidth,              // w: fill usable width
      imgHeightMm,              // h: full image height (PDF clips to page bounds)
    );

    yOffset += usableHeight;
  }

  pdf.save(filename);
}
