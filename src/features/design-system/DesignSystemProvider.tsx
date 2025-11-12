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

type DesignTokensRow = Tables<"design_tokens">;

const getDesignTokensRecord = async (): Promise<
  Pick<DesignTokensRow, "id" | "tokens"> | null
> => {
  console.log("DesignSystemProvider: Fetching design tokens from database");
  
  const supabase = getSupabaseClient();
  if (!supabase) {
    console.log('DesignSystemProvider: Supabase unavailable, using defaults');
    return null;
  }

  const { data, error } = await supabase
    .from("design_tokens")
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
      const payload: TablesInsert<"design_tokens"> = {
        id: recordId ?? undefined,
        name: "default",
        tokens: tokensToSave as unknown as TablesInsert<"design_tokens">["tokens"],
      };
      
      console.log("DesignSystemProvider: Attempting to save...");
      const { data, error: upsertError } = await supabase
        .from("design_tokens")
        .upsert(payload, { onConflict: "name" })
        .select()
        .single();
        
      if (upsertError) {
        console.error("DesignSystemProvider: Upsert error:", upsertError);
        
        // Check for specific error types
        if (upsertError.code === "42501") {
          // RLS policy violation
          const rlsError = "Permission denied: You don't have access to save design tokens. Please check your admin privileges or contact support.";
          setError(rlsError);
          throw new Error(rlsError);
        } else if (upsertError.code === "23505") {
          // Unique constraint violation
          const uniqueError = "A design token with this name already exists. Please refresh and try again.";
          setError(uniqueError);
          throw new Error(uniqueError);
        } else {
          // Generic error
          setError(`Database error: ${upsertError.message}`);
          throw upsertError;
        }
      }
      
      if (data) {
        setRecordId(data.id ?? null);
        const persisted = mergeDesignTokens(tokensToSave);
        setInitialTokens(persisted);
        initialTokensRef.current = persisted;
        setTokens(persisted);
        setHasChanges(false);
        console.log("DesignSystemProvider: Successfully saved design tokens");
      }
    } catch (err) {
      console.error("DesignSystemProvider: Failed to save design tokens", err);
      
      // If error wasn't already set with a specific message, set a generic one
      if (!error) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
        setError(`Failed to save: ${errorMessage}. Please try again or contact support if the issue persists.`);
      }
      
      // Attempt retry once after a delay
      console.log("DesignSystemProvider: Will attempt retry in 2 seconds...");
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      try {
        console.log("DesignSystemProvider: Retrying save...");
        const payload: TablesInsert<"design_tokens"> = {
          id: recordId ?? undefined,
          name: "default",
          tokens: tokensToSave as unknown as TablesInsert<"design_tokens">["tokens"],
        };
        
        const { data: retryData, error: retryError } = await supabase
          .from("design_tokens")
          .upsert(payload, { onConflict: "name" })
          .select()
          .single();
          
        if (!retryError && retryData) {
          console.log("DesignSystemProvider: Retry successful!");
          setRecordId(retryData.id ?? null);
          const persisted = mergeDesignTokens(tokensToSave);
          setInitialTokens(persisted);
          initialTokensRef.current = persisted;
          setTokens(persisted);
          setHasChanges(false);
          setError(null);
          return; // Success on retry
        } else {
          console.error("DesignSystemProvider: Retry failed:", retryError);
        }
      } catch (retryErr) {
        console.error("DesignSystemProvider: Retry exception:", retryErr);
      }
      
      throw err;
    } finally {
      setSaving(false);
    }
  }, [recordId, tokens, error]);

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
