import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { buildPdfFromContent } from './pdf-builder';

export interface PdfExportOptions {
  filename?: string;
  elementSelector?: string;
}

/**
 * Generates a PDF from page content - tries structured approach first, falls back to screenshot
 */
export async function exportPageToPdf(options: PdfExportOptions = {}) {
  const {
    filename = 'report.pdf',
    elementSelector = 'main',
  } = options;

  try {
    // Find the element to capture
    const element = (globalThis as any).document?.querySelector(elementSelector);
    
    if (!element) {
      throw new Error(`Could not find element with selector: ${elementSelector}`);
    }

    console.log('Building PDF from extracted content...');

    // Use the structured content builder
    await buildPdfFromContent(element, filename);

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
