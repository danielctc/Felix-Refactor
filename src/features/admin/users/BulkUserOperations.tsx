import { useState, useRef } from "react";
import { Download, Upload, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { AdminUserRecord, ProfileStatus } from "./hooks";

interface BulkUserOperationsProps {
  users: AdminUserRecord[];
  onBulkApprove: (userIds: string[]) => Promise<void>;
  onBulkUpload: (userData: Array<{ email: string; company_name?: string; job_title?: string }>) => Promise<void>;
}

export const BulkUserOperations = ({ users, onBulkApprove, onBulkUpload }: BulkUserOperationsProps) => {
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<Array<{ email: string; company_name?: string; job_title?: string }>>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const exportToCSV = () => {
    const csvHeaders = [
      "Email",
      "First Name",
      "Last Name",
      "Company",
      "Job Title",
      "Status",
      "Roles",
      "Tenants",
      "Is Admin",
      "Credits",
      "Created At",
    ];

    const csvRows = users.map((user) => {
      const profile = user.profile;
      const authUser = user.authUser;
      
      return [
        profile.email || authUser?.email || "",
        profile.first_name || "",
        profile.last_name || "",
        profile.company_name || "",
        profile.job_title || "",
        profile.status || "pending",
        user.roles.join(";"),
        user.tenants.join(";"),
        user.isAdmin ? "Yes" : "No",
        user.tokensRemaining?.toString() || "0",
        profile.created_at || "",
      ];
    });

    const csvContent = [
      csvHeaders.join(","),
      ...csvRows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    
    link.setAttribute("href", url);
    link.setAttribute("download", `users_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(`Exported ${users.length} users to CSV`);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a CSV file");
      return;
    }

    setUploadFile(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string) => {
    const lines = text.split("\n").filter((line) => line.trim());
    
    if (lines.length < 2) {
      toast.error("CSV file appears to be empty");
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/"/g, ""));
    const emailIndex = headers.findIndex((h) => h.includes("email"));
    const companyIndex = headers.findIndex((h) => h.includes("company"));
    const jobTitleIndex = headers.findIndex((h) => h.includes("job") || h.includes("title"));

    if (emailIndex === -1) {
      toast.error("CSV must contain an 'Email' column");
      return;
    }

    const data = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
      return {
        email: values[emailIndex],
        company_name: companyIndex >= 0 ? values[companyIndex] : undefined,
        job_title: jobTitleIndex >= 0 ? values[jobTitleIndex] : undefined,
      };
    }).filter((row) => row.email && row.email.includes("@"));

    setParsedData(data);
    toast.success(`Parsed ${data.length} valid records from CSV`);
  };

  const handleBulkUpload = async () => {
    if (parsedData.length === 0) {
      toast.error("No valid data to upload");
      return;
    }

    setIsProcessing(true);
    try {
      await onBulkUpload(parsedData);
      toast.success(`Successfully uploaded ${parsedData.length} users`);
      setUploadDialogOpen(false);
      setUploadFile(null);
      setParsedData([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload users");
    } finally {
      setIsProcessing(false);
    }
  };

  const pendingUsers = users.filter((u) => u.profile.status === "pending");

  const handleBulkApprove = async () => {
    if (pendingUsers.length === 0) {
      toast.error("No pending users to approve");
      return;
    }

    setIsProcessing(true);
    try {
      const userIds = pendingUsers.map((u) => u.profile.user_id || u.profile.id || "").filter(Boolean);
      await onBulkApprove(userIds);
      toast.success(`Approved ${userIds.length} users`);
      setApproveDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to approve users");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={exportToCSV}>
        <Download className="mr-2 h-4 w-4" />
        Export CSV
      </Button>
      
      <Button variant="outline" onClick={() => setUploadDialogOpen(true)}>
        <Upload className="mr-2 h-4 w-4" />
        Bulk Upload
      </Button>

      {pendingUsers.length > 0 && (
        <Button variant="default" onClick={() => setApproveDialogOpen(true)}>
          <CheckCircle className="mr-2 h-4 w-4" />
          Approve All Pending ({pendingUsers.length})
        </Button>
      )}

      {/* Bulk Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Bulk Upload Users</DialogTitle>
            <DialogDescription>
              Upload a CSV file with user data. Required column: Email. Optional: Company, Job Title.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="csv-file">CSV File</Label>
              <Input
                id="csv-file"
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
              />
              <p className="text-sm text-muted-foreground">
                CSV format: Email, Company, Job Title (header row required)
              </p>
            </div>

            {parsedData.length > 0 && (
              <div className="space-y-2">
                <Label>Preview ({parsedData.length} records)</Label>
                <ScrollArea className="h-48 rounded-md border">
                  <div className="p-4 space-y-2">
                    {parsedData.slice(0, 10).map((row, index) => (
                      <div key={index} className="text-sm border-b pb-2">
                        <div className="font-medium">{row.email}</div>
                        {row.company_name && (
                          <div className="text-muted-foreground">Company: {row.company_name}</div>
                        )}
                        {row.job_title && (
                          <div className="text-muted-foreground">Title: {row.job_title}</div>
                        )}
                      </div>
                    ))}
                    {parsedData.length > 10 && (
                      <div className="text-sm text-muted-foreground">
                        ...and {parsedData.length - 10} more
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setUploadDialogOpen(false);
                setUploadFile(null);
                setParsedData([]);
                if (fileInputRef.current) {
                  fileInputRef.current.value = "";
                }
              }}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button onClick={handleBulkUpload} disabled={parsedData.length === 0 || isProcessing}>
              {isProcessing ? "Uploading..." : `Upload ${parsedData.length} Users`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Approve Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve All Pending Users</DialogTitle>
            <DialogDescription>
              This will approve {pendingUsers.length} pending user{pendingUsers.length !== 1 ? "s" : ""} and grant them active status.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-64 rounded-md border">
            <div className="p-4 space-y-2">
              {pendingUsers.map((user) => (
                <div key={user.profile.user_id || user.profile.id} className="text-sm">
                  <div className="font-medium">{user.profile.email || user.authUser?.email}</div>
                  {user.profile.company_name && (
                    <div className="text-muted-foreground">{user.profile.company_name}</div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveDialogOpen(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button onClick={handleBulkApprove} disabled={isProcessing}>
              {isProcessing ? "Approving..." : `Approve ${pendingUsers.length} Users`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
