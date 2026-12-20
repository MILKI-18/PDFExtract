import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

interface SampleSection {
  title: string;
  subtitle: string;
  category: string;
  accentHex: [number, number, number];
  kind: 'cover' | 'toc' | 'summary' | 'invoice' | 'schedule' | 'diagram' | 'table' | 'clause' | 'signature';
  bullets: string[];
}

const SAMPLE_PAGES: SampleSection[] = [
  {
    title: 'Harborline Office Renovation',
    subtitle: 'Complete 20-Page Project Dossier — 2026 Edition',
    category: 'Cover Sheet',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'cover',
    bullets: [
      'Client: Northgate Commercial Properties LLC',
      'Location: 440 Pier Street, Suite 300, Seattle, WA',
      'Prepared by: Alder & Co. Architecture Studio',
      'Reference: HL-2026-DOSSIER-REV3',
    ],
  },
  {
    title: 'Table of Contents',
    subtitle: 'Section index for pages 1 through 20',
    category: 'Index',
    accentHex: [0.15, 0.22, 0.35],
    kind: 'toc',
    bullets: [
      '01. Cover & Project Reference',
      '03. Executive Brief & Budget Overview',
      '05. Phase 1 Architectural Invoice #2026-0412',
      '08. Structural Milestone Schedule',
      '12. Floorplan Wing B Schematic',
      '16. Lighting & Materials Specification',
      '19. Terms, Warranties & Insurance',
      '20. Final Sign-Off & Authorization',
    ],
  },
  {
    title: 'Executive Brief',
    subtitle: 'Scope objectives and renovation timeline',
    category: 'Overview',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'summary',
    bullets: [
      'Convert 14,200 sq ft open loft into modular collaboration suites.',
      'Upgrade HVAC distribution to meet low-energy target benchmarks.',
      'Preserve exposed timber ceiling beams and harbor-facing glazing.',
      'Maintain phased tenant access across the south corridor.',
    ],
  },
  {
    title: 'Stakeholder Directory',
    subtitle: 'Primary project contacts and escalation paths',
    category: 'Directory',
    accentHex: [0.22, 0.31, 0.44],
    kind: 'table',
    bullets: [
      'Project Sponsor — Hannah Lindholm (hlindholm@northgate.example)',
      'Lead Architect — David Okafor (dokafor@alderstudio.example)',
      'Structural Eng. — Priya Nair (pnair@bayvieweng.example)',
      'Site Super — Tomas Herrera (therrera@pacificbuild.example)',
    ],
  },
  {
    title: 'Invoice #2026-0412',
    subtitle: 'Phase 1 Architectural & Permit Documentation Fees',
    category: 'Accounting',
    accentHex: [0.06, 0.46, 0.34],
    kind: 'invoice',
    bullets: [
      'Schematic Design & Site Survey .......... $18,500.00',
      'City Building Permit Package ............ $6,200.00',
      'Mechanical Coordination Review .......... $4,800.00',
      'Reimbursable Plotting & Couriers ........ $420.00',
    ],
  },
  {
    title: 'Budget Allocation Summary',
    subtitle: 'Capital distribution by discipline',
    category: 'Accounting',
    accentHex: [0.06, 0.46, 0.34],
    kind: 'table',
    bullets: [
      'Architectural & Interiors ............... $142,000 (28%)',
      'Mechanical, Electrical & Plumbing ....... $168,500 (33%)',
      'Structural & Acoustic Framing ........... $94,000 (19%)',
      'Contingency Reserve ..................... $102,500 (20%)',
    ],
  },
  {
    title: 'Permit Clearance Notes',
    subtitle: 'Municipal review responses dated March 14, 2026',
    category: 'Compliance',
    accentHex: [0.32, 0.25, 0.56],
    kind: 'summary',
    bullets: [
      'Fire egress corridor width confirmed at 48 inches minimum.',
      'Sprinkler coverage drawings approved pending final inspection.',
      'Accessible restroom turning radius verified at 60 inches.',
      'Exterior signage variance withdrawn from Phase 1 scope.',
    ],
  },
  {
    title: 'Structural Milestone Schedule',
    subtitle: '16-week construction phasing calendar',
    category: 'Schedule',
    accentHex: [0.76, 0.38, 0.08],
    kind: 'schedule',
    bullets: [
      'Weeks 01–03: Selective demolition & dust barriers',
      'Weeks 04–07: Steel framing & acoustic partitions',
      'Weeks 08–11: MEP rough-in & ceiling grid layout',
      'Weeks 12–16: Millwork, glazing & commissioning',
    ],
  },
  {
    title: 'Site Logistics Plan',
    subtitle: 'Freight elevator access and delivery windows',
    category: 'Operations',
    accentHex: [0.22, 0.31, 0.44],
    kind: 'summary',
    bullets: [
      'Freight elevator reservations required 48 hours prior.',
      'Material staging limited to Bay 2 between 6:00 AM and 10:00 AM.',
      'Debris haul-out occurs Tuesdays and Fridays after 5:30 PM.',
      'Visitor badges issued at main lobby reception desk.',
    ],
  },
  {
    title: 'Acoustic Performance Targets',
    subtitle: 'STC ratings across room classifications',
    category: 'Engineering',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'table',
    bullets: [
      'Executive Boardroom (Suite 301) ......... STC 52 target',
      'Private Phone Booths (4 units) .......... STC 48 target',
      'Team Workshop Rooms (3 units) ........... STC 45 target',
      'Open Studio Corridor .................... Absorption NRC 0.85',
    ],
  },
  {
    title: 'HVAC Zoning Brief',
    subtitle: 'Dedicated heat-recovery ventilation overview',
    category: 'Engineering',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'summary',
    bullets: [
      'Six independently metered temperature zones across Floor 3.',
      'CO2 demand-controlled ventilation for all conference rooms.',
      'MERV-13 filtration upgraded across primary air handlers.',
      'Night setback schedules integrated with building BMS.',
    ],
  },
  {
    title: 'Floorplan Wing B Schematic',
    subtitle: 'Preliminary layout showing meeting rooms & circulation',
    category: 'Drawing',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'diagram',
    bullets: [
      'Scale: Not to scale (reference schematic only).',
      'North perimeter dedicated to quiet work desks.',
      'Central core houses pantry, lockers, and print alcove.',
      'Glass acoustic walls along east harbor elevation.',
    ],
  },
  {
    title: 'Electrical Load Summary',
    subtitle: 'Panel allocations for workstations and kitchen',
    category: 'Engineering',
    accentHex: [0.22, 0.31, 0.44],
    kind: 'table',
    bullets: [
      'Panel LP-3A (General Lighting) .......... 42.5 kVA',
      'Panel PP-3B (Workstation Circuits) ...... 68.0 kVA',
      'Panel PP-3C (Pantry & Appliances) ....... 24.0 kVA',
      'Spare Capacity Reserved ................. 18.5 kVA',
    ],
  },
  {
    title: 'Certificate of Liability Summary',
    subtitle: 'Contractor coverage verification sheet',
    category: 'Insurance',
    accentHex: [0.32, 0.25, 0.56],
    kind: 'summary',
    bullets: [
      'General Liability: $2,000,000 per occurrence / $4,000,000 agg.',
      'Workers Compensation: Statutory limits verified through Dec 2026.',
      'Commercial Auto: $1,000,000 combined single limit.',
      'Additional Insured endorsement lists Northgate Properties LLC.',
    ],
  },
  {
    title: 'Furniture & Millwork Schedule',
    subtitle: 'Long-lead procurement items and vendors',
    category: 'Procurement',
    accentHex: [0.76, 0.38, 0.08],
    kind: 'table',
    bullets: [
      'White Oak Reception Desk ................ 8 wk lead time',
      'Acoustic Felt Baffle Panels ............. 5 wk lead time',
      'Modular Conference Tables (3x) .......... 6 wk lead time',
      'Task Seating (48 units) ................. 3 wk lead time',
    ],
  },
  {
    title: 'Lighting & Materials Spec',
    subtitle: 'Color temperatures and surface finishes',
    category: 'Interiors',
    accentHex: [0.06, 0.46, 0.34],
    kind: 'summary',
    bullets: [
      'Linear pendant fixtures: 3500K neutral white, 90+ CRI.',
      'Flooring: Low-VOC loop carpet tile in cool slate tone.',
      'Walls: Matte eggshell archival white (#F6F7F9 equivalent).',
      'Hardware: Brushed stainless steel levers, satin finish.',
    ],
  },
  {
    title: 'IT & Low-Voltage Checklist',
    subtitle: 'Structured cabling and access control requirements',
    category: 'Technology',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'summary',
    bullets: [
      'Dual Cat6A drops at each desk and conference wall plate.',
      'Ceiling-mounted Wi-Fi access points across 5 coverage zones.',
      'Keycard readers at main entry, server closet, and loading door.',
      'Rack UPS backup sized for 30 minutes of core switch uptime.',
    ],
  },
  {
    title: 'Quality Inspection Protocol',
    subtitle: 'Punch-list criteria prior to substantial completion',
    category: 'Compliance',
    accentHex: [0.22, 0.31, 0.44],
    kind: 'table',
    bullets: [
      'Mechanical balancing report verified within 5% of design CFM.',
      'Door hardware alignment and latching tested on all 22 openings.',
      'Paint touch-up audit conducted under daylight and task lighting.',
      'O&M manuals compiled in indexed digital archive.',
    ],
  },
  {
    title: 'General Terms & Warranties',
    subtitle: 'Standard one-year workmanship coverage',
    category: 'Legal',
    accentHex: [0.32, 0.25, 0.56],
    kind: 'clause',
    bullets: [
      '1. Contractor warrants all labor and installed assemblies for 12 months.',
      '2. Change orders require written approval prior to field execution.',
      '3. Payment terms are Net 30 days from receipt of approved invoice.',
      '4. Disputes resolved via mediation before formal arbitration.',
    ],
  },
  {
    title: 'Final Authorization & Sign-Off',
    subtitle: 'Execution page for Phase 1 approval',
    category: 'Signatures',
    accentHex: [0.118, 0.251, 0.686],
    kind: 'signature',
    bullets: [
      'By signing below, both parties approve the scope outlined in this dossier.',
      'Separate pages (such as Page 5 Invoice or Page 20 Signature) may be extracted and sent individually.',
    ],
  },
];

