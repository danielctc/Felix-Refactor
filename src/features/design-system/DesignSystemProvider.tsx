import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getSupabaseClient } from "@/lib/supabase-safe";
import type { TablesInsert, Tables } from "@/integrations/supabase/types";
import { defaultDesignTokens } from "./defaultTokens";
import type {
  ColorTokenName,
  DesignTokens,
  PartialDesignTokens,
  ThemeMode,
} from "./types";
import {
  areTokensEqual,
  ensureHslFormat,
  mergeDesignTokens,
} from "./utils";

interface DesignSystemContextValue {
  tokens: DesignTokens;
  loading: boolean;
  saving: boolean;
  hasChanges: boolean;
  error: string | null;
  updateColor: (mode: ThemeMode, token: ColorTokenName, value: string) => void;
  updateRadius: (value: string) => void;
  updateFont: (
    family: keyof DesignTokens["typography"]["fontFamilies"],
    value: string
  ) => void;
  updateTypographyScale: (options: {
    baseFontSize?: string;
    lineHeight?: string;
  }) => void;
  resetToDefaults: () => void;
  saveTokens: () => Promise<void>;
  refreshTokens: () => Promise<void>;
  exportTheme: () => void;
  importTheme: (theme: any) => void;
}

const DesignSystemContext = createContext<DesignSystemContextValue | null>(null);

const STYLE_ELEMENT_ID = "design-system-variables";

const applyCssVariables = (tokens: DesignTokens) => {
  if (typeof document === "undefined") return;
  const lightVars = Object.entries(tokens.colors.light)
    .map(([key, value]) => `  --${key}: ${value};`)
    .join("\n");
  const darkVars = Object.entries(tokens.colors.dark)
    .map(([key, value]) => `  --${key}: ${value};`)
    .join("\n");

  const fonts = `  --font-sans: ${tokens.typography.fontFamilies.sans};\n  --font-heading: ${tokens.typography.fontFamilies.heading};\n  --font-mono: ${tokens.typography.fontFamilies.mono};\n  --font-size-base: ${tokens.typography.baseFontSize};\n  --line-height-base: ${tokens.typography.lineHeight};`;
  const radius = `  --radius: ${tokens.radii.base};`;
  const metrics = `body {\n  font-size: ${tokens.typography.baseFontSize};\n  line-height: ${tokens.typography.lineHeight};\n}`;

  let styleElement = (document as any).getElementById(STYLE_ELEMENT_ID) as any | null;
  if (!styleElement) {
    styleElement = (document as any).createElement("style");
    styleElement.id = STYLE_ELEMENT_ID;
    (document as any).head.appendChild(styleElement);
  }

  styleElement.innerHTML = `:root {\n${lightVars}\n${fonts}\n${radius}\n}\n\n.dark {\n${darkVars}\n${fonts}\n${radius}\n}\n\n${metrics}`;
};

type DesignSystemRow = Tables<"design_system">;

const getDesignTokensRecord = async (): Promise<
  Pick<DesignSystemRow, "id" | "tokens"> | null
> => {
  console.log("DesignSystemProvider: Fetching design tokens from database");
  
  const supabase = getSupabaseClient();
  if (!supabase) {
    console.log('DesignSystemProvider: Supabase unavailable, using defaults');
    return null;
  }

  const { data, error } = await supabase
    .from("design_system" as any)
    .select("id, tokens")
    .eq("name", "default")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("DesignSystemProvider: Error fetching design tokens", error);
    throw error;
  }

  console.log("DesignSystemProvider: Fetched design tokens", data);
  return data;
};

