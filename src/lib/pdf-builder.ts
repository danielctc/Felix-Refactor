import jsPDF from 'jspdf';

interface MiniCard {
  title: string;
  subtitle: string;
  metricLabel: string;
  metricValue: string;
}

interface ListItem {
  title: string;
  description: string;
}

interface TableRow {
  dimension: string;
  col1: string;
  col2: string;
}

interface ReportData {
  title: string;
  subtitle?: string;
  executiveSummary: {
    intro: string;
    points: string[];
  };
  miniCards: MiniCard[];
  keyFindings: ListItem[];
  comparisonTable: TableRow[];
  recommendations: ListItem[];
  references?: string;
  demoAvailability?: {
    title: string;
    badge: string;
    description: string;
    accessGuidance?: string;
    contact?: string;
    evidence?: Array<{
      summary: string;
      source: string;
      lastVerified: string;
      permalink: string;
    }>;
  };
}

/**
 * Replace special characters that jsPDF can't render
 */
function sanitizeTextForPdf(text: string): string {
  return text
    .replace(/→/g, ' > ')
    .replace(/←/g, ' < ')
    .replace(/↑/g, ' ^ ')
    .replace(/↓/g, ' v ')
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
    .replace(/©/g, '(C)');
}

/**
 * Extract report data from the page
 */
