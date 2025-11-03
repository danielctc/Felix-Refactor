import { useState } from "react";
import { Upload, FileJson, FileSpreadsheet, Image as ImageIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PartnerImportData {
  name: string;
  logo_url?: string;
  website_url?: string;
  description?: string;
  category?: string;
  is_active?: boolean;
}

export function PartnerBulkImport() {
  const [dataFile, setDataFile] = useState<File | null>(null);
  const [logoFiles, setLogoFiles] = useState<FileList | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleDataFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const validTypes = ['application/json', 'text/csv', 'text/plain'];
      if (!validTypes.includes(file.type) && !file.name.endsWith('.csv')) {
        toast.error('Please upload a JSON or CSV file');
        return;
      }
      setDataFile(file);
    }
  };

  const handleLogoFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
      const allValid = Array.from(files).every(f => validTypes.includes(f.type));
      if (!allValid) {
        toast.error('Please upload only image files (JPG, PNG, WEBP, SVG)');
        return;
      }
      setLogoFiles(files);
    }
  };

  const parseDataFile = async (file: File): Promise<PartnerImportData[]> => {
    const text = await file.text();
    
    if (file.type === 'application/json' || file.name.endsWith('.json')) {
      return JSON.parse(text);
    }
    
    // Simple CSV parsing
    const lines = text.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV must have headers and at least one data row');
    }
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const data: PartnerImportData[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const row: any = {};
      
      headers.forEach((header, index) => {
        if (values[index]) {
          if (header === 'is_active') {
            row[header] = values[index].toLowerCase() === 'true';
          } else {
            row[header] = values[index];
          }
        }
      });
      
      if (row.name) {
        data.push(row);
      }
    }
    
    return data;
  };

  const uploadLogos = async (): Promise<Map<string, string>> => {
    const logoUrlMap = new Map<string, string>();
    
    if (!logoFiles) return logoUrlMap;
    
    for (const file of Array.from(logoFiles)) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${fileName}`;
      
      const { data, error } = await supabase.storage
        .from('partner-logos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (error) {
        console.error('Logo upload error:', error);
        toast.error(`Failed to upload ${file.name}`);
        continue;
      }
      
      const { data: { publicUrl } } = supabase.storage
        .from('partner-logos')
        .getPublicUrl(data.path);
      
      // Map original filename (without extension) to public URL
      const baseName = file.name.replace(/\.[^/.]+$/, '').toLowerCase();
      logoUrlMap.set(baseName, publicUrl);
    }
    
    return logoUrlMap;
  };

  const handleImport = async () => {
    if (!dataFile) {
      toast.error('Please select a data file to import');
      return;
    }
    
    setIsUploading(true);
    
    try {
      // Upload logos first
      const logoUrlMap = await uploadLogos();
      
      // Parse data file
      const partners = await parseDataFile(dataFile);
      
      if (partners.length === 0) {
        toast.error('No valid partner data found in file');
        return;
      }
      
      // Match logos to partners by name
      const partnersWithLogos = partners.map(partner => {
        const partnerNameKey = partner.name.toLowerCase().replace(/\s+/g, '-');
        const logoUrl = logoUrlMap.get(partnerNameKey) || partner.logo_url;
        return {
          ...partner,
          logo_url: logoUrl
        };
      });
      
      // Insert partners
      const { data, error } = await supabase
        .from('partners')
        .insert(partnersWithLogos)
        .select();
      
      if (error) throw error;
      
      toast.success(`Successfully imported ${data.length} partners`);
      setDataFile(null);
      setLogoFiles(null);
      
      // Reset file inputs
      const dataInput = document.getElementById('data-file') as HTMLInputElement;
      const logoInput = document.getElementById('logo-files') as HTMLInputElement;
      if (dataInput) dataInput.value = '';
      if (logoInput) logoInput.value = '';
      
    } catch (error) {
      console.error('Import error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to import partners');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Bulk import partners</CardTitle>
          <CardDescription>
            Upload partner data and logos in bulk. Supports JSON and CSV formats.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <FileJson className="h-4 w-4" />
            <AlertDescription>
              <p className="font-medium mb-2">Expected JSON format:</p>
              <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
{`[
  {
    "name": "Partner Name",
    "website_url": "https://example.com",
    "description": "Brief description",
    "category": "Category",
    "is_active": true
  }
]`}
              </pre>
              <p className="font-medium mt-4 mb-2">Expected CSV format:</p>
              <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
{`name,website_url,description,category,is_active
Partner Name,https://example.com,Brief description,Category,true`}
              </pre>
            </AlertDescription>
          </Alert>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="data-file">Partner data (JSON or CSV)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="data-file"
                  type="file"
                  accept=".json,.csv,text/csv,application/json"
                  onChange={handleDataFileChange}
                  disabled={isUploading}
                />
                {dataFile && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileSpreadsheet className="h-4 w-4" />
                    {dataFile.name}
                  </div>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="logo-files">Partner logos (optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="logo-files"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleLogoFilesChange}
                  disabled={isUploading}
                />
                {logoFiles && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <ImageIcon className="h-4 w-4" />
                    {logoFiles.length} file(s)
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Tip: Name logo files to match partner names (e.g., "partner-name.png" for "Partner Name")
              </p>
            </div>
          </div>
          
          <Button 
            onClick={handleImport} 
            disabled={!dataFile || isUploading}
            className="w-full"
          >
            <Upload className="mr-2 h-4 w-4" />
            {isUploading ? 'Importing...' : 'Import partners'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
