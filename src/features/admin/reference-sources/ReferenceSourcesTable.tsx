import { useState } from "react";
import { Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  useReferenceSources,
  useUpdateReferenceSource,
  useDeleteReferenceSource,
} from "./hooks";
import { ReferenceSourceDialog } from "./ReferenceSourceDialog";
import type { ReferenceSource } from "./hooks";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ReferenceSourcesTable() {
  const { data: sources = [], isPending } = useReferenceSources();
  const updateSource = useUpdateReferenceSource();
  const deleteSource = useDeleteReferenceSource();
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<ReferenceSource | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sourceToDelete, setSourceToDelete] = useState<string | null>(null);

  const handleEdit = (source: ReferenceSource) => {
    setEditingSource(source);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingSource(null);
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setSourceToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (sourceToDelete) {
      deleteSource.mutate(sourceToDelete);
      setDeleteDialogOpen(false);
      setSourceToDelete(null);
    }
  };

  const handleToggleActive = (source: ReferenceSource) => {
    updateSource.mutate({
      id: source.id,
      is_active: !source.is_active,
    });
  };

  const handleToggleAutoInclude = (source: ReferenceSource) => {
    updateSource.mutate({
      id: source.id,
      auto_include: !source.auto_include,
    });
  };

  if (isPending) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-muted-foreground">
            Manage reference URLs that are automatically included in report context
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Add Reference Source
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Auto Include</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Tags</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  No reference sources configured
                </TableCell>
              </TableRow>
            ) : (
              sources.map((source) => (
                <TableRow key={source.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {source.name}
                      <a
                        href={`https://${source.domain}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    {source.description && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {source.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <code className="text-xs bg-muted px-2 py-1 rounded">
                      {source.domain}
                    </code>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{source.priority}</Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={source.auto_include}
                      onCheckedChange={() => handleToggleAutoInclude(source)}
                      disabled={updateSource.isPending}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={source.is_active}
                      onCheckedChange={() => handleToggleActive(source)}
                      disabled={updateSource.isPending}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {source.tags?.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(source)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(source.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ReferenceSourceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        source={editingSource}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Reference Source</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this reference source? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
