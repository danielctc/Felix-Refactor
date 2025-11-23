import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CategoryFilterProps {
  categories: { value: string; label: string }[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  reportCounts?: Record<string, number>;
}

export function CategoryFilter({
  categories,
  selectedCategory,
  onCategoryChange,
  reportCounts = {},
}: CategoryFilterProps) {
  const allCount = Object.values(reportCounts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="flex flex-wrap gap-2 mb-6">
      <Button
        variant={selectedCategory === "" ? "default" : "outline"}
        size="sm"
        onClick={() => onCategoryChange("")}
        className={cn(
          "transition-all",
          selectedCategory === "" && "shadow-md"
        )}
      >
        All
        {allCount > 0 && (
          <span className="ml-2 text-xs opacity-70">({allCount})</span>
        )}
      </Button>
      {categories.map((category) => {
        const count = reportCounts[category.value] || 0;
        return (
          <Button
            key={category.value}
            variant={selectedCategory === category.value ? "default" : "outline"}
            size="sm"
            onClick={() => onCategoryChange(category.value)}
            className={cn(
              "transition-all",
              selectedCategory === category.value && "shadow-md"
            )}
          >
            {category.label.split(" & ")[0]}
            {count > 0 && (
              <span className="ml-2 text-xs opacity-70">({count})</span>
            )}
          </Button>
        );
      })}
    </div>
  );
}
