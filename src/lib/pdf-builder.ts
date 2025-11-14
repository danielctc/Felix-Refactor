import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Simple approach: Capture each card/section as an image and add to PDF
 */
export async function buildPdfFromContent(element: HTMLElement, filename: string): Promise<void> {
  // Create PDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const contentWidth = pageWidth - (2 * margin);
  
  let currentY = margin;
  let isFirstSection = true;

  // Find all major cards and sections
  const sections = element.querySelectorAll('.card, [class*="Card"]');
  
  console.log(`Found ${sections.length} sections to capture`);

  for (const section of Array.from(sections)) {
    try {
      // Capture this section as an image
      const canvas = await html2canvas(section as HTMLElement, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
      });

      // Calculate dimensions to fit width
      const imgWidth = contentWidth;
      const imgHeight = (canvas.height / canvas.width) * imgWidth;

      // Check if we need a new page
      if (!isFirstSection && (currentY + imgHeight > pageHeight - margin)) {
        pdf.addPage();
        currentY = margin;
      }

      // Add image to PDF
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      pdf.addImage(imgData, 'JPEG', margin, currentY, imgWidth, imgHeight);

      currentY += imgHeight + 5;
      isFirstSection = false;

      console.log(`Added section ${Array.from(sections).indexOf(section) + 1}/${sections.length}`);
    } catch (error) {
      console.warn('Failed to capture section:', error);
    }
  }

  // Add page numbers
  const pageCount = pdf.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(150, 150, 150);
    pdf.text(
      `Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 5,
      { align: 'center' }
    );
  }

  console.log(`PDF generated with ${pageCount} pages`);

  // Download
  pdf.save(filename);
}
