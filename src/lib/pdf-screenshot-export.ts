/// <reference lib="dom" />
/**
 * Screenshot-Based PDF Export
 * Captures the report as pixel-perfect screenshots
 */
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ScreenshotPdfOptions {
  filename?: string;
  reportTitle?: string;
  userName?: string;
  userEmail?: string;
  contentSelector?: string;
}

const PDF_WIDTH = 210; // A4 width in mm
const PDF_HEIGHT = 297; // A4 height in mm
const MARGIN = 15; // mm
const CONTENT_WIDTH = PDF_WIDTH - (MARGIN * 2);
const HEADER_HEIGHT = 12;
const FOOTER_HEIGHT = 10;
const CONTENT_HEIGHT = PDF_HEIGHT - HEADER_HEIGHT - FOOTER_HEIGHT - (MARGIN * 2);

// Elements to hide during capture
const ELEMENTS_TO_HIDE = [
  '[data-pdf-hide="true"]',
  '.sidebar',
  'nav',
  'header:not([data-pdf-include])',
  '[data-pdf-background="true"]',
  '.halftone-overlay',
  'button',
  '[role="dialog"]',
  '.toast',
  '.sonner-toast',
];

function enableScreenshotMode(): void {
  document.body.classList.add('pdf-screenshot-mode');
  
  // Hide elements
  ELEMENTS_TO_HIDE.forEach(selector => {
    document.querySelectorAll(selector).forEach(el => {
      (el as HTMLElement).dataset.pdfHidden = 'true';
      (el as HTMLElement).style.setProperty('display', 'none', 'important');
    });
  });
}

function disableScreenshotMode(): void {
  document.body.classList.remove('pdf-screenshot-mode');
  
  // Restore hidden elements
  document.querySelectorAll('[data-pdf-hidden="true"]').forEach(el => {
    (el as HTMLElement).removeAttribute('data-pdf-hidden');
    (el as HTMLElement).style.removeProperty('display');
  });
}

function addCoverPage(
  pdf: jsPDF,
  title: string,
  userName?: string,
  userEmail?: string
): void {
  // Background
  pdf.setFillColor(15, 23, 42); // slate-900
  pdf.rect(0, 0, PDF_WIDTH, PDF_HEIGHT, 'F');
  
  // Accent bar
  pdf.setFillColor(59, 130, 246); // blue-500
  pdf.rect(0, 0, 8, PDF_HEIGHT, 'F');
  
  // Title area
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(32);
  pdf.setFont('helvetica', 'bold');
  
  const titleLines = pdf.splitTextToSize(title || 'Report', CONTENT_WIDTH - 20);
  let yPos = 80;
  titleLines.forEach((line: string) => {
    pdf.text(line, MARGIN + 10, yPos);
    yPos += 14;
  });
  
  // Confidential badge
  pdf.setFillColor(220, 38, 38); // red-600
  pdf.roundedRect(MARGIN + 10, yPos + 10, 45, 8, 2, 2, 'F');
  pdf.setFontSize(8);
  pdf.setFont('helvetica', 'bold');
  pdf.text('CONFIDENTIAL', MARGIN + 14, yPos + 15.5);
  
  // User info
  if (userName || userEmail) {
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(148, 163, 184); // slate-400
    let infoY = yPos + 40;
    
    if (userName) {
      pdf.text(`Prepared for: ${userName}`, MARGIN + 10, infoY);
      infoY += 7;
    }
    if (userEmail) {
      pdf.text(userEmail, MARGIN + 10, infoY);
      infoY += 7;
    }
  }
  
  // Date
  pdf.setFontSize(10);
  pdf.setTextColor(100, 116, 139); // slate-500
  pdf.text(
    `Generated: ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`,
    MARGIN + 10,
    PDF_HEIGHT - 30
  );
  
  // Footer
  pdf.setFontSize(9);
  pdf.setTextColor(71, 85, 105); // slate-600
  pdf.text('Compare the Cloud', MARGIN + 10, PDF_HEIGHT - 15);
}

function addPageHeader(pdf: jsPDF, title: string): void {
  pdf.setFillColor(248, 250, 252); // slate-50
  pdf.rect(0, 0, PDF_WIDTH, HEADER_HEIGHT, 'F');
  
  pdf.setFontSize(8);
  pdf.setTextColor(100, 116, 139);
  pdf.setFont('helvetica', 'normal');
  
  const truncatedTitle = title.length > 60 ? title.substring(0, 57) + '...' : title;
  pdf.text(truncatedTitle, MARGIN, 8);
}

function addPageFooter(pdf: jsPDF, pageNum: number, totalPages: number): void {
  const footerY = PDF_HEIGHT - FOOTER_HEIGHT;
  
  pdf.setFillColor(248, 250, 252);
  pdf.rect(0, footerY, PDF_WIDTH, FOOTER_HEIGHT, 'F');
  
  pdf.setFontSize(7);
  pdf.setTextColor(100, 116, 139);
  pdf.setFont('helvetica', 'normal');
  
  pdf.text('CONFIDENTIAL', MARGIN, footerY + 6);
  pdf.text(`Page ${pageNum} of ${totalPages}`, PDF_WIDTH - MARGIN - 20, footerY + 6);
}

