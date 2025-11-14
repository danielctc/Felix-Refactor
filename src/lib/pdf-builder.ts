import jsPDF from 'jspdf';

interface PDFSection {
  type: 'header' | 'text' | 'list' | 'chart' | 'grid';
  content: any;
}

/**
 * Extracts structured content from the page DOM
 */
function extractPageContent(element: HTMLElement): PDFSection[] {
  const sections: PDFSection[] = [];
  
  // Find all major cards and sections
  const contentBlocks = element.querySelectorAll('[class*="Card"], .report-section, section');
  
  contentBlocks.forEach((block) => {
    // Skip nested blocks
    const parent = block.parentElement?.closest('[class*="Card"], .report-section, section');
    if (parent && parent !== element) return;
    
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
      if (p.textContent?.trim() && p.textContent.length > 10) {
        sections.push({
          type: 'text',
          content: {
            text: p.textContent.trim(),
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
        .filter(Boolean);
      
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
    if (block.querySelector('[class*="recharts"]')) {
      sections.push({
        type: 'chart',
        content: {
          note: 'Chart visualization (data not extracted)'
        }
      });
    }
  });
  
  return sections;
}

/**
 * Builds a formatted PDF from extracted content
 */
export async function buildPdfFromContent(element: HTMLElement, filename: string): Promise<void> {
  const sections = extractPageContent(element);
  
  console.log(`Extracted ${sections.length} content sections`);
  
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
    // Check if we need a new page
    if (currentY > pageHeight - 40) {
      pdf.addPage();
      currentY = margin;
    }
    
    switch (section.type) {
      case 'header': {
        const level = section.content.level;
        const style = level === 'h1' ? styles.header : styles.subheader;
        
        pdf.setFontSize(style.fontSize);
        pdf.setFont('helvetica', style.fontStyle);
        
        // Word wrap
        const lines = pdf.splitTextToSize(section.content.text, contentWidth);
        pdf.text(lines, margin, currentY);
        
        currentY += lines.length * (style.fontSize * 0.5) + style.marginBottom;
        break;
      }
      
      case 'text': {
        const style = section.content.style === 'description' ? styles.description : styles.body;
        
        pdf.setFontSize(style.fontSize);
        pdf.setFont('helvetica', style.fontStyle);
        
        const lines = pdf.splitTextToSize(section.content.text, contentWidth);
        
        // Check if text fits on page
        const textHeight = lines.length * (style.fontSize * 0.5);
        if (currentY + textHeight > pageHeight - margin) {
          pdf.addPage();
          currentY = margin;
        }
        
        pdf.text(lines, margin, currentY);
        currentY += textHeight + style.marginBottom;
        break;
      }
      
      case 'list': {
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
          
          pdf.text(lines, margin + 5, currentY);
          currentY += lines.length * (styles.body.fontSize * 0.5) + 3;
        });
        
        currentY += 5; // Extra spacing after list
        break;
      }
      
      case 'chart': {
        // Add a note that this was a chart
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'italic');
        pdf.setTextColor(150, 150, 150);
        pdf.text('[Chart visualization]', margin, currentY);
        pdf.setTextColor(0, 0, 0);
        
        currentY += 15;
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
