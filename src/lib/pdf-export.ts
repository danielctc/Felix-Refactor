import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PdfExportOptions {
  filename?: string;
  elementSelector?: string;
}

/**
 * Captures individual sections and adds them to PDF with proper page management
 */
async function captureSectionsAsPdf(
  sections: HTMLElement[],
  pdf: jsPDF,
  pageWidth: number,
  pageHeight: number
): Promise<void> {
  let currentY = 20; // Start with top margin
  const marginBottom = 20;
  const sectionSpacing = 15; // Space between sections
  
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    
    try {
      // Capture this section as canvas
      const canvas = await html2canvas(section, {
        scale: 1.5,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        removeContainer: true,
        allowTaint: false,
      });

      // Calculate dimensions
      const imgWidth = pageWidth - 40; // 20mm margins on each side
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      // Check if we need a new page
      if (currentY + imgHeight > pageHeight - marginBottom) {
        // This section won't fit on current page
        
        if (imgHeight > pageHeight - marginBottom - 20) {
          // Section is taller than a page - split it across pages
          const imgData = canvas.toDataURL('image/jpeg', 0.85);
          let remainingHeight = imgHeight;
          let sourceY = 0;
          
          while (remainingHeight > 0) {
            if (currentY > 20) {
              pdf.addPage();
              currentY = 20;
            }
            
            const availableHeight = pageHeight - currentY - marginBottom;
            const heightToAdd = Math.min(remainingHeight, availableHeight);
            
            // Calculate source dimensions for cropping
            const sourceHeight = (heightToAdd / imgHeight) * canvas.height;
            
            pdf.addImage(
              imgData,
              'JPEG',
              20,
              currentY,
              imgWidth,
              heightToAdd,
              undefined,
              'FAST'
            );
            
            remainingHeight -= heightToAdd;
            sourceY += sourceHeight;
            currentY = pageHeight; // Force new page for next iteration
          }
          currentY = 20; // Reset for next section
        } else {
          // Section fits on one page - start a new page
          pdf.addPage();
          currentY = 20;
          
          const imgData = canvas.toDataURL('image/jpeg', 0.85);
          pdf.addImage(imgData, 'JPEG', 20, currentY, imgWidth, imgHeight, undefined, 'FAST');
          currentY += imgHeight + sectionSpacing;
        }
      } else {
        // Section fits on current page
        const imgData = canvas.toDataURL('image/jpeg', 0.85);
        pdf.addImage(imgData, 'JPEG', 20, currentY, imgWidth, imgHeight, undefined, 'FAST');
        currentY += imgHeight + sectionSpacing;
      }
    } catch (error) {
      console.error(`Failed to capture section ${i}:`, error);
    }
  }
}

/**
 * Generates a PDF from the current page content and triggers a download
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

    // Find all major sections - cards, sections with charts, major content blocks
    const sections = Array.from(
      mainElement.querySelectorAll('.pdf-section, [class*="Card"], section, article, .report-section')
    ).filter((el) => {
      // Filter out nested cards (only get top-level sections)
      const parent = el.parentElement?.closest('.pdf-section, [class*="Card"], section, article, .report-section');
      return !parent;
    }) as HTMLElement[];

    console.log(`Found ${sections.length} sections to export`);

    if (sections.length === 0) {
      // Fallback to capturing the whole element
      sections.push(mainElement as HTMLElement);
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

    // Capture and add all sections
    await captureSectionsAsPdf(sections, pdf, pageWidth, pageHeight);

    // Remove the first blank page that jsPDF creates
    if (pdf.getNumberOfPages() > 1) {
      pdf.deletePage(1);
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