/**
 * Generates a real, multi-section 20-page PDF document right in the browser
 * so users can immediately test picking and sending a single page (e.g., Page 5).
 */
export async function generateSample20PagePdf(): Promise<{ bytes: Uint8Array; filename: string }> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const pageWidth = 595.28; // A4 width in pt
  const pageHeight = 841.89; // A4 height in pt
  const margin = 52;

  SAMPLE_PAGES.forEach((section, index) => {
    const pageNum = index + 1;
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    const [r, g, b] = section.accentHex;
    const accent = rgb(r, g, b);
    const ink = rgb(0.06, 0.09, 0.16);
    const muted = rgb(0.39, 0.45, 0.55);
    const hairline = rgb(0.86, 0.89, 0.93);
    const softBg = rgb(0.96, 0.97, 0.99);

    // Subtle crisp top bar on cover, clean hairline on interior pages
    if (section.kind === 'cover') {
      page.drawRectangle({ x: 0, y: pageHeight - 16, width: pageWidth, height: 16, color: accent });
      page.drawRectangle({
        x: margin,
        y: 120,
        width: pageWidth - margin * 2,
        height: 410,
        color: softBg,
        borderColor: hairline,
        borderWidth: 1,
      });

      page.drawText('PROJECT DOSSIER  ·  2026', {
        x: margin + 36,
        y: 472,
        size: 10,
        font: fontBold,
        color: accent,
      });
      page.drawText('Harborline Office', {
        x: margin + 36,
        y: 412,
        size: 38,
        font: fontBold,
        color: ink,
      });
      page.drawText('Renovation', {
        x: margin + 36,
        y: 368,
        size: 38,
        font: fontBold,
        color: ink,
      });
      page.drawText(section.subtitle, {
        x: margin + 36,
        y: 326,
        size: 14,
        font: fontRegular,
        color: muted,
      });

      page.drawLine({
        start: { x: margin + 36, y: 294 },
        end: { x: pageWidth - margin - 36, y: 294 },
        thickness: 1,
        color: hairline,
      });

      section.bullets.forEach((line, i) => {
        page.drawText(line, {
          x: margin + 36,
          y: 256 - i * 28,
          size: 11.5,
          font: fontRegular,
          color: ink,
        });
      });

      page.drawText('Tip: Try extracting Page 5 (Invoice) or Page 20 (Signature) and sending it as a single PDF.', {
        x: margin,
        y: 78,
        size: 9.5,
        font: fontRegular,
        color: muted,
      });
    } else {
      // Header bar
      page.drawText(`HARBORLINE DOSSIER  ·  ${section.category.toUpperCase()}`, {
        x: margin,
        y: pageHeight - 46,
        size: 8.5,
        font: fontBold,
        color: accent,
      });
      page.drawText(`PAGE ${String(pageNum).padStart(2, '0')} OF 20`, {
        x: pageWidth - margin - 76,
        y: pageHeight - 46,
        size: 8.5,
        font: fontMono,
        color: muted,
      });
      page.drawLine({
        start: { x: margin, y: pageHeight - 60 },
        end: { x: pageWidth - margin, y: pageHeight - 60 },
        thickness: 1,
        color: hairline,
      });

      // Giant readable page number badge (top-right inside content)
      page.drawText(String(pageNum).padStart(2, '0'), {
        x: pageWidth - margin - 52,
        y: pageHeight - 122,
        size: 36,
        font: fontBold,
        color: rgb(0.90, 0.92, 0.95),
      });

      // Title + subtitle
      page.drawText(section.title, {
        x: margin,
        y: pageHeight - 114,
        size: 26,
        font: fontBold,
        color: ink,
      });
      page.drawText(section.subtitle, {
        x: margin,
        y: pageHeight - 140,
        size: 12,
        font: fontRegular,
        color: muted,
      });

      let cursorY = pageHeight - 190;

      if (section.kind === 'invoice') {
        // Draw crisp invoice metadata block
        page.drawRectangle({
          x: margin,
          y: cursorY - 66,
          width: pageWidth - margin * 2,
          height: 76,
          color: softBg,
          borderColor: hairline,
          borderWidth: 1,
        });
        page.drawText('BILL TO', { x: margin + 18, y: cursorY - 12, size: 8, font: fontBold, color: muted });
        page.drawText('Northgate Commercial Properties LLC', {
          x: margin + 18,
          y: cursorY - 30,
          size: 11,
          font: fontBold,
          color: ink,
        });
        page.drawText('Accounts Payable · ap@northgate.example', {
          x: margin + 18,
          y: cursorY - 47,
          size: 9.5,
          font: fontRegular,
          color: muted,
        });

        page.drawText('DUE DATE', { x: pageWidth - margin - 130, y: cursorY - 12, size: 8, font: fontBold, color: muted });
        page.drawText('May 15, 2026', { x: pageWidth - margin - 130, y: cursorY - 30, size: 11, font: fontBold, color: ink });
        page.drawText('Terms: Net 30', { x: pageWidth - margin - 130, y: cursorY - 47, size: 9.5, font: fontRegular, color: muted });

        cursorY -= 116;

        page.drawText('LINE ITEM DESCRIPTION', { x: margin, y: cursorY, size: 8.5, font: fontBold, color: muted });
        page.drawText('AMOUNT (USD)', { x: pageWidth - margin - 72, y: cursorY, size: 8.5, font: fontBold, color: muted });
        page.drawLine({
          start: { x: margin, y: cursorY - 8 },
          end: { x: pageWidth - margin, y: cursorY - 8 },
          thickness: 1.2,
          color: ink,
        });
        cursorY -= 36;

        const invoiceRows = [
          ['Schematic Design & Site Survey (14,200 sq ft)', '$18,500.00'],
          ['City Building Permit Documentation Package', '$6,200.00'],
          ['Mechanical & HVAC Coordination Review', '$4,800.00'],
          ['Reimbursable Plotting, Scans & Couriers', '$420.00'],
        ];
        invoiceRows.forEach(([label, amount]) => {
          page.drawText(label, { x: margin, y: cursorY, size: 11, font: fontRegular, color: ink });
          page.drawText(amount, { x: pageWidth - margin - 72, y: cursorY, size: 11, font: fontMono, color: ink });
          page.drawLine({
            start: { x: margin, y: cursorY - 14 },
            end: { x: pageWidth - margin, y: cursorY - 14 },
            thickness: 0.7,
            color: hairline,
          });
          cursorY -= 40;
        });

        // Total due box
        cursorY -= 14;
        page.drawRectangle({
          x: pageWidth - margin - 210,
          y: cursorY - 18,
          width: 210,
          height: 52,
          color: accent,
        });
        page.drawText('TOTAL DUE', {
          x: pageWidth - margin - 194,
          y: cursorY + 14,
          size: 8.5,
          font: fontBold,
          color: rgb(0.86, 0.96, 0.92),
        });
        page.drawText('$29,920.00', {
          x: pageWidth - margin - 194,
          y: cursorY - 7,
          size: 18,
          font: fontBold,
          color: rgb(1, 1, 1),
        });

        page.drawText('Wire / ACH instructions available on request. Reference HL-2026-0412.', {
          x: margin,
          y: cursorY - 58,
          size: 9.5,
          font: fontRegular,
          color: muted,
        });
      } else if (section.kind === 'diagram') {
        // Architectural floorplan schematic
        const planX = margin;
        const planY = cursorY - 290;
        const planW = pageWidth - margin * 2;
        const planH = 290;
        page.drawRectangle({
          x: planX,
          y: planY,
          width: planW,
          height: planH,
          color: softBg,
          borderColor: ink,
          borderWidth: 1.5,
        });
        // Interior rooms
        page.drawRectangle({
          x: planX + 16,
          y: planY + 160,
          width: 170,
          height: 114,
          color: rgb(1, 1, 1),
          borderColor: accent,
          borderWidth: 1.2,
        });
        page.drawText('CONF. SUITE A', { x: planX + 34, y: planY + 216, size: 10, font: fontBold, color: accent });
        page.drawText('18 seats · STC 52', { x: planX + 34, y: planY + 198, size: 8.5, font: fontRegular, color: muted });

        page.drawRectangle({
          x: planX + 202,
          y: planY + 160,
          width: 273,
          height: 114,
          color: rgb(1, 1, 1),
          borderColor: hairline,
          borderWidth: 1,
        });
        page.drawText('OPEN COLLABORATION DESKS', { x: planX + 250, y: planY + 216, size: 10, font: fontBold, color: ink });
        // Mini desks
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 4; col++) {
            page.drawRectangle({
              x: planX + 226 + col * 58,
              y: planY + 174 + row * 22,
              width: 44,
              height: 12,
              color: softBg,
              borderColor: muted,
              borderWidth: 0.6,
            });
          }
        }

        page.drawRectangle({
          x: planX + 16,
          y: planY + 20,
          width: 120,
          height: 116,
          color: rgb(1, 1, 1),
          borderColor: hairline,
          borderWidth: 1,
        });
        page.drawText('PANTRY', { x: planX + 52, y: planY + 74, size: 9.5, font: fontBold, color: ink });

        page.drawRectangle({
          x: planX + 154,
          y: planY + 20,
          width: 150,
          height: 116,
          color: rgb(1, 1, 1),
          borderColor: hairline,
          borderWidth: 1,
        });
        page.drawText('FOCUS BOOTHS', { x: planX + 186, y: planY + 74, size: 9.5, font: fontBold, color: ink });

        page.drawRectangle({
          x: planX + 322,
          y: planY + 20,
          width: 153,
          height: 116,
          color: rgb(1, 1, 1),
          borderColor: accent,
          borderWidth: 1.2,
        });
        page.drawText('HARBOR LOUNGE', { x: planX + 350, y: planY + 74, size: 9.5, font: fontBold, color: accent });

        cursorY = planY - 38;
        section.bullets.forEach((line) => {
          page.drawText(`•  ${line}`, { x: margin, y: cursorY, size: 11, font: fontRegular, color: ink });
          cursorY -= 24;
        });
      } else if (section.kind === 'schedule') {
        const bars = [
          { label: '01. Demolition', start: 0, width: 0.22 },
          { label: '02. Framing', start: 0.18, width: 0.28 },
          { label: '03. MEP Rough-in', start: 0.42, width: 0.30 },
          { label: '04. Finishes', start: 0.66, width: 0.34 },
        ];
        const trackX = margin + 120;
        const trackW = pageWidth - margin * 2 - 120;
        bars.forEach((bar) => {
          page.drawText(bar.label, { x: margin, y: cursorY + 6, size: 10.5, font: fontBold, color: ink });
          page.drawRectangle({
            x: trackX,
            y: cursorY,
            width: trackW,
            height: 22,
            color: softBg,
            borderColor: hairline,
            borderWidth: 0.8,
          });
          page.drawRectangle({
            x: trackX + bar.start * trackW,
            y: cursorY + 2,
            width: bar.width * trackW,
            height: 18,
            color: accent,
          });
          cursorY -= 44;
        });

        cursorY -= 16;
        section.bullets.forEach((line) => {
          page.drawText(line, { x: margin, y: cursorY, size: 11, font: fontRegular, color: ink });
          cursorY -= 26;
        });
      } else if (section.kind === 'signature') {
        section.bullets.forEach((line) => {
          page.drawText(line, { x: margin, y: cursorY, size: 11.5, font: fontRegular, color: ink });
          cursorY -= 28;
        });

        cursorY -= 44;
        ['CLIENT AUTHORIZATION', 'ARCHITECT OF RECORD'].forEach((role) => {
          page.drawText(role, { x: margin, y: cursorY + 34, size: 8.5, font: fontBold, color: muted });
          page.drawLine({
            start: { x: margin, y: cursorY },
            end: { x: margin + 270, y: cursorY },
            thickness: 1,
            color: ink,
          });
          page.drawText('Signature & Printed Name', { x: margin, y: cursorY - 14, size: 8.5, font: fontRegular, color: muted });

          page.drawLine({
            start: { x: pageWidth - margin - 170, y: cursorY },
            end: { x: pageWidth - margin, y: cursorY },
            thickness: 1,
            color: ink,
          });
          page.drawText('Date', { x: pageWidth - margin - 170, y: cursorY - 14, size: 8.5, font: fontRegular, color: muted });
          cursorY -= 110;
        });
      } else {
        // Clean structured cards / rows
        section.bullets.forEach((item, i) => {
          page.drawRectangle({
            x: margin,
            y: cursorY - 18,
            width: pageWidth - margin * 2,
            height: 44,
            color: i % 2 === 0 ? softBg : rgb(1, 1, 1),
            borderColor: hairline,
            borderWidth: 0.7,
          });
          page.drawText(item, {
            x: margin + 16,
            y: cursorY - 1,
            size: section.kind === 'table' || section.kind === 'toc' ? 10.5 : 11,
            font: section.kind === 'table' || section.kind === 'toc' ? fontMono : fontRegular,
            color: ink,
          });
          cursorY -= 58;
        });

        // Subtle secondary editorial paragraph so each page feels substantial
        cursorY -= 18;
        page.drawText('SECTION NOTES', { x: margin, y: cursorY, size: 8.5, font: fontBold, color: accent });
        cursorY -= 20;
        page.drawText(
          `This sheet represents standalone Page ${pageNum} of the Harborline Renovation dossier.`,
          { x: margin, y: cursorY, size: 10.5, font: fontRegular, color: muted }
        );
        cursorY -= 18;
        page.drawText(
          'Use PageSend to extract only this single page as a clean, full-resolution PDF file.',
          { x: margin, y: cursorY, size: 10.5, font: fontRegular, color: muted }
        );
      }

      // Footer
      page.drawLine({
        start: { x: margin, y: 54 },
        end: { x: pageWidth - margin, y: 54 },
        thickness: 0.8,
        color: hairline,
      });
      page.drawText('Harborline Office Renovation · Ref HL-2026-DOSSIER-REV3', {
        x: margin,
        y: 36,
        size: 8.5,
        font: fontRegular,
        color: muted,
      });
      page.drawText(`${pageNum} / 20`, {
        x: pageWidth - margin - 34,
        y: 36,
        size: 8.5,
        font: fontMono,
        color: muted,
      });
    }
  });

  const bytes = await pdfDoc.save();
  return { bytes, filename: 'Harborline_Project_Dossier_2026.pdf' };
}