async function captureElement(element: HTMLElement): Promise<HTMLCanvasElement> {
  // Scroll to top
  element.scrollTop = 0;
  window.scrollTo(0, 0);
  
  // Wait for any animations
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const canvas = await html2canvas(element, {
    scale: 2, // Higher quality
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    logging: false,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
    onclone: (clonedDoc) => {
      // Aggressively remove ALL background patterns from ALL elements
      clonedDoc.querySelectorAll('*').forEach(el => {
        const htmlEl = el as HTMLElement;
        const computedStyle = window.getComputedStyle(htmlEl);
        const bgImage = computedStyle.backgroundImage;
        
        // Remove any gradient or pattern backgrounds
        if (bgImage && bgImage !== 'none') {
          htmlEl.style.backgroundImage = 'none';
        }
        
        // Also remove inline style background images
        if (htmlEl.style.backgroundImage) {
          htmlEl.style.backgroundImage = 'none';
        }
        
        // Force white background on containers
        const classStr = typeof htmlEl.className === 'string' ? htmlEl.className : '';
        if (htmlEl.classList?.contains('halftone-overlay') || 
            htmlEl.getAttribute('data-pdf-background') === 'true' ||
            classStr.includes('pattern') ||
            classStr.includes('dot')) {
          htmlEl.style.display = 'none';
        }
      });
      
      // Remove background from main containers specifically
      clonedDoc.querySelectorAll('main, [class*="min-h-screen"]').forEach(el => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.backgroundImage = 'none';
        htmlEl.style.backgroundColor = '#ffffff';
      });
      
      // Set white backgrounds
      clonedDoc.body.style.backgroundColor = '#ffffff';
      clonedDoc.body.style.backgroundImage = 'none';
      
      const mainEl = clonedDoc.querySelector('main');
      if (mainEl) {
        (mainEl as HTMLElement).style.backgroundColor = '#ffffff';
        (mainEl as HTMLElement).style.backgroundImage = 'none';
      }
    }
  });
  
  return canvas;
}

export async function exportScreenshotPdf(options: ScreenshotPdfOptions = {}): Promise<void> {
  const {
    filename = 'report.pdf',
    reportTitle = 'Report',
    userName,
    userEmail,
    contentSelector = '[data-report-content], .report-content, main'
  } = options;

  try {
    console.log('Starting screenshot PDF export...');
    
    // Find the content element
    const contentElement = document.querySelector(contentSelector) as HTMLElement;
    if (!contentElement) {
      throw new Error('Report content element not found');
    }

    // Enable screenshot mode
    enableScreenshotMode();
    
    // Wait for styles to apply
    await new Promise(resolve => setTimeout(resolve, 300));

    // Capture the content
    console.log('Capturing content...');
    const canvas = await captureElement(contentElement);
    
    // Calculate pages needed
    const imgWidth = CONTENT_WIDTH;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const pageContentHeight = CONTENT_HEIGHT * (canvas.width / CONTENT_WIDTH);
    const totalContentPages = Math.ceil(canvas.height / pageContentHeight);
    const totalPages = totalContentPages + 1; // +1 for cover page

    console.log(`Creating PDF with ${totalPages} pages...`);

    // Create PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Add cover page
    addCoverPage(pdf, reportTitle, userName, userEmail);

    // Add content pages
    for (let i = 0; i < totalContentPages; i++) {
      pdf.addPage();
      
      // Add header
      addPageHeader(pdf, reportTitle);
      
      // Calculate which portion of the canvas to use
      const sourceY = i * pageContentHeight;
      const sourceHeight = Math.min(pageContentHeight, canvas.height - sourceY);
      
      // Create a temporary canvas for this page's content
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sourceHeight;
      
      const ctx = pageCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
        ctx.drawImage(
          canvas,
          0, sourceY, canvas.width, sourceHeight,
          0, 0, canvas.width, sourceHeight
        );
      }
      
      // Add the image to PDF
      const pageImgHeight = (sourceHeight * imgWidth) / canvas.width;
      const imgData = pageCanvas.toDataURL('image/jpeg', 0.95);
      pdf.addImage(imgData, 'JPEG', MARGIN, HEADER_HEIGHT + 2, imgWidth, pageImgHeight);
      
      // Add footer
      addPageFooter(pdf, i + 2, totalPages); // +2 because cover is page 1
    }

    // Save the PDF
    pdf.save(filename);
    console.log('PDF saved successfully');

  } catch (error) {
    console.error('Screenshot PDF export failed:', error);
    throw error;
  } finally {
    // Always restore the UI
    disableScreenshotMode();
  }
}
