import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PdfExportOptions {
  filename?: string;
  elementSelector?: string;
}

/**
 * Generates a PDF with one section per page
 */
export async function exportPageToPdf(options: PdfExportOptions = {}) {
  const {
    filename = 'report.pdf',
    elementSelector = 'main',
  } = options;

  try {
    // Find the main element to export
    const mainElement = document.querySelector(elementSelector);
    
    if (!mainElement) {
      throw new Error(`Could not find element with selector: ${elementSelector}`);
    }

    // Find all top-level cards and sections
    const sections = Array.from(
      mainElement.querySelectorAll('[class*="Card"]:not([class*="CardHeader"]):not([class*="CardContent"]):not([class*="CardTitle"]):not([class*="CardDescription"]), .report-section')
    ).filter((el) => {
      // Only get top-level sections (not nested cards)
      const parent = el.parentElement?.closest('[class*="Card"], .report-section');
      const isTopLevel = !parent || parent === mainElement;
      
      // Skip if element is too small (likely a nested component)
      const rect = el.getBoundingClientRect();
      const hasSubstantialHeight = rect.height > 100;
      
      return isTopLevel && hasSubstantialHeight;
    }) as HTMLElement[];

    console.log(`Found ${sections.length} sections to export`);

    if (sections.length === 0) {
      throw new Error('No sections found to export. The page might be empty or still loading.');
    }

    // Create PDF document
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - (2 * margin);
    const contentHeight = pageHeight - (2 * margin);

    let isFirstPage = true;

    // Process each section
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      
      try {
        console.log(`Capturing section ${i + 1}/${sections.length}`);
        
        // Capture this section as canvas
        const canvas = await html2canvas(section, {
          scale: 2, // Higher quality for individual sections
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          removeContainer: true,
          allowTaint: false,
          windowWidth: section.scrollWidth,
          windowHeight: section.scrollHeight,
        });

        // Calculate dimensions to fit on page
        const canvasRatio = canvas.width / canvas.height;
        let imgWidth = contentWidth;
        let imgHeight = imgWidth / canvasRatio;

        // If too tall, scale to fit height
        if (imgHeight > contentHeight) {
          imgHeight = contentHeight;
          imgWidth = imgHeight * canvasRatio;
        }

        // Center on page
        const xOffset = margin + (contentWidth - imgWidth) / 2;
        const yOffset = margin + (contentHeight - imgHeight) / 2;

        // Add new page (except for first section)
        if (!isFirstPage) {
          pdf.addPage();
        }
        isFirstPage = false;

        // Convert to JPEG and add to PDF
        const imgData = canvas.toDataURL('image/jpeg', 0.90);
        pdf.addImage(
          imgData,
          'JPEG',
          xOffset,
          yOffset,
          imgWidth,
          imgHeight,
          undefined,
          'FAST'
        );

      } catch (error) {
        console.error(`Failed to capture section ${i + 1}:`, error);
        // Continue with next section
      }
    }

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
