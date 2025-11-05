import { useEffect, useCallback } from "react";
import { UseFormReturn } from "react-hook-form";

interface FormPersistenceOptions {
  storageKey: string;
  form: UseFormReturn<any>;
  debounceMs?: number;
}

export function useFormPersistence({ storageKey, form, debounceMs = 1000 }: FormPersistenceOptions) {
  // Load saved form data on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        // Only restore if data exists and was saved within last 7 days
        if (data.timestamp && Date.now() - data.timestamp < 7 * 24 * 60 * 60 * 1000) {
          form.reset(data.values);
        } else {
          // Clear expired data
          localStorage.removeItem(storageKey);
        }
      }
    } catch (error) {
      console.error("Failed to load saved form data:", error);
      localStorage.removeItem(storageKey);
    }
  }, [storageKey, form]);

  // Save form data to localStorage with debouncing
  useEffect(() => {
    const subscription = form.watch((values) => {
      const timer = setTimeout(() => {
        try {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              values,
              timestamp: Date.now(),
            })
          );
        } catch (error) {
          console.error("Failed to save form data:", error);
        }
      }, debounceMs);

      return () => clearTimeout(timer);
    });

    return () => subscription.unsubscribe();
  }, [form, storageKey, debounceMs]);

  // Clear saved data
  const clearSaved = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.error("Failed to clear saved form data:", error);
    }
  }, [storageKey]);

  // Check if there's saved data
  const hasSavedData = useCallback(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return false;
      
      const data = JSON.parse(saved);
      return data.timestamp && Date.now() - data.timestamp < 7 * 24 * 60 * 60 * 1000;
    } catch {
      return false;
    }
  }, [storageKey]);

  return { clearSaved, hasSavedData };
}