import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PdfExportOptions {
  filename?: string;
  elementSelector?: string;
}

/**
 * Generates a PDF from the current page content and triggers a download
 */
export async function exportPageToPdf(options: PdfExportOptions = {}) {
  const {
    filename = 'report.pdf',
    elementSelector = 'main', // Default to main content area
  } = options;

  try {
    // Find the element to capture
    const element = document.querySelector(elementSelector);
    
    if (!element) {
      throw new Error(`Could not find element with selector: ${elementSelector}`);
    }

    // Capture the element as a canvas
    const canvas = await html2canvas(element as HTMLElement, {
      scale: 2, // Higher quality
      useCORS: true, // Handle cross-origin images
      logging: false,
      backgroundColor: '#ffffff',
    });

    // Calculate PDF dimensions
    const imgWidth = 210; // A4 width in mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    // Create PDF
    const pdf = new jsPDF({
      orientation: imgHeight > imgWidth ? 'portrait' : 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const imgData = canvas.toDataURL('image/png');
    
    // Add image to PDF
    // If content is longer than one page, we need to handle pagination
    let heightLeft = imgHeight;
    let position = 0;
    const pageHeight = pdf.internal.pageSize.getHeight();

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    // Add additional pages if needed
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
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
