import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import * as Icons from "lucide-react";

const COMMON_ICONS = [
  "Wand2", "Sparkles", "Zap", "Rocket", "Target", "TrendingUp", "BarChart3",
  "PieChart", "Activity", "Award", "CheckCircle2", "Star", "Crown", "Gem",
  "Lightbulb", "Code", "Database", "Server", "Cloud", "Package", "Settings",
  "Shield", "Lock", "Key", "Users", "User", "UserCheck", "Briefcase", "FileText",
  "FolderOpen", "Search", "Filter", "LayoutGrid", "Layers", "Box", "Boxes",
];

interface IconPickerProps {
  value: string;
  onChange: (iconName: string) => void;
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const filteredIcons = search
    ? COMMON_ICONS.filter((name) => name.toLowerCase().includes(search.toLowerCase()))
    : COMMON_ICONS;

  const IconComponent = (Icons as any)[value] || Icons.Wand2;

  return (
    <div className="space-y-2">
      <Label>Icon</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start">
            <IconComponent className="w-4 h-4 mr-2" />
            {value}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <div className="p-2 border-b">
            <Input
              placeholder="Search icons..."
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                const value = (e.currentTarget as any).value;
                setSearch(value);
              }}
            />
          </div>
          <ScrollArea className="h-64">
            <div className="grid grid-cols-6 gap-1 p-2">
              {filteredIcons.map((iconName) => {
                const Icon = (Icons as any)[iconName];
                return (
                  <Button
                    key={iconName}
                    variant={value === iconName ? "default" : "ghost"}
                    size="sm"
                    className="h-10 w-10 p-0"
                    onClick={() => {
                      onChange(iconName);
                      setOpen(false);
                    }}
                    title={iconName}
                  >
                    <Icon className="w-4 h-4" />
                  </Button>
                );
              })}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>
    </div>
  );
}
