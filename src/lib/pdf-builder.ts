import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface PDFSection {
  type: 'header' | 'text' | 'list' | 'chart' | 'grid';
  content: any;
}

/**
 * Extracts structured content from the page DOM
 */
async function extractPageContent(element: HTMLElement): Promise<PDFSection[]> {
  const sections: PDFSection[] = [];
  
  try {
    // Find all major cards and sections
    const contentBlocks = element.querySelectorAll('[class*="Card"], .report-section, section');
    
    for (const block of Array.from(contentBlocks)) {
      // Skip nested blocks
      const parent = block.parentElement?.closest('[class*="Card"], .report-section, section');
      if (parent && parent !== element) continue;
      
      // Extract title
      const titleEl = block.querySelector('[class*="CardTitle"], h1, h2, h3');
      if (titleEl?.textContent) {
        sections.push({
          type: 'header',
          content: {
            text: titleEl.textContent.trim(),
            level: titleEl.tagName.toLowerCase()
          }
        });
      }
      
      // Extract description/subtitle
      const descEl = block.querySelector('[class*="CardDescription"], [class*="text-muted"]');
      if (descEl?.textContent && descEl.textContent.trim()) {
        sections.push({
          type: 'text',
          content: {
            text: descEl.textContent.trim(),
            style: 'description'
          }
        });
      }
      
      // Extract paragraphs
      const paragraphs = block.querySelectorAll('p:not([class*="CardDescription"]):not([class*="text-muted"])');
      paragraphs.forEach((p) => {
        const text = p.textContent?.trim();
        if (text && text.length > 10) {
          sections.push({
            type: 'text',
            content: {
              text,
              style: 'body'
            }
          });
        }
      });
      
      // Extract lists
      const lists = block.querySelectorAll('ul, ol');
      lists.forEach((list) => {
        const items = Array.from(list.querySelectorAll('li'))
          .map(li => li.textContent?.trim())
          .filter((text): text is string => Boolean(text) && text.length > 0);
        
        if (items.length > 0) {
          sections.push({
            type: 'list',
            content: {
              items,
              ordered: list.tagName === 'OL'
            }
          });
        }
      });
      
      // Detect if block contains a chart
      const chartElement = block.querySelector('[class*="recharts"]');
      if (chartElement) {
        try {
          const canvas = await html2canvas(chartElement as HTMLElement, {
            scale: 2,
            backgroundColor: '#ffffff',
          });
          sections.push({
            type: 'chart',
            content: {
              image: canvas.toDataURL('image/jpeg', 0.9),
              width: canvas.width,
              height: canvas.height
            }
          });
        } catch (error) {
          console.warn('Failed to capture chart:', error);
        }
      }
    }
  } catch (error) {
    console.error('Error extracting page content:', error);
  }
  
  return sections;
}

/**
 * Builds a formatted PDF from extracted content
 */
export async function buildPdfFromContent(element: HTMLElement, filename: string): Promise<void> {
  const sections = await extractPageContent(element);
  
  console.log(`Extracted ${sections.length} content sections`);
  console.log('Section types:', sections.map(s => s.type).join(', '));
  
  // Create PDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  
  // Page dimensions
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (2 * margin);
  
  let currentY = margin;
  
  // Styling
  const styles = {
    header: {
      fontSize: 18,
      fontStyle: 'bold' as const,
      color: '#1e293b',
      marginBottom: 8,
    },
    subheader: {
      fontSize: 14,
      fontStyle: 'bold' as const,
      color: '#334155',
      marginBottom: 6,
    },
    description: {
      fontSize: 10,
      fontStyle: 'italic' as const,
      color: '#64748b',
      marginBottom: 6,
    },
    body: {
      fontSize: 11,
      fontStyle: 'normal' as const,
      color: '#334155',
      marginBottom: 5,
    },
  };
  
  // Process each section
  for (const section of sections) {
    console.log(`Processing section: ${section.type}`);
    
    // Check if we need a new page
    if (currentY > pageHeight - 40) {
      pdf.addPage();
      currentY = margin;
    }
    
    switch (section.type) {
      case 'header': {
        if (!section.content.text) {
          break;
        }
        
        const level = section.content.level;
        const style = level === 'h1' ? styles.header : styles.subheader;
        
        pdf.setFontSize(style.fontSize);
        pdf.setFont('helvetica', style.fontStyle);
        
        // Word wrap
        const lines = pdf.splitTextToSize(section.content.text, contentWidth);
        if (Array.isArray(lines) && lines.length > 0) {
          pdf.text(lines, margin, currentY);
          currentY += lines.length * (style.fontSize * 0.5) + style.marginBottom;
        }
        break;
      }
      
      case 'text': {
        if (!section.content.text) {
          break;
        }
        
        const style = section.content.style === 'description' ? styles.description : styles.body;
        
        pdf.setFontSize(style.fontSize);
        pdf.setFont('helvetica', style.fontStyle);
        
        const lines = pdf.splitTextToSize(section.content.text, contentWidth);
        
        if (Array.isArray(lines) && lines.length > 0) {
          // Check if text fits on page
          const textHeight = lines.length * (style.fontSize * 0.5);
          if (currentY + textHeight > pageHeight - margin) {
            pdf.addPage();
            currentY = margin;
          }
          
          pdf.text(lines, margin, currentY);
          currentY += textHeight + style.marginBottom;
        }
        break;
      }
      
      case 'list': {
        if (!section.content.items || !Array.isArray(section.content.items)) {
          break;
        }
        
        pdf.setFontSize(styles.body.fontSize);
        pdf.setFont('helvetica', 'normal');
        
        section.content.items.forEach((item: string, index: number) => {
          if (currentY > pageHeight - 30) {
            pdf.addPage();
            currentY = margin;
          }
          
          const bullet = section.content.ordered ? `${index + 1}.` : '•';
          const text = `${bullet} ${item}`;
          const lines = pdf.splitTextToSize(text, contentWidth - 5);
          
          if (Array.isArray(lines) && lines.length > 0) {
            pdf.text(lines, margin + 5, currentY);
            currentY += lines.length * (styles.body.fontSize * 0.5) + 3;
          }
        });
        
        currentY += 5; // Extra spacing after list
        break;
      }
      
      case 'chart': {
        if (section.content.image) {
          const imgWidth = contentWidth;
          const imgHeight = (section.content.height / section.content.width) * imgWidth;
          
          // Check if image fits on current page
          if (currentY + imgHeight > pageHeight - margin) {
            pdf.addPage();
            currentY = margin;
          }
          
          pdf.addImage(
            section.content.image,
            'JPEG',
            margin,
            currentY,
            imgWidth,
            imgHeight
          );
          
          currentY += imgHeight + 10;
        }
        break;
      }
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
      pageHeight - 10,
      { align: 'center' }
    );
  }
  
  console.log(`PDF generated with ${pageCount} pages`);
  
  // Download
  pdf.save(filename);
}
