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
            created_at: string | null
            ends_at: string | null
            id: string
          impressions: number | null
          name: string
          placement: string | null
          spend: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["advertisement_status"]
          updated_at: string | null
        }
          Insert: {
            budget?: number | null
            clicks?: number | null
            created_at?: string | null
            id?: string
          impressions?: number | null
          name: string
          placement?: string | null
          spend?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["advertisement_status"]
          updated_at?: string | null
        }
          Update: {
            budget?: number | null
            clicks?: number | null
            created_at?: string | null
            id?: string
          impressions?: number | null
          name?: string
          placement?: string | null
          spend?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["advertisement_status"]
          updated_at?: string | null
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
      app_settings: {
        Row: {
          created_at: string
          hero_image_alt: string | null
          hero_image_url: string | null
          id: string
          login_url: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          hero_image_alt?: string | null
          hero_image_url?: string | null
          id?: string
          login_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          hero_image_alt?: string | null
          hero_image_url?: string | null
          id?: string
          login_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      dashboard: {
        Row: {
          c1_response: Json
          created_at: string | null
          hash: string
          is_stale: boolean
          owner_id: string | null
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
          is_stale?: boolean
          owner_id?: string | null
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
          is_stale?: boolean
          owner_id?: string | null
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
          created_at: string
          id: string
          name: string
          tokens: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          tokens?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          tokens?: Json
          updated_at?: string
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
          slug: string
          status: string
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
          logo_url?: string | null
          name?: string
          regions?: string[] | null
          slug?: string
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
            created_at: string | null
            engagement_weight: number | null
            evidence_weight: number | null
            freshness_weight: number | null
            id: number
            tag_match_weight: number | null
            tier_boost_weight: number | null
            updated_at: string | null
          }
          Insert: {
            created_at?: string | null
            engagement_weight?: number | null
            evidence_weight?: number | null
            freshness_weight?: number | null
            id?: number
            tag_match_weight?: number | null
            tier_boost_weight?: number | null
            updated_at?: string | null
          }
          Update: {
            created_at?: string | null
            engagement_weight?: number | null
            evidence_weight?: number | null
            freshness_weight?: number | null
            id?: number
            tag_match_weight?: number | null
            tier_boost_weight?: number | null
            updated_at?: string | null
          }
        Relationships: []
      }
      partner_veto_queue: {
        Row: {
          enqueued_at: string | null
          id: string
          partner_id: string
          processed_at: string | null
          status: Database["public"]["Enums"]["partner_veto_status"]
        }
        Insert: {
          enqueued_at?: string | null
          id?: string
          partner_id: string
          processed_at?: string | null
          status?: Database["public"]["Enums"]["partner_veto_status"]
        }
        Update: {
          enqueued_at?: string | null
          id?: string
          partner_id?: string
          processed_at?: string | null
          status?: Database["public"]["Enums"]["partner_veto_status"]
        }
        Relationships: []
      }
      partners: {
        Row: {
          created_at: string | null
          description: string | null
          engagement_score: number | null
          hidden: boolean
          hidden_reason: string | null
          id: string
          last_active_at: string | null
          manual_veto_required: boolean
          name: string
          slug: string
          sponsored: boolean
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          engagement_score?: number | null
          hidden?: boolean
          hidden_reason?: string | null
          id?: string
          last_active_at?: string | null
          manual_veto_required?: boolean
          name: string
          slug: string
          sponsored?: boolean
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          engagement_score?: number | null
          hidden?: boolean
          hidden_reason?: string | null
          id?: string
          last_active_at?: string | null
          manual_veto_required?: boolean
          name?: string
          slug?: string
          sponsored?: boolean
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company_name: string | null
          created_at: string | null
          email: string
          first_name: string | null
          id: string
          job_title: string | null
          last_name: string | null
          status: Database["public"]["Enums"]["profile_status"]
          updated_at: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string | null
          email: string
          first_name?: string | null
          id: string
          job_title?: string | null
          last_name?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
          updated_at?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string | null
          email?: string
          first_name?: string | null
          id?: string
          job_title?: string | null
          last_name?: string | null
          status?: Database["public"]["Enums"]["profile_status"]
          updated_at?: string | null
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          email_preferences: Json
          interest_tags: string[]
          search_credits: number
          search_credits_refresh_at: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          email_preferences?: Json
          interest_tags?: string[]
          search_credits?: number
          search_credits_refresh_at?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          email_preferences?: Json
          interest_tags?: string[]
          search_credits?: number
          search_credits_refresh_at?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      prompt: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_active: boolean
          scope: string
          sha256: string
          tenant_id: string | null
          version: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          scope: string
          sha256: string
          tenant_id?: string | null
          version: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          scope?: string
          sha256?: string
          tenant_id?: string | null
          version?: string
        }
        Relationships: []
      }
      report: {
        Row: {
          content: Json | null
          created_at: string | null
          file_sha256: string | null
          file_status: string | null
          id: string
          slug: string
          stored_path: string
          tenant_id: string | null
          title: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          content?: Json | null
          created_at?: string | null
          file_sha256?: string | null
          file_status?: string | null
          id?: string
          slug: string
          stored_path: string
          tenant_id?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          content?: Json | null
          created_at?: string | null
          file_sha256?: string | null
          file_status?: string | null
          id?: string
          slug?: string
          stored_path?: string
          tenant_id?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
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
      user_tokens: {
        Row: {
          created_at: string | null
          id: string
          last_reset_at: string | null
          tokens_remaining: number
          tokens_total: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          last_reset_at?: string | null
          tokens_remaining?: number
          tokens_total?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          last_reset_at?: string | null
          tokens_remaining?: number
          tokens_total?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      deduct_user_token: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      related_partners: {
        Args: { _user_id: string; _limit?: number | null }
        Returns: {
          description: string | null
          id: string
          name: string
          score: number | null
          slug: string
          sponsored: boolean
          tags: string[] | null
        }[]
      }
      refresh_user_search_credits: {
        Args: { p_user_id: string; p_default?: number | null }
        Returns: Database["public"]["Tables"]["user_profiles"]["Row"]
      }
    }
    Enums: {
      advertisement_status: "draft" | "scheduled" | "active" | "paused" | "ended"
      app_role:
        | "admin"
        | "channel_partner"
        | "vendor"
        | "distributor"
        | "end_user"
        | "member"
      partner_veto_status: "pending" | "processing" | "completed"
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
    },
  },
} as const
