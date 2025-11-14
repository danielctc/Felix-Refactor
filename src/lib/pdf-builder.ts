import jsPDF from 'jspdf';

interface ReportData {
  title: string;
  subtitle?: string;
  executiveSummary: {
    intro: string;
    points: string[];
  };
}

/**
 * Extract report data from the page
 */
function extractReportData(element: HTMLElement): ReportData {
  // Extract title - look for h1 or main heading
  const titleEl = element.querySelector('h1, [class*="text-4xl"], [class*="text-3xl"]');
  const title = titleEl?.textContent?.trim() || 'Report';
  
  // Look for executive summary section
  const summarySection = Array.from(element.querySelectorAll('h2, h3')).find(
    h => h.textContent?.toLowerCase().includes('executive summary')
  );
  
  let summaryIntro = '';
  let summaryPoints: string[] = [];
  
  if (summarySection) {
    // Get the parent card/section
    const summaryCard = summarySection.closest('[class*="Card"], .card') || summarySection.parentElement;
    
    if (summaryCard) {
      // Extract intro text (paragraphs before list)
      const paragraphs = summaryCard.querySelectorAll('p');
      summaryIntro = Array.from(paragraphs)
        .map(p => p.textContent?.trim())
        .filter(Boolean)
        .join(' ');
      
      // Extract list items
      const listItems = summaryCard.querySelectorAll('li');
      summaryPoints = Array.from(listItems)
        .map(li => li.textContent?.trim())
        .filter(Boolean) as string[];
    }
  }
  
  return {
    title,
    executiveSummary: {
      intro: summaryIntro,
      points: summaryPoints
    }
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
  
  // Subtitle line
  pdf.setDrawColor(226, 232, 240);
  pdf.setLineWidth(0.5);
  const lineY = titleY + titleHeight + 15;
  pdf.line(margin + 40, lineY, pageWidth - margin - 40, lineY);
  
  // Report type label
  pdf.setFontSize(12);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 116, 139);
  pdf.text('Detailed Analysis Report', pageWidth / 2, lineY + 10, { align: 'center' });
  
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
  
  // Page 1 footer
  pdf.setPage(1);
  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  pdf.text('Page 1', pageWidth / 2, pageHeight - 10, { align: 'center' });
  
  console.log('PDF generated with custom styling');
  
  pdf.save(filename);
}
