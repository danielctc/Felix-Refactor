import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import compareTheCloudLogo from '@/assets/compare-the-cloud-logo.png';
import { extractContentFromReportJSON, ExtractedPdfContent } from './pdf-content-extractor';
import '@/styles/pdf-export.css';

export interface PdfExportOptionsV2 {
  filename?: string;
  elementSelector?: string;
  userName?: string;
  userEmail?: string;
  reportData?: any; // Thesys JSON content
}

/**
 * Capture a chart element as a high-resolution image
 */
async function captureChartAsImage(element: HTMLElement): Promise<string | null> {
  if (!element) {
    return null;
  }

  // Wait for chart animations and rendering to complete
  await new Promise(resolve => setTimeout(resolve, 500));

  try {
    const canvas = await html2canvas(element, {
      backgroundColor: '#ffffff',
      scale: 2,
      useCORS: true,
      logging: false,
      allowTaint: true,
      windowWidth: 1200,
      windowHeight: 800,
      onclone: (clonedDoc, clonedElement) => {
        // Set white background on cloned element
        clonedElement.style.backgroundColor = '#ffffff';
        
        // Remove any background images
        const allElements = clonedElement.querySelectorAll('*');
        allElements.forEach((el: any) => {
          if (el.style) {
            el.style.backgroundImage = 'none';
          }
        });
        
        // Ensure SVGs are visible
        const svgs = clonedDoc.querySelectorAll('svg');
        svgs.forEach(svg => {
          const rect = svg.getBoundingClientRect();
          if (rect.width > 0) svg.setAttribute('width', rect.width.toString());
          if (rect.height > 0) svg.setAttribute('height', rect.height.toString());
        });
      }
    });
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error('Failed to capture chart:', error);
    return null;
  }
}

/**
 * Sanitize text for PDF rendering
 */
function sanitizeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/→/g, ' > ')
    .replace(/←/g, ' < ')
    .replace(/•/g, '* ')
    .replace(/…/g, '...')
    .replace(/"/g, '"')
    .replace(/"/g, '"')
    .replace(/'/g, "'")
    .replace(/'/g, "'")
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/™/g, '(TM)')
    .replace(/®/g, '(R)')
    .replace(/©/g, '(C)')
    .replace(/\*\*/g, '')
    .replace(/#{1,6}\s*/g, '');
}

/**
 * Format chart name from data attribute to readable title
 */
function formatChartName(name: string): string {
  return name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Load logo as base64 from imported asset
 */
async function loadLogoAsBase64(): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (e) {
        console.warn('Could not convert logo to base64:', e);
        resolve('');
      }
    };
    img.onerror = () => {
      console.warn('Could not load logo image');
      resolve('');
    };
    img.src = compareTheCloudLogo;
  });
}

/**
 * Add page header with confidential marking and user info
 */
function addPageHeader(
  pdf: jsPDF,
  pageWidth: number,
  margin: number,
  userName: string,
  userEmail: string,
  logoBase64: string
) {
  // Black header bar
  pdf.setFillColor(0, 0, 0);
  pdf.rect(0, 0, pageWidth, 12, 'F');

  // Add logo to header (left side) or fallback to text
  if (logoBase64) {
    try {
      pdf.addImage(logoBase64, 'PNG', margin, 1.5, 25, 9);
    } catch (e) {
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(255, 255, 255);
      pdf.text('CTC', margin, 8);
    }
  } else {
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('CTC', margin, 8);
  }

  // PRIVATE AND CONFIDENTIAL (right side, red)
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(220, 38, 38);
  pdf.text('PRIVATE AND CONFIDENTIAL', pageWidth - margin, 5, { align: 'right' });

  // User info bar
  pdf.setFillColor(249, 250, 251);
  pdf.rect(0, 12, pageWidth, 8, 'F');

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 116, 139);
  pdf.text(`Prepared for: ${userName} (${userEmail})`, margin, 17);

  // Date on right
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
  pdf.text(dateStr, pageWidth - margin, 17, { align: 'right' });
}

/**
 * Add page footer with page number and confidential note
 */
