import jsPDF from 'jspdf';

interface MiniCard {
  title: string;
  subtitle: string;
  metricLabel: string;
  metricValue: string;
}

interface ReportData {
  title: string;
  subtitle?: string;
  executiveSummary: {
    intro: string;
    points: string[];
  };
  miniCards: MiniCard[];
}

/**
 * Extract report data from the page
 */
function extractReportData(element: HTMLElement): ReportData {
  // Extract title from the main header card (h3 with the specific styling)
  const titleEl = element.querySelector('h3.font-semibold.tracking-tight.text-2xl');
  const title = titleEl?.textContent?.trim() || 'Report';
  
  // Extract subtitle from the p tag following the title
  const subtitleEl = element.querySelector('h3.font-semibold.tracking-tight.text-2xl + p');
  const subtitle = subtitleEl?.textContent?.trim();
  
  // Look for executive summary article
  const summaryArticle = element.querySelector('article.executive-summary');
  
  let summaryIntro = '';
  let summaryPoints: string[] = [];
  
  if (summaryArticle) {
    // Extract intro paragraph (remove markdown bold markers)
    const introEl = summaryArticle.querySelector('.executive-summary__intro');
    if (introEl) {
      summaryIntro = introEl.textContent?.trim()
        .replace(/\*\*/g, '') // Remove markdown bold
        .replace('Executive Summary', '') // Remove duplicate heading
        .trim() || '';
    }
    
    // Extract list items
    const listItems = summaryArticle.querySelectorAll('.executive-summary__list li');
    summaryPoints = Array.from(listItems)
      .map(li => li.textContent?.trim())
      .filter(Boolean) as string[];
  }
  
  // Extract mini cards from report sections
  const miniCards: MiniCard[] = [];
  const cardElements = element.querySelectorAll('.report-section .rounded-lg.border.bg-card');
  
  cardElements.forEach((card) => {
    const titleEl = card.querySelector('h4');
    const subtitleEl = card.querySelector('p.text-sm.text-muted-foreground');
    const metricLabelEl = card.querySelector('p.text-xs.text-muted-foreground.uppercase');
    const metricValueEl = card.querySelector('p.text-2xl.font-semibold');
    
    if (titleEl && metricValueEl) {
      miniCards.push({
        title: titleEl.textContent?.trim() || '',
        subtitle: subtitleEl?.textContent?.trim() || '',
        metricLabel: metricLabelEl?.textContent?.trim() || '',
        metricValue: metricValueEl.textContent?.trim() || ''
      });
    }
  });
  
  return {
    title,
    subtitle,
    executiveSummary: {
      intro: summaryIntro,
      points: summaryPoints
    },
    miniCards
  };
}

/**
 * Generate a styled PDF report
 */
export async function buildPdfFromContent(element: HTMLElement, filename: string): Promise<void> {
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
  
  // Add subtle background color
  pdf.setFillColor(248, 250, 252);
  pdf.rect(0, 0, pageWidth, pageHeight, 'F');
  
  // Add decorative header bar
  pdf.setFillColor(59, 130, 246);
  pdf.rect(0, 0, pageWidth, 8, 'F');
  
  // Title - centered and large
  const titleY = pageHeight / 2 - 20;
  pdf.setFontSize(28);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(15, 23, 42);
  
  const titleLines = pdf.splitTextToSize(data.title, contentWidth - 20);
  const titleHeight = titleLines.length * 12;
  pdf.text(titleLines, pageWidth / 2, titleY, { align: 'center' });
  
  // Subtitle if available
  if (data.subtitle) {
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    const subtitleLines = pdf.splitTextToSize(data.subtitle, contentWidth - 40);
    pdf.text(subtitleLines, pageWidth / 2, titleY + titleHeight + 15, { align: 'center' });
  }
  
  // Date at bottom
  pdf.setFontSize(10);
  pdf.setTextColor(148, 163, 184);
  const dateStr = new Date().toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
  pdf.text(dateStr, pageWidth / 2, pageHeight - 20, { align: 'center' });
  
  // --- EXECUTIVE SUMMARY PAGE ---
  
  if (data.executiveSummary.points.length > 0) {
    pdf.addPage();
    
    // Clean background
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    
    // Header bar
    pdf.setFillColor(59, 130, 246);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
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
    
    // Header bar
    pdf.setFillColor(59, 130, 246);
    pdf.rect(0, 0, pageWidth, 6, 'F');
    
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
    const cardHeight = 35;
    const cardSpacing = 8;
    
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
      let cardY = y + 8;
      
      // Title
      pdf.setFontSize(13);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text(card.title, x + 8, cardY);
      cardY += 6;
      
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
        cardY += 5;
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
    pdf.text('Page 3', pageWidth / 2, pageHeight - 10, { align: 'center' });
  }
  
  // Page 1 footer
  pdf.setPage(1);
  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  pdf.text('Page 1', pageWidth / 2, pageHeight - 10, { align: 'center' });
  
  console.log('PDF generated with custom styling');
  
  pdf.save(filename);
}
