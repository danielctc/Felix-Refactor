import * as React from "react";
import { Check, X } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";

interface EntityComboboxProps {
  value: string[];
  onChange: (value: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  maxItems?: number;
  className?: string;
}

export function EntityCombobox({
  value = [],
  onChange,
  suggestions = [],
  placeholder = "Add entities...",
  maxItems,
  className,
}: EntityComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState("");
  
  // Ensure value is always an array
  const safeValue = Array.isArray(value) ? value : [];

  const handleSelect = (selectedValue: string) => {
    if (!safeValue.includes(selectedValue) && (!maxItems || safeValue.length < maxItems)) {
      onChange([...safeValue, selectedValue]);
      setInputValue("");
    }
  };

  const handleRemove = (item: string) => {
    onChange(safeValue.filter((v) => v !== item));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      const trimmedValue = inputValue.trim();
      if (!safeValue.includes(trimmedValue) && (!maxItems || safeValue.length < maxItems)) {
        onChange([...safeValue, trimmedValue]);
        setInputValue("");
      }
    }
    // Backspace on empty input removes last item
    if (e.key === "Backspace" && !inputValue && safeValue.length > 0) {
      e.preventDefault();
      onChange(safeValue.slice(0, -1));
    }
    // Escape closes popover
    if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const filteredSuggestions = suggestions.filter(
    (suggestion) =>
      !safeValue.includes(suggestion) &&
      suggestion.toLowerCase().includes(inputValue.toLowerCase())
  );

  return (
    <div className={cn("space-y-2", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-start text-left font-normal"
            disabled={maxItems ? safeValue.length >= maxItems : false}
          >
            {safeValue.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              <span className="text-muted-foreground">
                {maxItems ? `${safeValue.length} of ${maxItems} selected` : `${safeValue.length} selected`}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Type and press Enter to add..."
              value={inputValue}
              onValueChange={setInputValue}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            {maxItems && safeValue.length > 0 && (
              <div className="px-2 py-1.5 text-xs text-muted-foreground border-b">
                {safeValue.length} of {maxItems} selected
              </div>
            )}
            <CommandList>
              {inputValue && !filteredSuggestions.includes(inputValue) && !safeValue.includes(inputValue.trim()) && (
                <CommandEmpty>
                  <div className="py-6 text-center">
                    <p className="text-sm text-muted-foreground">Press <kbd className="px-1.5 py-0.5 text-xs bg-muted rounded border">Enter</kbd> to add "{inputValue}"</p>
                  </div>
                </CommandEmpty>
              )}
              {inputValue && safeValue.includes(inputValue.trim()) && (
                <CommandEmpty>
                  <div className="py-6 text-center">
                    <p className="text-sm text-muted-foreground">Already added</p>
                  </div>
                </CommandEmpty>
              )}
              {filteredSuggestions.length > 0 && (
                <CommandGroup heading="Suggestions">
                  {filteredSuggestions.map((suggestion) => (
                    <CommandItem
                      key={suggestion}
                      value={suggestion}
                      onSelect={() => {
                        handleSelect(suggestion);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          safeValue.includes(suggestion) ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {suggestion}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {safeValue.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {safeValue.map((item) => (
            <Badge key={item} variant="secondary" className="gap-1">
              {item}
              <button
                type="button"
                onClick={() => handleRemove(item)}
                className="ml-1 rounded-full outline-none hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
