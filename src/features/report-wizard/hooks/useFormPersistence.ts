import { useEffect, useCallback } from "react";
import { UseFormReturn } from "react-hook-form";

interface FormPersistenceOptions {
  storageKey: string;
  form: UseFormReturn<any>;
  debounceMs?: number;
}

export function useFormPersistence({ storageKey, form, debounceMs = 1000 }: FormPersistenceOptions) {
  // Load saved form data on mount with validation
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        // Only restore if data exists and was saved within last 7 days
        if (data.timestamp && Date.now() - data.timestamp < 7 * 24 * 60 * 60 * 1000) {
          // Validate data before loading
          const values = data.values;
          
          // Check for sections limit (max 20)
          if (values.includedSections && Array.isArray(values.includedSections) && values.includedSections.length > 20) {
            console.warn(`[useFormPersistence] Saved data has ${values.includedSections.length} sections (max 20), trimming`);
            values.includedSections = values.includedSections.slice(0, 20);
          }
          
          form.reset(values);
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

  // Save form data to localStorage with debouncing and validation
  useEffect(() => {
    const subscription = form.watch((values) => {
      const timer = setTimeout(() => {
        try {
          // Validate before saving
          const valuesToSave = { ...values };
          
          // Enforce sections limit
          if (valuesToSave.includedSections && Array.isArray(valuesToSave.includedSections) && valuesToSave.includedSections.length > 20) {
            console.warn(`[useFormPersistence] Attempting to save ${valuesToSave.includedSections.length} sections (max 20), trimming`);
            valuesToSave.includedSections = valuesToSave.includedSections.slice(0, 20);
          }
          
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              values: valuesToSave,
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