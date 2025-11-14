import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PdfExportOptions {
  filename?: string;
  elementSelector?: string;
}

/**
 * Injects print-friendly CSS to improve page breaks and layout
 */
function injectPrintStyles(): HTMLStyleElement {
  const style = document.createElement('style');
  style.id = 'pdf-export-styles';
  style.textContent = `
    @media print {
      /* Prevent page breaks inside these elements */
      .pdf-no-break {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      
      /* Force page breaks before these elements */
      .pdf-break-before {
        page-break-before: always !important;
        break-before: always !important;
      }
      
      /* Add spacing to help with layout */
      section, article, .card {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        margin-bottom: 1rem !important;
      }
      
      /* Prevent orphaned headers */
      h1, h2, h3, h4, h5, h6 {
        page-break-after: avoid !important;
        break-after: avoid !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      
      /* Keep list items together */
      li {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      
      /* Hide navigation and non-content elements */
      nav, aside, button:not(.print-visible) {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);
  return style;
}

/**
 * Adds CSS classes to elements to improve PDF layout
 */
function prepareDomForPdf(element: HTMLElement): () => void {
  const modifications: Array<{ el: Element; classes: string[] }> = [];
  
  // Add no-break class to cards and sections
  const sections = element.querySelectorAll('section, article, [class*="card"], [class*="Card"]');
  sections.forEach((el) => {
    const originalClasses = Array.from(el.classList);
    el.classList.add('pdf-no-break');
    modifications.push({ el, classes: originalClasses });
  });
  
  // Add extra spacing before charts for better page breaks
  const charts = element.querySelectorAll('[class*="report-section"]');
  charts.forEach((el) => {
    const originalClasses = Array.from(el.classList);
    // Check if element contains a chart (ResponsiveContainer is a good indicator)
    if (el.querySelector('[class*="recharts"]') || el.textContent?.toLowerCase().includes('chart')) {
      el.classList.add('pdf-break-before', 'pdf-no-break');
    }
    modifications.push({ el, classes: originalClasses });
  });
  
  // Return cleanup function
  return () => {
    modifications.forEach(({ el, classes }) => {
      el.className = '';
      classes.forEach((c) => el.classList.add(c));
    });
  };
}

/**
 * Generates a PDF from the current page content and triggers a download
 */
export async function exportPageToPdf(options: PdfExportOptions = {}) {
  const {
    filename = 'report.pdf',
    elementSelector = 'main',
  } = options;

  let styleElement: HTMLStyleElement | null = null;
  let cleanup: (() => void) | null = null;

  try {
    // Find the element to capture
    const element = document.querySelector(elementSelector);
    
    if (!element) {
      throw new Error(`Could not find element with selector: ${elementSelector}`);
    }

    // Inject print styles and prepare DOM
    styleElement = injectPrintStyles();
    cleanup = prepareDomForPdf(element as HTMLElement);
    
    // Wait a bit for styles to apply
    await new Promise(resolve => setTimeout(resolve, 100));

    // Capture with optimized settings for smaller file size
    const canvas = await html2canvas(element as HTMLElement, {
      scale: 1.5, // Reduced from 2 for smaller file size
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      removeContainer: true,
      imageTimeout: 0,
      // Optimize for quality vs file size
      allowTaint: false,
    });

    // Calculate PDF dimensions (A4 portrait)
    const imgWidth = 210; // A4 width in mm
    const pageHeight = 297; // A4 height in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    // Create PDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true, // Enable compression
    });

    // Convert to JPEG for smaller file size (quality 0.85 is good balance)
    const imgData = canvas.toDataURL('image/jpeg', 0.85);
    
    // Add image across pages
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;

    // Add additional pages if needed
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;
    }

    // Trigger download
    pdf.save(filename);

    return {
      success: true,
      filename,
    };
  } catch (error) {
    console.error('PDF export failed:', error);
    throw error;
  } finally {
    // Cleanup
    if (styleElement) {
      styleElement.remove();
    }
    if (cleanup) {
      cleanup();
    }
  }
}

/**
 * Generates a sanitized filename from a report slug
 */
export function generatePdfFilename(slug: string, title?: string): string {
  const baseName = title || slug;
  const sanitized = baseName
    .replace(/[^a-z0-9-]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  
  const timestamp = new Date().toISOString().split('T')[0];
  return `${sanitized}-${timestamp}.pdf`;
}