function addPageFooter(
  pdf: jsPDF,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  pageNum: number,
  totalPages: number,
  userName: string
) {
  // Footer line
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.3);
  pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

  // Confidential note (left)
  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(148, 163, 184);
  pdf.text(`For ${userName} only - Do not distribute`, margin, pageHeight - 10);

  // Page number (center)
  pdf.text(`Page ${pageNum} of ${totalPages}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
}

/**
 * Extract report data from page elements (fallback for when no JSON is available)
 */
function extractReportDataFromDOM(element: HTMLElement): ExtractedPdfContent {
  const result: ExtractedPdfContent = {
    title: 'Report',
    subtitle: undefined,
    executiveSummary: { intro: '', points: [] },
    miniCards: [],
    keyFindings: [],
    recommendations: [],
    comparisonTable: [],
    sections: [],
  };

  // Title
  const titleSelectors = ['h1', 'h2', 'h3.text-2xl', '[class*="CardTitle"]'];
  for (const sel of titleSelectors) {
    const el = element.querySelector(sel);
    if (el?.textContent?.trim()) {
      result.title = sanitizeText(el.textContent.trim());
      break;
    }
  }

  // Subtitle
  const subtitleEl = element.querySelector('h3 + p, [class*="CardDescription"]');
  if (subtitleEl?.textContent?.trim()) {
    result.subtitle = sanitizeText(subtitleEl.textContent.trim());
  }

  // Extract all paragraph content for summary
  const paragraphs = element.querySelectorAll('p, .prose p, article p');
  const paragraphTexts = Array.from(paragraphs)
    .map((p: Element) => sanitizeText(p.textContent?.trim() || ''))
    .filter(text => text.length > 30);
  
  if (paragraphTexts.length > 0) {
    result.executiveSummary.intro = paragraphTexts[0];
    result.executiveSummary.points = paragraphTexts.slice(1, 10);
  }

  // Extract list items
  const listItems = element.querySelectorAll('ul li, ol li');
  Array.from(listItems).forEach((li: Element) => {
    const text = sanitizeText(li.textContent?.trim() || '');
    if (text.length > 20 && result.executiveSummary.points.length < 15) {
      result.executiveSummary.points.push(text);
    }
  });

  // Extract cards with metrics
  const cards = element.querySelectorAll('.rounded-lg.border:not([data-pdf-chart])');
  cards.forEach((card: Element) => {
    if (card.querySelector('[data-pdf-chart]')) return;
    
    const title = card.querySelector('h4, h3, [class*="Title"]');
    const value = card.querySelector('.text-2xl, .text-3xl, .font-bold');
    
    if (title && value) {
      result.miniCards.push({
        title: sanitizeText(title.textContent?.trim() || ''),
        subtitle: '',
        metricLabel: '',
        metricValue: sanitizeText(value.textContent?.trim() || ''),
      });
    }
  });

  // Extract table data
  const tables = element.querySelectorAll('table');
  tables.forEach((table: Element) => {
    const rows = table.querySelectorAll('tbody tr, tr:not(:first-child)');
    rows.forEach((row: Element) => {
      const cells = row.querySelectorAll('td');
      if (cells.length >= 2) {
        result.comparisonTable.push({
          dimension: sanitizeText(cells[0]?.textContent?.trim() || ''),
          col1: sanitizeText(cells[1]?.textContent?.trim() || ''),
          col2: cells.length >= 3 ? sanitizeText(cells[2]?.textContent?.trim() || '') : '',
        });
      }
    });
  });

  return result;
}

/**
 * Add PDF export mode class to hide backgrounds during capture
 */
function enablePdfExportMode() {
  document.body.classList.add('pdf-export-mode');
  
  // Also hide specific background elements
  const overlays = document.querySelectorAll('.halftone-overlay, [class*="background"]');
  overlays.forEach((el: Element) => {
    (el as HTMLElement).dataset.pdfHidden = 'true';
    (el as HTMLElement).style.setProperty('display', 'none', 'important');
  });
}

/**
 * Remove PDF export mode class
 */
function disablePdfExportMode() {
  document.body.classList.remove('pdf-export-mode');
  
  // Restore hidden elements
  const hidden = document.querySelectorAll('[data-pdf-hidden="true"]');
  hidden.forEach((el: Element) => {
    delete (el as HTMLElement).dataset.pdfHidden;
    (el as HTMLElement).style.removeProperty('display');
  });
}

/**
 * Main PDF export function - V2 with charts and user info
 */
export async function exportPageToPdfV2(options: PdfExportOptionsV2 = {}) {
  const {
    filename = 'report.pdf',
    elementSelector = 'main',
    userName = 'User',
    userEmail = '',
    reportData
  } = options;

  const element = document.querySelector(elementSelector) as HTMLElement;
  if (!element) {
    throw new Error(`Could not find element: ${elementSelector}`);
  }

  console.log('Starting PDF V2 export with data-driven approach...');

  // Enable PDF export mode to hide backgrounds
  enablePdfExportMode();

  try {
    // Wait for charts to fully render
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Load logo from imported asset
    const logoBase64 = await loadLogoAsBase64();

    // Extract content - prefer JSON data, fall back to DOM extraction
    let data: ExtractedPdfContent;
    if (reportData) {
      console.log('Using JSON data for PDF extraction');
      data = extractContentFromReportJSON(reportData);
    } else {
      console.log('Falling back to DOM extraction');
      data = extractReportDataFromDOM(element);
    }
    
    console.log('Extracted report data:', {
      title: data.title,
      summaryPoints: data.executiveSummary.points.length,
      miniCards: data.miniCards.length,
      findings: data.keyFindings.length,
      recommendations: data.recommendations.length,
    });

    // Capture charts
    const chartSelectors = [
      '[data-pdf-chart="tech-fit-map"]',
      '[data-pdf-chart="signal-curve"]',
      '[data-pdf-chart="value-map"]',
      '[data-pdf-chart="capability-ladder"]',
      '[data-pdf-chart="feature-priority-grid"]',
      '[data-pdf-chart="signal-horizon"]',
      '[data-pdf-chart="gantt-chart"]',
      '[data-pdf-chart="adoption-s-curve"]',
      '[data-pdf-chart="adoption-bell-curve"]',
    ];

    const fallbackChartSelectors = [
      '.recharts-wrapper',
      '.recharts-responsive-container',
    ];

    const chartImages: Array<{ name: string; image: string }> = [];
    const capturedChartIds = new Set<string>();

    // First try data-pdf-chart selectors
    for (const selector of chartSelectors) {
      const elements = document.querySelectorAll(selector);
      for (let i = 0; i < elements.length; i++) {
        const chartEl = elements[i] as HTMLElement;
        const chartId = chartEl.getAttribute('data-pdf-chart') || `chart-${i}`;
        
        if (capturedChartIds.has(chartId)) continue;
        capturedChartIds.add(chartId);
        
        const parentCard = chartEl.closest('.rounded-lg.border, [class*="Card"]');
        const chartTitle = parentCard?.querySelector('h3, h4, [class*="CardTitle"]')?.textContent?.trim() || 
                           formatChartName(chartId);

        try {
          const image = await captureChartAsImage(chartEl);
          if (image) {
            chartImages.push({ name: sanitizeText(chartTitle), image });
            console.log(`Captured chart: ${chartTitle}`);
          }
        } catch (e) {
          console.warn(`Failed to capture chart ${selector}:`, e);
        }
      }
    }

    // If no charts found with data-pdf-chart, try fallback selectors
    if (chartImages.length === 0) {
      console.log('No data-pdf-chart elements found, trying fallback selectors...');
      for (const selector of fallbackChartSelectors) {
        const elements = document.querySelectorAll(selector);
        for (let i = 0; i < elements.length; i++) {
          const chartEl = elements[i] as HTMLElement;
          
          const parentCard = chartEl.closest('.rounded-lg.border, [class*="Card"]');
          const chartTitle = parentCard?.querySelector('h3, h4, [class*="CardTitle"]')?.textContent?.trim() || 
                             `Chart ${chartImages.length + 1}`;

          try {
            const elementToCapture = (parentCard as HTMLElement) || chartEl;
            const image = await captureChartAsImage(elementToCapture);
            if (image) {
              chartImages.push({ name: sanitizeText(chartTitle), image });
              console.log(`Captured fallback chart: ${chartTitle}`);
            }
          } catch (e) {
            console.warn(`Failed to capture fallback chart:`, e);
          }
        }
      }
    }

    console.log(`Captured ${chartImages.length} charts total`);

    // Create PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (2 * margin);
    const contentStartY = 28;
    const lineHeight = 5; // Consistent line height

    // Calculate total pages for footer
    let totalPages = 2; // Cover + TOC
    if (data.executiveSummary.points.length > 0) totalPages++;
    if (data.miniCards.length > 0) totalPages++;
    totalPages += chartImages.length;
    if (data.keyFindings.length > 0 || data.comparisonTable.length > 0) totalPages++;
    if (data.recommendations.length > 0) totalPages++;

    // ============ COVER PAGE ============
    // Gradient background
    const gradientSteps = 100;
    const stripHeight = pageHeight / gradientSteps;

    for (let i = 0; i < gradientSteps; i++) {
      const ratio = i / gradientSteps;
      const r = 255;
      const g = Math.round(191 - (85 * ratio));
      const b = 0;
      pdf.setFillColor(r, g, b);
      pdf.rect(0, i * stripHeight, pageWidth, stripHeight + 0.5, 'F');
    }

    // Add logo to cover (centered, larger)
    try {
      const logoWidth = 80;
      const logoX = (pageWidth - logoWidth) / 2;
      pdf.addImage(logoBase64, 'PNG', logoX, 25, logoWidth, 30);
    } catch (e) {
      console.warn('Could not add logo to cover');
    }

    // CONFIDENTIAL banner at top
    pdf.setFillColor(220, 38, 38);
    pdf.rect(pageWidth - 60, 10, 50, 8, 'F');
    pdf.setFontSize(7);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('CONFIDENTIAL', pageWidth - 35, 15, { align: 'center' });

    // Title
    const titleY = pageHeight / 2 - 10;
    pdf.setFontSize(28);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    const titleLines = pdf.splitTextToSize(data.title, contentWidth - 20);
    pdf.text(titleLines, pageWidth / 2, titleY, { align: 'center' });

    // Subtitle
    if (data.subtitle) {
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(255, 255, 255);
      const subtitleLines = pdf.splitTextToSize(data.subtitle, contentWidth - 30);
      pdf.text(subtitleLines, pageWidth / 2, titleY + (titleLines.length * 12) + 8, { align: 'center' });
    }

    // User info box at bottom
    const userBoxY = pageHeight - 50;
    pdf.setFillColor(0, 0, 0, 0.3);
    pdf.roundedRect(margin + 20, userBoxY, contentWidth - 40, 25, 3, 3, 'F');

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(255, 255, 255);
    pdf.text('Prepared exclusively for:', pageWidth / 2, userBoxY + 8, { align: 'center' });

    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    pdf.text(userName, pageWidth / 2, userBoxY + 15, { align: 'center' });

    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text(userEmail, pageWidth / 2, userBoxY + 21, { align: 'center' });

    // Date
    const dateStr = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    pdf.setFontSize(10);
    pdf.text(dateStr, pageWidth / 2, pageHeight - 15, { align: 'center' });

    // Page 1 footer
    pdf.setFontSize(7);
    pdf.setTextColor(255, 255, 255, 0.7);
    pdf.text('Page 1', pageWidth / 2, pageHeight - 8, { align: 'center' });

    // ============ TABLE OF CONTENTS ============
    pdf.addPage();
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');

    addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);

    let tocY = contentStartY + 10;

    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Table of Contents', margin, tocY);
    tocY += 12;

    pdf.setFillColor(59, 130, 246);
    pdf.rect(margin, tocY, 45, 2, 'F');
    tocY += 15;

    // Build TOC entries with accurate page numbers
    const tocEntries: Array<{ title: string; page: number }> = [];
    let currentPage = 3;

    if (data.executiveSummary.points.length > 0) {
      tocEntries.push({ title: 'Executive Summary', page: currentPage++ });
    }
    if (data.miniCards.length > 0) {
      tocEntries.push({ title: 'Key Metrics', page: currentPage++ });
    }

    // Add chart pages to TOC
    chartImages.forEach((chart) => {
      tocEntries.push({ title: chart.name, page: currentPage++ });
    });

    if (data.keyFindings.length > 0 || data.comparisonTable.length > 0) {
      tocEntries.push({ title: 'Key Findings & Analysis', page: currentPage++ });
    }
    if (data.recommendations.length > 0) {
      tocEntries.push({ title: 'Recommendations', page: currentPage++ });
    }

    // Render TOC
    pdf.setFontSize(11);
    tocEntries.forEach((entry, index) => {
      if (index % 2 === 0) {
        pdf.setFillColor(249, 250, 251);
        pdf.rect(margin, tocY - 4, contentWidth, 10, 'F');
      }

      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      pdf.text(entry.title, margin + 3, tocY + 2);

      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(59, 130, 246);
      pdf.text(entry.page.toString(), pageWidth - margin - 5, tocY + 2, { align: 'right' });

      tocY += 10;
    });

    addPageFooter(pdf, pageWidth, pageHeight, margin, 2, totalPages, userName);

    // ============ EXECUTIVE SUMMARY ============
    let pageNum = 3;

    if (data.executiveSummary.points.length > 0) {
      pdf.addPage();
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');

      addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);

      let y = contentStartY + 5;

      pdf.setFontSize(22);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Executive Summary', margin, y);
      y += 10;

      pdf.setFillColor(59, 130, 246);
      pdf.rect(margin, y, 40, 2, 'F');
      y += 12;

      if (data.executiveSummary.intro) {
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(51, 65, 85);
        const introLines = pdf.splitTextToSize(data.executiveSummary.intro, contentWidth);
        pdf.text(introLines, margin, y);
        y += introLines.length * lineHeight + 8;
      }

      data.executiveSummary.points.forEach((point) => {
        if (y > pageHeight - 30) {
          addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum, totalPages, userName);
          pdf.addPage();
          pdf.setFillColor(255, 255, 255);
          pdf.rect(0, 0, pageWidth, pageHeight, 'F');
          addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);
          y = contentStartY;
        }

        pdf.setFillColor(59, 130, 246);
        pdf.circle(margin + 2, y - 1, 1.5, 'F');

        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(30, 41, 59);
        const pointLines = pdf.splitTextToSize(point, contentWidth - 8);
        pdf.text(pointLines, margin + 6, y);
        y += pointLines.length * lineHeight + 5;
      });

      addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum++, totalPages, userName);
    }

    // ============ KEY METRICS ============
    if (data.miniCards.length > 0) {
      pdf.addPage();
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');

      addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);

      let y = contentStartY + 5;

      pdf.setFontSize(22);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Key Metrics', margin, y);
      y += 10;

      pdf.setFillColor(59, 130, 246);
      pdf.rect(margin, y, 30, 2, 'F');
      y += 15;

      const cardWidth = (contentWidth - 8) / 2;
      const cardHeight = 40;

      data.miniCards.forEach((card, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const x = margin + (col * (cardWidth + 8));
        const cardY = y + (row * (cardHeight + 8));

        if (cardY + cardHeight > pageHeight - 25) return;

        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(0.3);
        pdf.roundedRect(x, cardY, cardWidth, cardHeight, 2, 2, 'S');

        pdf.setFillColor(251, 191, 36);
        pdf.rect(x, cardY, 2, cardHeight, 'F');

        let cardContentY = cardY + 10;

        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        pdf.text(card.title.substring(0, 35), x + 6, cardContentY);
        cardContentY += 6;

        if (card.subtitle) {
          pdf.setFontSize(8);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(100, 116, 139);
          pdf.text(card.subtitle.substring(0, 40), x + 6, cardContentY);
          cardContentY += 8;
        }

        if (card.metricLabel) {
          pdf.setFontSize(7);
          pdf.text(card.metricLabel.toUpperCase(), x + 6, cardContentY);
          cardContentY += 5;
        }

        pdf.setFontSize(16);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        pdf.text(card.metricValue.substring(0, 20), x + 6, cardContentY);
      });

      addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum++, totalPages, userName);
    }

    // ============ CHART PAGES ============
    for (const chart of chartImages) {
      pdf.addPage();
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');

      addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);

      let y = contentStartY + 5;

      // Chart title
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      const chartTitleLines = pdf.splitTextToSize(chart.name, contentWidth);
      pdf.text(chartTitleLines, margin, y);
      y += chartTitleLines.length * 7 + 5;

      pdf.setFillColor(59, 130, 246);
      pdf.rect(margin, y, 35, 2, 'F');
      y += 10;

      // Add chart image
      try {
        const imgWidth = contentWidth;
        const imgHeight = (pageHeight - y - 30);
        pdf.addImage(chart.image, 'PNG', margin, y, imgWidth, Math.min(imgHeight, 150));
      } catch (e) {
        pdf.setFontSize(10);
        pdf.setTextColor(148, 163, 184);
        pdf.text('Chart could not be rendered', margin, y + 20);
      }

      addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum++, totalPages, userName);
    }

    // ============ KEY FINDINGS ============
    if (data.keyFindings.length > 0 || data.comparisonTable.length > 0) {
      pdf.addPage();
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');

      addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);

      let y = contentStartY + 5;

      pdf.setFontSize(22);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Key Findings', margin, y);
      y += 10;

      pdf.setFillColor(59, 130, 246);
      pdf.rect(margin, y, 30, 2, 'F');
      y += 12;

      data.keyFindings.forEach((finding) => {
        if (y > pageHeight - 35) {
          addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum, totalPages, userName);
          pdf.addPage();
          pdf.setFillColor(255, 255, 255);
          pdf.rect(0, 0, pageWidth, pageHeight, 'F');
          addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);
          y = contentStartY;
        }

        pdf.setFillColor(251, 191, 36);
        pdf.circle(margin + 2, y + 1, 1.5, 'F');

        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        const titleLines = pdf.splitTextToSize(finding.title, contentWidth - 8);
        pdf.text(titleLines, margin + 6, y + 2);
        y += titleLines.length * 4 + 2;

        if (finding.description && finding.description !== finding.title) {
          pdf.setFontSize(9);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(100, 116, 139);
          const descLines = pdf.splitTextToSize(finding.description, contentWidth - 8);
          pdf.text(descLines, margin + 6, y);
          y += descLines.length * 4 + 6;
        }
      });

      // Add comparison table if exists
      if (data.comparisonTable.length > 0 && y < pageHeight - 80) {
        y += 8;
        pdf.setFontSize(16);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        pdf.text('Comparison', margin, y);
        y += 8;

        pdf.setFillColor(241, 245, 249);
        pdf.rect(margin, y, contentWidth, 7, 'F');

        const col1W = contentWidth * 0.35;
        const col2W = contentWidth * 0.325;

        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(51, 65, 85);
        pdf.text('Dimension', margin + 2, y + 4.5);
        pdf.text('Option 1', margin + col1W + 2, y + 4.5);
        pdf.text('Option 2', margin + col1W + col2W + 2, y + 4.5);
        y += 7;

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7);

        data.comparisonTable.slice(0, 8).forEach((row, idx) => {
          if (idx % 2 === 0) {
            pdf.setFillColor(249, 250, 251);
            pdf.rect(margin, y, contentWidth, 6, 'F');
          }

          pdf.setTextColor(30, 41, 59);
          pdf.text(row.dimension.substring(0, 25), margin + 2, y + 4);
          pdf.text(row.col1.substring(0, 25), margin + col1W + 2, y + 4);
          pdf.text(row.col2.substring(0, 25), margin + col1W + col2W + 2, y + 4);
          y += 6;
        });
      }

      addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum++, totalPages, userName);
    }

    // ============ RECOMMENDATIONS ============
    if (data.recommendations.length > 0) {
      pdf.addPage();
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');

      addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);

      let y = contentStartY + 5;

      pdf.setFontSize(22);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Recommendations', margin, y);
      y += 10;

      pdf.setFillColor(59, 130, 246);
      pdf.rect(margin, y, 40, 2, 'F');
      y += 12;

      data.recommendations.forEach((rec, idx) => {
        if (y > pageHeight - 35) {
          addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum, totalPages, userName);
          pdf.addPage();
          pdf.setFillColor(255, 255, 255);
          pdf.rect(0, 0, pageWidth, pageHeight, 'F');
          addPageHeader(pdf, pageWidth, margin, userName, userEmail, logoBase64);
          y = contentStartY;
        }

        // Number badge
        pdf.setFillColor(59, 130, 246);
        pdf.circle(margin + 3, y + 1, 4, 'F');
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(255, 255, 255);
        pdf.text((idx + 1).toString(), margin + 3, y + 2.5, { align: 'center' });

        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        const titleLines = pdf.splitTextToSize(rec.title, contentWidth - 12);
        pdf.text(titleLines, margin + 10, y + 2);
        y += titleLines.length * 4 + 2;

        if (rec.description && rec.description !== rec.title) {
          pdf.setFontSize(9);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(100, 116, 139);
          const descLines = pdf.splitTextToSize(rec.description, contentWidth - 12);
          pdf.text(descLines, margin + 10, y);
          y += descLines.length * 4 + 8;
        }
      });

      addPageFooter(pdf, pageWidth, pageHeight, margin, pageNum++, totalPages, userName);
    }

    console.log('PDF V2 generated successfully');
    pdf.save(filename);

    return { success: true, filename };
  } finally {
    // Always restore the page state
    disablePdfExportMode();
  }
}
