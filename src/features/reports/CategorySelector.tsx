import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const REPORT_CATEGORIES = [
  { value: "markets-finance", label: "Markets & Finance" },
  { value: "companies-products", label: "Companies & Products" },
  { value: "history-society", label: "History & Society" },
  { value: "healthcare", label: "Healthcare" },
  { value: "compliance-regulatory", label: "Compliance & Regulatory" },
  { value: "science-technology", label: "Science & Technology" },
  { value: "miscellaneous", label: "Miscellaneous" },
];

interface CategorySelectorProps {
  reportId: string;
  currentCategory?: string;
  onSuccess?: () => void;
}

export function CategorySelector({ reportId, currentCategory, onSuccess }: CategorySelectorProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateCategory = useMutation({
    mutationFn: async (newCategory: string) => {
      const { error } = await supabase
        .from("research_reports")
        .update({ report_category: newCategory })
        .eq("id", reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research-reports"] });
      toast({
        title: "Category updated",
        description: "Report category has been successfully updated.",
      });
      onSuccess?.();
      setOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update category",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const selectedCategory = REPORT_CATEGORIES.find(
    (cat) => cat.value === currentCategory
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          size="sm"
        >
          {selectedCategory ? selectedCategory.label : "Select category..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command>
          <CommandInput placeholder="Search category..." />
          <CommandList>
            <CommandEmpty>No category found.</CommandEmpty>
            <CommandGroup>
              {REPORT_CATEGORIES.map((category) => (
                <CommandItem
                  key={category.value}
                  value={category.value}
                  onSelect={(value) => {
                    updateCategory.mutate(value);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      currentCategory === category.value ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {category.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
