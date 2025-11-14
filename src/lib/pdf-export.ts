import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PdfExportOptions {
  filename?: string;
  elementSelector?: string;
}

/**
 * Generates a PDF from the current page at full size across multiple pages
 */
export async function exportPageToPdf(options: PdfExportOptions = {}) {
  const {
    filename = 'report.pdf',
    elementSelector = 'main',
  } = options;

  try {
    // Find the element to capture
    const element = document.querySelector(elementSelector);
    
    if (!element) {
      throw new Error(`Could not find element with selector: ${elementSelector}`);
    }

    console.log('Capturing page...');

    // Capture at high quality - full width
    const canvas = await html2canvas(element as HTMLElement, {
      scale: 2, // High quality
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      removeContainer: true,
      allowTaint: false,
    });

    console.log(`Canvas captured: ${canvas.width}x${canvas.height}`);

    // Create PDF - A4 size
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    // Calculate dimensions - full page width, no shrinking
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    
    // Image dimensions - fill page width
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    console.log(`PDF pages needed: ~${Math.ceil(imgHeight / pageHeight)}`);

    // Convert to JPEG for good quality/size balance
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    
    // Add image starting at top of first page
    let heightLeft = imgHeight;
    let position = 0;

    // First page
    pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
    heightLeft -= pageHeight;

    // Add additional pages as needed
    while (heightLeft > 0) {
      position = heightLeft - imgHeight; // Negative offset to show next section
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;
    }

    console.log(`PDF generated with ${pdf.getNumberOfPages()} pages`);

    // Trigger download
    pdf.save(filename);

    return {
      success: true,
      filename,
      pageCount: pdf.getNumberOfPages(),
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