export const DesignSystemProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  console.log("DesignSystemProvider: Initializing");
  
  const [tokens, setTokens] = useState<DesignTokens>(() =>
    mergeDesignTokens(defaultDesignTokens)
  );
  const [initialTokens, setInitialTokens] = useState<DesignTokens>(() =>
    mergeDesignTokens(defaultDesignTokens)
  );
  const initialTokensRef = useRef(initialTokens);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false); // Start with false to allow render
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    initialTokensRef.current = initialTokens;
  }, [initialTokens]);

  useEffect(() => {
    applyCssVariables(tokens);
  }, [tokens]);

  const setTokensAndFlag = useCallback(
    (updater: (current: DesignTokens) => DesignTokens) => {
      setTokens((current) => {
        const next = updater(current);
        setHasChanges(!areTokensEqual(next, initialTokensRef.current));
        return next;
      });
    },
    []
  );

  const refreshTokens = useCallback(async () => {
    console.log("DesignSystemProvider: Fetching design tokens");
    setLoading(true);
    setError(null);
    try {
      const data = await getDesignTokensRecord();
      console.log("DesignSystemProvider: Received data", data ? "with tokens" : "null");
      if (data?.tokens) {
        const merged = mergeDesignTokens(
          defaultDesignTokens,
          (data.tokens as PartialDesignTokens | null) ?? null
        );
        setTokens(merged);
        setInitialTokens(merged);
        setRecordId(data.id ?? null);
        setHasChanges(false);
        console.log("DesignSystemProvider: Applied custom tokens");
      } else {
        const fallback = mergeDesignTokens(defaultDesignTokens);
        setTokens(fallback);
        setInitialTokens(fallback);
        setRecordId(null);
        setHasChanges(false);
        console.log("DesignSystemProvider: Using default tokens");
      }
    } catch (err) {
      console.error("DesignSystemProvider: Failed to load design tokens", err);
      setError("Unable to load design system settings. Using defaults.");
      // Always fall back to defaults - never block rendering
      const fallback = mergeDesignTokens(defaultDesignTokens);
      setTokens(fallback);
      setInitialTokens(fallback);
      setRecordId(null);
      setHasChanges(false);
    } finally {
      setLoading(false);
      console.log("DesignSystemProvider: Initialization complete");
    }
  }, []);

  useEffect(() => {
    refreshTokens();
  }, [refreshTokens]);

  const updateColor = useCallback(
    (mode: ThemeMode, token: ColorTokenName, value: string) => {
      const formatted = ensureHslFormat(value);
      if (!formatted) return;
      setTokensAndFlag((current) => ({
        ...current,
        colors: {
          ...current.colors,
          [mode]: {
            ...current.colors[mode],
            [token]: formatted,
          },
        },
      }));
    },
    [setTokensAndFlag]
  );

  const updateRadius = useCallback(
    (value: string) => {
      setTokensAndFlag((current) => ({
        ...current,
        radii: {
          ...current.radii,
          base: value,
        },
      }));
    },
    [setTokensAndFlag]
  );

  const updateFont = useCallback(
    (
      family: keyof DesignTokens["typography"]["fontFamilies"],
      value: string
    ) => {
      setTokensAndFlag((current) => ({
        ...current,
        typography: {
          ...current.typography,
          fontFamilies: {
            ...current.typography.fontFamilies,
            [family]: value,
          },
        },
      }));
    },
    [setTokensAndFlag]
  );

  const updateTypographyScale = useCallback(
    ({ baseFontSize, lineHeight }: { baseFontSize?: string; lineHeight?: string }) => {
      setTokensAndFlag((current) => ({
        ...current,
        typography: {
          ...current.typography,
          baseFontSize: baseFontSize ?? current.typography.baseFontSize,
          lineHeight: lineHeight ?? current.typography.lineHeight,
        },
      }));
    },
    [setTokensAndFlag]
  );

  const resetToDefaults = useCallback(() => {
    const reset = mergeDesignTokens(defaultDesignTokens);
    setTokens(reset);
    setHasChanges(!areTokensEqual(reset, initialTokensRef.current));
  }, []);

  const saveTokens = useCallback(async () => {
    console.log("DesignSystemProvider: Saving design tokens");
    
    const supabase = getSupabaseClient();
    if (!supabase) {
      const errorMsg = "Cannot save: Backend connection unavailable";
      setError(errorMsg);
      throw new Error("Supabase not available");
    }

    setSaving(true);
    setError(null);
    
    // Keep current tokens for optimistic UI
    const tokensToSave = tokens;
    
    try {
      const payload: TablesInsert<"design_system"> = {
        id: recordId ?? undefined,
        name: "default",
        tokens: tokensToSave as unknown as TablesInsert<"design_system">["tokens"],
      } as any;
      
      console.log("DesignSystemProvider: Attempting to save with payload:", { 
        hasId: !!recordId, 
        name: payload.name 
      });
      
      const { data, error: upsertError } = await supabase
        .from("design_system" as any)
        .upsert(payload, { onConflict: "name" })
        .select()
        .single();
        
      if (upsertError) {
        console.error("DesignSystemProvider: Upsert error:", upsertError);
        
        // Check for specific error types
        if (upsertError.code === "42501") {
          const rlsError = "Permission denied: You don't have access to save design tokens. Please check your admin privileges or contact support.";
          setError(rlsError);
          throw new Error(rlsError);
        } else if (upsertError.code === "23505") {
          const uniqueError = "A design token with this name already exists. Please refresh and try again.";
          setError(uniqueError);
          throw new Error(uniqueError);
        } else {
          setError(`Database error: ${upsertError.message}`);
          throw upsertError;
        }
      }
      
      if (!data) {
        throw new Error("Save succeeded but no data returned");
      }
      
      console.log("DesignSystemProvider: Save successful, verifying...");
      
      // Verify the save by reading back from database
      const { data: verifyData, error: verifyError } = await supabase
        .from("design_system" as any)
        .select("id, tokens")
        .eq("name", "default")
        .single();
        
      if (verifyError || !verifyData) {
        console.error("DesignSystemProvider: Verification failed:", verifyError);
        throw new Error("Save verification failed - data may not have persisted");
      }
      
      console.log("DesignSystemProvider: Verification successful, tokens persisted");
      
      // Update local state with verified persisted data
      setRecordId(verifyData.id ?? null);
      const persisted = mergeDesignTokens(tokensToSave);
      setInitialTokens(persisted);
      initialTokensRef.current = persisted;
      setTokens(persisted);
      applyCssVariables(persisted);
      setHasChanges(false);
      
    } catch (err) {
      console.error("DesignSystemProvider: Failed to save design tokens", err);
      
      if (!error) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
        setError(`Failed to save: ${errorMessage}. Please try again or contact support if the issue persists.`);
      }
      
      throw err;
    } finally {
      setSaving(false);
    }
  }, [recordId, tokens, error]);

  const exportTheme = useCallback(() => {
    const themeData = {
      name: "Custom Theme",
      version: "1.0",
      exportedAt: new Date().toISOString(),
      tokens: tokens,
    };
    
    const dataStr = JSON.stringify(themeData, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `design-system-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [tokens]);

  const importTheme = useCallback((theme: PartialDesignTokens) => {
    try {
      const imported = mergeDesignTokens(theme);
      setTokens(imported);
      applyCssVariables(imported);
      setHasChanges(true); // Always mark as changed when importing
    } catch (err) {
      console.error("DesignSystemProvider: Failed to import theme", err);
      const errorMessage = err instanceof Error ? err.message : "Invalid theme format";
      setError(`Import failed: ${errorMessage}`);
      throw err;
    }
  }, []);

  const value = useMemo<DesignSystemContextValue>(
    () => ({
      tokens,
      loading,
      saving,
      hasChanges,
      error,
      updateColor,
      updateRadius,
      updateFont,
      updateTypographyScale,
      resetToDefaults,
      saveTokens,
      refreshTokens,
      exportTheme,
      importTheme,
    }),
    [
      tokens,
      loading,
      saving,
      hasChanges,
      error,
      updateColor,
      updateRadius,
      updateFont,
      updateTypographyScale,
      resetToDefaults,
      saveTokens,
      refreshTokens,
      exportTheme,
      importTheme,
    ]
  );

  return (
    <DesignSystemContext.Provider value={value}>
      {children}
    </DesignSystemContext.Provider>
  );
};

export const useDesignSystem = () => {
  const context = useContext(DesignSystemContext);
  if (!context) {
    throw new Error("useDesignSystem must be used within a DesignSystemProvider");
  }
  return context;
};
