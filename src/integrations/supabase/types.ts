export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      advertisements: {
        Row: {
          budget: number | null
          clicks: number | null
          created_at: string
          ends_at: string | null
          id: string
          impressions: number | null
          name: string
          placement: string | null
          spend: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["advertisement_status"]
          updated_at: string
        }
        Insert: {
          budget?: number | null
          clicks?: number | null
          created_at?: string
          ends_at?: string | null
          id?: string
          impressions?: number | null
          name: string
          placement?: string | null
          spend?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["advertisement_status"]
          updated_at?: string
        }
        Update: {
          budget?: number | null
          clicks?: number | null
          created_at?: string
          ends_at?: string | null
          id?: string
          impressions?: number | null
          name?: string
          placement?: string | null
          spend?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["advertisement_status"]
          updated_at?: string
        }
        Relationships: []
      }
      analytics_event: {
        Row: {
          created_at: string | null
          event: string
          id: string
          ip_hash: string | null
          meta: Json | null
          partner_id: string | null
          report_slug: string | null
          route: string | null
          session_id: string | null
          tech_tags: string[] | null
          tenant_id: string | null
          user_id: string
          vendor: string | null
        }
        Insert: {
          created_at?: string | null
          event: string
          id?: string
          ip_hash?: string | null
          meta?: Json | null
          partner_id?: string | null
          report_slug?: string | null
          route?: string | null
          session_id?: string | null
          tech_tags?: string[] | null
          tenant_id?: string | null
          user_id: string
          vendor?: string | null
        }
        Update: {
          created_at?: string | null
          event?: string
          id?: string
          ip_hash?: string | null
          meta?: Json | null
          partner_id?: string | null
          report_slug?: string | null
          route?: string | null
          session_id?: string | null
          tech_tags?: string[] | null
          tenant_id?: string | null
          user_id?: string
          vendor?: string | null
        }
        Relationships: []
      }
      dashboard: {
        Row: {
          c1_response: Json
          created_at: string | null
          hash: string
          is_stale: boolean | null
          prompt_sha256: string | null
          prompt_version: string | null
          slug: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          c1_response: Json
          created_at?: string | null
          hash: string
          is_stale?: boolean | null
          prompt_sha256?: string | null
          prompt_version?: string | null
          slug: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          c1_response?: Json
          created_at?: string | null
          hash?: string
          is_stale?: boolean | null
          prompt_sha256?: string | null
          prompt_version?: string | null
          slug?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      design_tokens: {
        Row: {
          created_at: string | null
          id: string
          name: string
          tokens: Json
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          tokens?: Json
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          tokens?: Json
          updated_at?: string | null
        }
        Relationships: []
      }
      partner: {
        Row: {
          certifications: Json | null
          domain: string | null
          id: string
          industries: string[] | null
          logo_url: string | null
          name: string
          regions: string[] | null
          slug: string | null
          status: string | null
          summary: string | null
          tech_tags: string[] | null
          tier: string | null
          updated_at: string | null
          verified_level: string | null
          website: string | null
        }
        Insert: {
          certifications?: Json | null
          domain?: string | null
          id?: string
          industries?: string[] | null
          logo_url?: string | null
          name: string
          regions?: string[] | null
          slug?: string | null
          status?: string | null
          summary?: string | null
          tech_tags?: string[] | null
          tier?: string | null
          updated_at?: string | null
          verified_level?: string | null
          website?: string | null
        }
        Update: {
          certifications?: Json | null
          domain?: string | null
          id?: string
          industries?: string[] | null
          logo_url?: string | null
          name?: string
          regions?: string[] | null
          slug?: string | null
          status?: string | null
          summary?: string | null
          tech_tags?: string[] | null
          tier?: string | null
          updated_at?: string | null
          verified_level?: string | null
          website?: string | null
        }
        Relationships: []
      }
      partner_weights: {
        Row: {
          created_at: string
          engagement_weight: number
          evidence_weight: number
          freshness_weight: number
          id: string
          tag_match_weight: number
          tier_boost_weight: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          engagement_weight?: number
          evidence_weight?: number
          freshness_weight?: number
          id?: string
          tag_match_weight?: number
          tier_boost_weight?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          engagement_weight?: number
          evidence_weight?: number
          freshness_weight?: number
          id?: string
          tag_match_weight?: number
          tier_boost_weight?: number
          updated_at?: string
        }
        Relationships: []
      }
      partners: {
        Row: {
          created_at: string
          description: string | null
          engagement_score: number
          hidden: boolean
          hidden_reason: string | null
          id: string
          last_active_at: string | null
          manual_veto_required: boolean
          name: string
          slug: string
          sponsored: boolean
          tags: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          engagement_score?: number
          hidden?: boolean
          hidden_reason?: string | null
          id?: string
          last_active_at?: string | null
          manual_veto_required?: boolean
          name: string
          slug: string
          sponsored?: boolean
          tags?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          engagement_score?: number
          hidden?: boolean
          hidden_reason?: string | null
          id?: string
          last_active_at?: string | null
          manual_veto_required?: boolean
          name?: string
          slug?: string
          sponsored?: boolean
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      report: {
        Row: {
          created_at: string | null
          file_sha256: string | null
          file_status: string | null
          id: string
          slug: string
          stored_path: string
          tenant_id: string | null
        }
        Insert: {
          created_at?: string | null
          file_sha256?: string | null
          file_status?: string | null
          id?: string
          slug: string
          stored_path: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string | null
          file_sha256?: string | null
          file_status?: string | null
          id?: string
          slug?: string
          stored_path?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company_name: string | null
          created_at: string
          email: string
          first_name: string | null
          id: string
          job_title: string | null
          last_name: string | null
          status: Database["public"]["Enums"]["profile_status"]
          updated_at: string
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          id: string
          job_title?: string | null
          last_name?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
          updated_at?: string
        }
        Update: {
          company_name?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          job_title?: string | null
          last_name?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      prompt: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_active: boolean
          name: string
          scope: string
          sha256: string
          tenant_id: string | null
          type: string | null
          updated_at: string | null
          version: number
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          name: string
          scope: string
          sha256: string
          tenant_id?: string | null
          type?: string | null
          updated_at?: string | null
          version?: number
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          name?: string
          scope?: string
          sha256?: string
          tenant_id?: string | null
          type?: string | null
          updated_at?: string | null
          version?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          email_preferences: Json
          interest_tags: string[]
          search_credits: number
          search_credits_refresh_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          email_preferences?: Json
          interest_tags?: string[]
          search_credits?: number
          search_credits_refresh_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          email_preferences?: Json
          interest_tags?: string[]
          search_credits?: number
          search_credits_refresh_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      related_partners: {
        Args: {
          _limit?: number
          _user_id: string
        }
        Returns: {
          description: string | null
          id: string
          name: string
          score: number
          slug: string
          sponsored: boolean
          tags: string[]
        }[]
      }
      refresh_user_search_credits: {
        Args: {
          p_default?: number
          p_user_id: string
        }
        Returns: Database["public"]["Tables"]["user_profiles"]["Row"]
      }
    }
    Enums: {
      advertisement_status:
        | "draft"
        | "scheduled"
        | "active"
        | "paused"
        | "ended"
      app_role:
        | "admin"
        | "channel_partner"
        | "vendor"
        | "distributor"
        | "end_user"
        | "member"
      profile_status: "pending" | "active" | "disabled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "channel_partner",
        "vendor",
        "distributor",
        "end_user",
      ],
      profile_status: [
        "pending",
        "active",
        "disabled",
      ],
    },
  },
} as const