function extractReportData(element: any): ReportData {
  // Extract title from the main header card (h3 with the specific styling)
  const titleEl = element.querySelector('h3.font-semibold.tracking-tight.text-2xl');
  const title = sanitizeTextForPdf(titleEl?.textContent?.trim() || 'Report');
  
  // Extract subtitle from the p tag following the title
  const subtitleEl = element.querySelector('h3.font-semibold.tracking-tight.text-2xl + p');
  const subtitle = subtitleEl?.textContent?.trim() ? sanitizeTextForPdf(subtitleEl.textContent.trim()) : undefined;
  
  // Look for executive summary article
  const summaryArticle = element.querySelector('article.executive-summary');
  
  let summaryIntro = '';
  let summaryPoints: string[] = [];
  
  if (summaryArticle) {
    // Extract intro paragraph (remove markdown bold markers)
    const introEl = summaryArticle.querySelector('.executive-summary__intro');
    if (introEl) {
      summaryIntro = sanitizeTextForPdf(
        introEl.textContent?.trim()
          .replace(/\*\*/g, '') // Remove markdown bold
          .replace('Executive Summary', '') // Remove duplicate heading
          .trim() || ''
      );
    }
    
    // Extract list items
    const listItems = summaryArticle.querySelectorAll('.executive-summary__list li');
    summaryPoints = Array.from(listItems)
      .map((li: any) => sanitizeTextForPdf(li.textContent?.trim()))
      .filter(Boolean) as string[];
  }
  
  // Extract mini cards from report sections
  const miniCards: MiniCard[] = [];
  const cardElements = element.querySelectorAll('.report-section .rounded-lg.border.bg-card');
  
  cardElements.forEach((card: any) => {
    const titleEl = card.querySelector('h4');
    const subtitleEl = card.querySelector('p.text-sm.text-muted-foreground');
    const metricLabelEl = card.querySelector('p.text-xs.text-muted-foreground.uppercase');
    const metricValueEl = card.querySelector('p.text-2xl.font-semibold');
    
    if (titleEl && metricValueEl) {
      miniCards.push({
        title: sanitizeTextForPdf(titleEl.textContent?.trim() || ''),
        subtitle: sanitizeTextForPdf(subtitleEl?.textContent?.trim() || ''),
        metricLabel: sanitizeTextForPdf(metricLabelEl?.textContent?.trim() || ''),
        metricValue: sanitizeTextForPdf(metricValueEl.textContent?.trim() || '')
      });
    }
  });
  
  // Extract Key Findings
  const keyFindings: ListItem[] = [];
  const keyFindingsSection = Array.from(element.querySelectorAll('.report-section')).find(
    (section: any) => section.querySelector('h3')?.textContent?.includes('Key Findings')
  );
  
  if (keyFindingsSection) {
    const findingItems = (keyFindingsSection as any).querySelectorAll('.flex.gap-3.p-4');
    findingItems.forEach((item: any) => {
      const titleEl = item.querySelector('h4');
      const descEl = item.querySelector('p.text-sm.text-muted-foreground');
      
      if (titleEl) {
        keyFindings.push({
          title: sanitizeTextForPdf(titleEl.textContent?.trim() || ''),
          description: sanitizeTextForPdf(descEl?.textContent?.trim() || '')
        });
      }
    });
  }
  
  // Extract comparison table - find ALL tables and use the correct one
  const comparisonTable: TableRow[] = [];
  const allTables = element.querySelectorAll('table');
  console.log('Found tables:', allTables.length);
  
  // Look for the comparison table (typically has "Dimension" header or Nimble/Capsule)
  let comparisonTableEl = null;
  for (const table of allTables) {
    const headers = table.querySelectorAll('thead th');
    const headerText = Array.from(headers).map((h: any) => h.textContent?.trim().toLowerCase());
    console.log('Table headers:', headerText);
    
    if (headerText.includes('dimension') || headerText.includes('nimble') || headerText.includes('capsule')) {
      comparisonTableEl = table;
      break;
    }
  }
  
  if (comparisonTableEl) {
    const rows = comparisonTableEl.querySelectorAll('tbody tr');
    console.log('Comparison table rows:', rows.length);
    rows.forEach((row: any, index: number) => {
      const cells = row.querySelectorAll('td');
      if (cells.length >= 3) {
        const rowData = {
          dimension: sanitizeTextForPdf(cells[0].textContent?.trim() || ''),
          col1: sanitizeTextForPdf(cells[1].textContent?.trim() || ''),
          col2: sanitizeTextForPdf(cells[2].textContent?.trim() || '')
        };
        console.log(`Row ${index}:`, rowData);
        comparisonTable.push(rowData);
      }
    });
  } else {
    console.warn('No comparison table found!');
  }
  
  // Extract Recommendations
  const recommendations: ListItem[] = [];
  const recommendationsSection = Array.from(element.querySelectorAll('.report-section')).find(
    (section: any) => section.querySelector('h3')?.textContent?.includes('Recommendations')
  );
  
  if (recommendationsSection) {
    const recItems = (recommendationsSection as any).querySelectorAll('.flex.gap-3.p-4');
    recItems.forEach((item: any) => {
      const titleEl = item.querySelector('h4');
      const descEl = item.querySelector('p.text-sm.text-muted-foreground');
      
      if (titleEl) {
        recommendations.push({
          title: sanitizeTextForPdf(titleEl.textContent?.trim() || ''),
          description: sanitizeTextForPdf(descEl?.textContent?.trim() || '')
        });
      }
    });
  }
  
  // Extract References (Partner Alignment)
  let references = '';
  const referencesAlert = element.querySelector('[role="alert"] h5');
  if (referencesAlert && (referencesAlert.textContent?.includes('Partner Alignment') || referencesAlert.textContent?.includes('References'))) {
    const contentEl = referencesAlert.parentElement?.querySelector('.text-sm');
    if (contentEl) {
      references = sanitizeTextForPdf(contentEl.textContent?.trim() || '');
    }
  }
  
  // Extract Demo Availability - improved extraction
  let demoAvailability = undefined;
  
  // Try Card-based structure first
  const demoCards = element.querySelectorAll('[class*="Card"], .rounded-lg.border');
  console.log('Searching for Demo availability in', demoCards.length, 'cards');
  
  for (const card of demoCards) {
    const titleEl = card.querySelector('h3, [class*="CardTitle"]');
    const titleText = titleEl?.textContent?.trim() || '';
    console.log('Card title:', titleText);
    
    if (titleText.includes('Demo availability')) {
      console.log('Found Demo availability card');
      const badgeEl = card.querySelector('.rounded-full span, [class*="Badge"]');
      
      // Get all paragraphs in the card
      const allP = Array.from(card.querySelectorAll('p'));
      console.log('Found', allP.length, 'paragraphs');
      
      // First p after title is usually the format description
      const descEl = allP.find((p: any) => 
        p.textContent?.includes('Format:') || p.classList.contains('text-muted-foreground')
      ) as HTMLElement | undefined;
      
      // Find access guidance section
      const accessH4 = Array.from(card.querySelectorAll('h4')).find(
        (h: any) => h.textContent?.includes('Access guidance')
      );
      
      let accessGuidance = '';
      let contact = '';
      
      if (accessH4) {
        console.log('Found Access guidance heading');
        // Get all content between this h4 and the next h4
        let currentEl = (accessH4 as any).nextElementSibling;
        const accessParts: string[] = [];
        
        while (currentEl && currentEl.tagName !== 'H4') {
          if (currentEl.tagName === 'P') {
            const text = currentEl.textContent?.trim() || '';
            if (text.startsWith('Contact:')) {
              contact = text;
            } else if (text && !text.includes('Supporting evidence')) {
              accessParts.push(text);
            }
          }
          currentEl = currentEl.nextElementSibling;
        }
        
        accessGuidance = accessParts.join('\n');
        console.log('Extracted access guidance length:', accessGuidance.length);
        console.log('Extracted contact:', contact);
      }
      
      // Evidence
      const evidence: Array<{summary: string; source: string; lastVerified: string; permalink: string}> = [];
      const evidenceItems = card.querySelectorAll('li');
      console.log('Found', evidenceItems.length, 'evidence items');
      
      evidenceItems.forEach((item: any, idx: number) => {
        const summary = (item.querySelector('.font-medium, strong, b') as any)?.textContent?.trim();
        const spans = Array.from(item.querySelectorAll('span'));
        const source = (spans[0] as any)?.textContent?.trim();
        const lastVerified = spans.find((s: any) => 
          (s as any).textContent?.includes('Last verified')
        );
        const verifiedText = (lastVerified as any)?.textContent?.trim() || '';
        const link = (item.querySelector('a') as any)?.href || '';
        
        console.log(`Evidence ${idx}:`, { summary: summary?.substring(0, 30), source, verifiedText });
        
        if (summary) {
          evidence.push({
            summary: sanitizeTextForPdf(summary),
            source: sanitizeTextForPdf(source || ''),
            lastVerified: sanitizeTextForPdf(verifiedText),
            permalink: sanitizeTextForPdf(link)
          });
        }
      });
      
      demoAvailability = {
        title: sanitizeTextForPdf(titleText),
        badge: sanitizeTextForPdf((badgeEl as any)?.textContent?.trim() || ''),
        description: sanitizeTextForPdf((descEl as any)?.textContent?.trim() || ''),
        accessGuidance: sanitizeTextForPdf(accessGuidance),
        contact: sanitizeTextForPdf(contact),
        evidence: evidence.length > 0 ? evidence : undefined
      };
      
      console.log('Demo availability extracted:', {
        hasTitle: !!demoAvailability.title,
        hasBadge: !!demoAvailability.badge,
        hasDescription: !!demoAvailability.description,
        hasAccessGuidance: !!accessGuidance,
        hasContact: !!contact,
        evidenceCount: evidence.length
      });
      
      break;
    }
  }
  
  if (!demoAvailability) {
    console.warn('Demo availability section not found!');
  }
  
  return {
    title,
    subtitle,
    executiveSummary: {
      intro: summaryIntro,
      points: summaryPoints
    },
    miniCards,
    keyFindings,
    comparisonTable,
    recommendations,
    references,
    demoAvailability
  };
}

