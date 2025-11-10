import { LucideIcon } from "lucide-react";
import { REPORT_TYPE_IDENTITIES, getReportTypeIdentity, type ReportTypeIdentity } from "@/features/report-types/visual-identity";

/**
 * Get the visual identity configuration for a report type
 */
export function getIdentity(type: string): ReportTypeIdentity {
  return getReportTypeIdentity(type);
}

/**
 * Generate a CSS gradient string for a report type
 */
export function generateGradient(type: string, isDark: boolean = false): string {
  const identity = getReportTypeIdentity(type);
  return isDark ? identity.gradients.dark.card : identity.gradients.light.card;
}

/**
 * Get the icon component for a report type
 */
export function getIcon(type: string): LucideIcon {
  const identity = getReportTypeIdentity(type);
  return identity.icon;
}

/**
 * Format a report type ID into a human-readable name
 */
export function formatTypeName(type: string): string {
  const identity = getReportTypeIdentity(type);
  return identity.name;
}

/**
 * Get primary color HSL value for a report type
 */
export function getPrimaryColor(type: string, isDark: boolean = false): string {
  const identity = getReportTypeIdentity(type);
  return isDark ? identity.colors.dark.primary : identity.colors.light.primary;
}

/**
 * Get all colors for a report type in HSL format
 */
export function getColors(type: string, isDark: boolean = false) {
  const identity = getReportTypeIdentity(type);
  return isDark ? identity.colors.dark : identity.colors.light;
}

/**
 * Get pattern type for a report type
 */
export function getPatternType(type: string): 'grid' | 'dots' | 'geometric' | 'waves' | 'split' {
  const identity = getReportTypeIdentity(type);
  return identity.imagery.pattern;
}