/**
 * Generate a styled PDF report
 */
export async function buildPdfFromContent(element: any, filename: string): Promise<void> {
  const data = extractReportData(element);
  
  console.log('Extracted report data:', data);
  
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 25;
  const contentWidth = pageWidth - (2 * margin);
  
  // --- TITLE PAGE ---
  
  // Create yellow to orange gradient background (simulated with thin strips)
  const gradientSteps = 100;
  const stripHeight = pageHeight / gradientSteps;
  
  for (let i = 0; i < gradientSteps; i++) {
    const ratio = i / gradientSteps;
    // Interpolate from yellow (255, 191, 0) to orange (255, 106, 0)
    const r = 255;
    const g = Math.round(191 - (85 * ratio)); // 191 -> 106
    const b = 0;
    
    pdf.setFillColor(r, g, b);
    pdf.rect(0, i * stripHeight, pageWidth, stripHeight, 'F');
  }
  
  // Add FELIX branding in white
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  pdf.text('FELIX', margin, margin);
  
  // Title - centered and large in white
  const titleY = pageHeight / 2 - 20;
  pdf.setFontSize(32);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  
  const titleLines = pdf.splitTextToSize(data.title, contentWidth - 20);
  const titleHeight = titleLines.length * 14;
  pdf.text(titleLines, pageWidth / 2, titleY, { align: 'center' });
  
  // Subtitle if available in white
  if (data.subtitle) {
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(255, 255, 255);
    const subtitleLines = pdf.splitTextToSize(data.subtitle, contentWidth - 30);
    pdf.text(subtitleLines, pageWidth / 2, titleY + titleHeight + 12, { align: 'center' });
  }
  
  // Decorative white line
  const lineY = titleY + titleHeight + (data.subtitle ? 25 : 15);
  pdf.setDrawColor(255, 255, 255);
  pdf.setLineWidth(0.5);
  pdf.line(pageWidth / 2 - 40, lineY, pageWidth / 2 + 40, lineY);
  
  // Date at bottom in white
  pdf.setFontSize(11);
  pdf.setTextColor(255, 255, 255);
  const dateStr = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  pdf.text(dateStr, pageWidth / 2, pageHeight - 25, { align: 'center' });
  
  // Add CTC logo to bottom left corner
  try {
    const doc = (globalThis as any).document;
    if (doc) {
      const logoImg = doc.querySelector('img[src*="ctc-logo"]') as any;
      if (logoImg && logoImg.complete) {
        const logoWidth = 30; // Width in PDF units
        const logoHeight = (logoImg.naturalHeight / logoImg.naturalWidth) * logoWidth; // Maintain aspect ratio
        const logoX = margin + 5; // Left padding
        const logoY = pageHeight - margin - logoHeight - 5; // Bottom padding
        
        pdf.addImage(logoImg.src, 'PNG', logoX, logoY, logoWidth, logoHeight);
      }
    }
  } catch (error) {
    console.warn('Could not add logo to PDF:', error);
  }
  
  // --- TABLE OF CONTENTS PAGE ---
  
  pdf.addPage();
  
  // Clean background
  pdf.setFillColor(255, 255, 255);
  pdf.rect(0, 0, pageWidth, pageHeight, 'F');
  
  // Header bar with FELIX branding
  pdf.setFillColor(0, 0, 0);
  pdf.rect(0, 0, pageWidth, 6, 'F');
  
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(255, 255, 255);
  pdf.text('FELIX', margin, 4.5);
  
  let tocY = margin + 10;
  
  // Section title
  pdf.setFontSize(28);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(15, 23, 42);
  pdf.text('Table of Contents', margin, tocY);
  tocY += 15;
  
  // Decorative underline
  pdf.setFillColor(59, 130, 246);
  pdf.rect(margin, tocY, 50, 2, 'F');
  tocY += 20;
  
  // Build table of contents entries
  const tocEntries: Array<{title: string, page: number}> = [];
  let currentPageNum = 3;
  
  if (data.executiveSummary.points.length > 0) {
    tocEntries.push({ title: 'Executive Summary', page: currentPageNum });
    currentPageNum++;
  }
  
  if (data.miniCards.length > 0) {
    tocEntries.push({ title: 'Key Metrics', page: currentPageNum });
    currentPageNum++;
  }
  
  if (data.keyFindings.length > 0 || data.comparisonTable.length > 0) {
    tocEntries.push({ title: 'Key Findings & Analysis', page: currentPageNum });
    currentPageNum++;
  }
  
  if (data.recommendations.length > 0) {
    tocEntries.push({ title: 'Recommendations', page: currentPageNum });
    currentPageNum++;
  }
  
  if (data.references) {
    tocEntries.push({ title: 'References', page: currentPageNum });
    currentPageNum++;
  }
  
  if (data.demoAvailability) {
    tocEntries.push({ title: 'Demo Availability', page: currentPageNum });
    currentPageNum++;
  }
  
  // Render TOC entries
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'normal');
  
  tocEntries.forEach((entry, index) => {
    // Alternating background
    if (index % 2 === 0) {
      pdf.setFillColor(249, 250, 251);
      pdf.rect(margin, tocY - 5, contentWidth, 14, 'F');
    }
    
    // Entry title
    pdf.setTextColor(30, 41, 59);
    pdf.text(entry.title, margin + 5, tocY + 3);
    
    // Page number
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(59, 130, 246);
    pdf.text(entry.page.toString(), pageWidth - margin - 10, tocY + 3);
    pdf.setFont('helvetica', 'normal');
    
    tocY += 14;
  });
  
    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 3', pageWidth / 2, pageHeight - 10, { align: 'center' });
  
  // --- EXECUTIVE SUMMARY PAGE ---
  
  if (data.executiveSummary.points.length > 0) {
    pdf.addPage();
    
    // Clean background
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    // Header bar with FELIX branding
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('FELIX', margin, 4.5);
    
    let currentY = margin + 5;
    
    // Section title
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Executive Summary', margin, currentY);
    currentY += 15;
    
    // Decorative underline
    pdf.setFillColor(59, 130, 246);
    pdf.rect(margin, currentY, 40, 2, 'F');
    currentY += 12;
    
    // Intro text if available
    if (data.executiveSummary.intro) {
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(51, 65, 85);
      
      const introLines = pdf.splitTextToSize(data.executiveSummary.intro, contentWidth);
      pdf.text(introLines, margin, currentY);
      currentY += introLines.length * 5 + 10;
    }
    
    // Key points
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(30, 41, 59);
    
    data.executiveSummary.points.forEach((point, index) => {
      // Check if we need a new page
      if (currentY > pageHeight - 40) {
        pdf.addPage();
        currentY = margin;
      }
      
      // Bullet point with custom styling
      pdf.setFillColor(59, 130, 246);
      pdf.circle(margin + 2, currentY - 1, 1.5, 'F');
      
      // Wrap text
      const pointLines = pdf.splitTextToSize(point, contentWidth - 8);
      pdf.text(pointLines, margin + 6, currentY);
      
      currentY += pointLines.length * 5 + 6;
    });
    
    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 2', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // --- KEY METRICS PAGE ---
  
  if (data.miniCards.length > 0) {
    pdf.addPage();
    
    // Clean background
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    // Header bar with FELIX branding
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('FELIX', margin, 4.5);
    
    let currentY = margin + 5;
    
    // Section title
    pdf.setFontSize(24);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Key Metrics', margin, currentY);
    currentY += 15;
    
    // Decorative underline
    pdf.setFillColor(59, 130, 246);
    pdf.rect(margin, currentY, 30, 2, 'F');
    currentY += 20;
    
    // Draw cards in a 2-column grid
    const cardWidth = (contentWidth - 8) / 2;
    const cardHeight = 45;
    const cardSpacing = 10;
    
    data.miniCards.forEach((card, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      
      const x = margin + (col * (cardWidth + cardSpacing));
      const y = currentY + (row * (cardHeight + cardSpacing));
      
      // Check if we need a new page
      if (y + cardHeight > pageHeight - 20) {
        pdf.addPage();
        currentY = margin;
        return;
      }
      
      // Card border with left accent
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'S');
      
      // Left accent bar
      pdf.setFillColor(251, 191, 36);
      pdf.rect(x, y, 2, cardHeight, 'F');
      
      // Card content
      let cardY = y + 12;
      
      // Title
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text(card.title, x + 8, cardY);
      cardY += 8;
      
      // Subtitle
      if (card.subtitle) {
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 116, 139);
        pdf.text(card.subtitle, x + 8, cardY);
        cardY += 10;
      } else {
        cardY += 4;
      }
      
      // Metric label
      if (card.metricLabel) {
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184);
        pdf.text(card.metricLabel.toUpperCase(), x + 8, cardY);
        cardY += 7;
      }
      
      // Metric value
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text(card.metricValue, x + 8, cardY);
    });
    
    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 4', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // --- KEY FINDINGS & ANALYSIS PAGE ---
  
  if (data.keyFindings.length > 0 || data.comparisonTable.length > 0) {
    pdf.addPage();
    
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('FELIX', margin, 4.5);
    
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('FELIX', margin, 4.5);
    
    let currentY = margin + 5;
    
    // Key Findings
    if (data.keyFindings.length > 0) {
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Key Findings', margin, currentY);
      currentY += 12;
      
      pdf.setFillColor(59, 130, 246);
      pdf.rect(margin, currentY, 28, 2, 'F');
      currentY += 10;
      
      data.keyFindings.forEach((finding) => {
        if (currentY > pageHeight - 50) {
          pdf.addPage();
          currentY = margin;
        }
        
        // Bullet
        pdf.setFillColor(251, 191, 36);
        pdf.circle(margin + 2, currentY + 1, 1.5, 'F');
        
        // Title
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        const titleLines = pdf.splitTextToSize(finding.title, contentWidth - 8);
        pdf.text(titleLines, margin + 6, currentY + 2);
        currentY += titleLines.length * 4 + 2;
        
        // Description
        if (finding.description) {
          pdf.setFontSize(9);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(100, 116, 139);
          const descLines = pdf.splitTextToSize(finding.description, contentWidth - 8);
          pdf.text(descLines, margin + 6, currentY);
          currentY += descLines.length * 3.5 + 6;
        }
      });
      
      currentY += 5;
    }
    
    // Comparison Table
    if (data.comparisonTable.length > 0 && currentY < pageHeight - 60) {
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Comparison', margin, currentY);
      currentY += 10;
      
      // Table headers
      pdf.setFillColor(241, 245, 249);
      pdf.rect(margin, currentY, contentWidth, 8, 'F');
      
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(51, 65, 85);
      
      const col1Width = contentWidth * 0.35;
      const col2Width = contentWidth * 0.325;
      const col3Width = contentWidth * 0.325;
      
      pdf.text('Dimension', margin + 2, currentY + 5);
      pdf.text('Nimble', margin + col1Width + 2, currentY + 5);
      pdf.text('Capsule', margin + col1Width + col2Width + 2, currentY + 5);
      
      currentY += 8;
      
      // Table rows
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      
      data.comparisonTable.slice(0, 6).forEach((row, index) => {
        if (currentY > pageHeight - 20) return;
        
        // Alternating row background
        if (index % 2 === 0) {
          pdf.setFillColor(249, 250, 251);
          pdf.rect(margin, currentY, contentWidth, 7, 'F');
        }
        
        pdf.setTextColor(30, 41, 59);
        
        // Split text to fit columns with maxWidth to prevent stretching
        const dimLines = pdf.splitTextToSize(row.dimension, col1Width - 4);
        const col1Lines = pdf.splitTextToSize(row.col1, col2Width - 4);
        const col2Lines = pdf.splitTextToSize(row.col2, col3Width - 4);
        
        // Use only first line to maintain single row height
        pdf.text(dimLines[0] || '', margin + 2, currentY + 4.5, { maxWidth: col1Width - 4 });
        pdf.text(col1Lines[0] || '', margin + col1Width + 2, currentY + 4.5, { maxWidth: col2Width - 4 });
        pdf.text(col2Lines[0] || '', margin + col1Width + col2Width + 2, currentY + 4.5, { maxWidth: col3Width - 4 });
        
        currentY += 7;
      });
    }
    
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 5', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // --- RECOMMENDATIONS PAGE ---
  
  if (data.recommendations.length > 0) {
    pdf.addPage();
    
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
    let currentY = margin + 5;
    
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('Recommendations', margin, currentY);
    currentY += 12;
    
    pdf.setFillColor(59, 130, 246);
    pdf.rect(margin, currentY, 42, 2, 'F');
    currentY += 10;
    
    data.recommendations.forEach((rec) => {
      if (currentY > pageHeight - 40) {
        pdf.addPage();
        currentY = margin;
      }
      
      // Bullet
      pdf.setFillColor(251, 191, 36);
      pdf.circle(margin + 2, currentY + 1, 1.5, 'F');
      
      // Title
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      const titleLines = pdf.splitTextToSize(rec.title, contentWidth - 8);
      pdf.text(titleLines, margin + 6, currentY + 2);
      currentY += titleLines.length * 4 + 2;
      
      // Description
      if (rec.description) {
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 116, 139);
        const descLines = pdf.splitTextToSize(rec.description, contentWidth - 8);
        pdf.text(descLines, margin + 6, currentY);
        currentY += descLines.length * 3.5 + 8;
      }
    });
    
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 6', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // --- REFERENCES PAGE ---
  if (data.references) {
    pdf.addPage();
    
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
    let currentY = margin + 5;
    
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text('References', margin, currentY);
    currentY += 12;
    
    pdf.setFillColor(59, 130, 246);
    pdf.rect(margin, currentY, 32, 2, 'F');
    currentY += 10;
    
    // References content
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    const refLines = pdf.splitTextToSize(data.references, contentWidth);
    pdf.text(refLines, margin, currentY);
    
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 7', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // --- DEMO AVAILABILITY PAGE ---
  if (data.demoAvailability) {
    pdf.addPage();
    
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    pdf.setFillColor(0, 0, 0);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
    let currentY = margin + 5;
    
    // Title and Badge on same line
    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(15, 23, 42);
    pdf.text(data.demoAvailability.title, margin, currentY);
    
    // Badge
    const badgeX = margin + pdf.getTextWidth(data.demoAvailability.title) + 8;
    pdf.setFillColor(255, 191, 0);
    pdf.roundedRect(badgeX, currentY - 5, 35, 6, 1.5, 1.5, 'F');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text(data.demoAvailability.badge, badgeX + 2, currentY - 1);
    
    currentY += 12;
    
    pdf.setFillColor(59, 130, 246);
    pdf.rect(margin, currentY, 45, 2, 'F');
    currentY += 10;
    
    // Description
    if (data.demoAvailability.description) {
      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 116, 139);
      const descLines = pdf.splitTextToSize(data.demoAvailability.description, contentWidth);
      pdf.text(descLines, margin, currentY);
      currentY += descLines.length * 4 + 8;
    }
    
    // Access Guidance
    if (data.demoAvailability.accessGuidance) {
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Access guidance', margin, currentY);
      currentY += 6;
      
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 116, 139);
      const accessLines = pdf.splitTextToSize(data.demoAvailability.accessGuidance, contentWidth);
      pdf.text(accessLines, margin, currentY);
      currentY += accessLines.length * 3.5 + 4;
      
      // Contact
      if (data.demoAvailability.contact) {
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 116, 139);
        const contactLines = pdf.splitTextToSize(data.demoAvailability.contact, contentWidth);
        pdf.text(contactLines, margin, currentY);
        currentY += contactLines.length * 3.5 + 8;
      }
    }
    
    // Supporting Evidence
    if (data.demoAvailability.evidence && data.demoAvailability.evidence.length > 0) {
      pdf.setFontSize(11);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Supporting evidence', margin, currentY);
      currentY += 8;
      
      data.demoAvailability.evidence.forEach((item) => {
        if (currentY > pageHeight - 40) {
          pdf.addPage();
          currentY = margin;
        }
        
        // Summary
        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(15, 23, 42);
        const summaryLines = pdf.splitTextToSize(item.summary, contentWidth);
        pdf.text(summaryLines, margin, currentY);
        currentY += summaryLines.length * 3.5 + 2;
        
        // Source and verification
        pdf.setFontSize(7);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184);
        const metadata = `${item.source} • ${item.lastVerified}`;
        pdf.text(metadata, margin, currentY);
        currentY += 4;
        
        // URL
        if (item.permalink) {
          pdf.setFontSize(7);
          pdf.setTextColor(59, 130, 246);
          pdf.text(item.permalink, margin, currentY);
          currentY += 6;
        }
      });
    }
    
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Page 8', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // Page 1 footer
  pdf.setPage(1);
  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  pdf.text('Page 1', pageWidth / 2, pageHeight - 10, { align: 'center' });
  
  console.log('PDF generated with custom styling');
  
  pdf.save(filename);
}
