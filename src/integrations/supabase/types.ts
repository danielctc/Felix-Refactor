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
          clicks: number | null
          created_at: string | null
          description: string | null
          ends_at: string | null
          id: string
          image_url: string | null
          impressions: number | null
          is_active: boolean
          link_url: string | null
          name: string | null
          placement: string | null
          spend: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["advertisement_status"] | null
          title: string
          updated_at: string | null
        }
        Insert: {
          clicks?: number | null
          created_at?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          impressions?: number | null
          is_active?: boolean
          link_url?: string | null
          name?: string | null
          placement?: string | null
          spend?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["advertisement_status"] | null
          title: string
          updated_at?: string | null
        }
        Update: {
          clicks?: number | null
          created_at?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          impressions?: number | null
          is_active?: boolean
          link_url?: string | null
          name?: string | null
          placement?: string | null
          spend?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["advertisement_status"] | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      analytics_event: {
        Row: {
          created_at: string | null
          event: string
          id: string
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
          customer_logo_url: string | null
          dashboard_hero_image_alt: string | null
          dashboard_hero_image_url: string | null
          dashboard_secondary_image_alt: string | null
          dashboard_secondary_image_url: string | null
          default_control_frame_template_id: string | null
          default_prompt_version: string | null
          hero_image_alt: string | null
          hero_image_url: string | null
          hero_video_url: string | null
          id: string
          landing_secondary_image_alt: string | null
          landing_secondary_image_url: string | null
          login_url: string | null
          partners_sidebar_image_url: string | null
          reports_sidebar_image_url: string | null
          updated_at: string
          video_guide_url: string | null
          wizard_completion_image_url: string | null
        }
        Insert: {
          created_at?: string
          customer_logo_url?: string | null
          dashboard_hero_image_alt?: string | null
          dashboard_hero_image_url?: string | null
          dashboard_secondary_image_alt?: string | null
          dashboard_secondary_image_url?: string | null
          default_control_frame_template_id?: string | null
          default_prompt_version?: string | null
          hero_image_alt?: string | null
          hero_image_url?: string | null
          hero_video_url?: string | null
          id?: string
          landing_secondary_image_alt?: string | null
          landing_secondary_image_url?: string | null
          login_url?: string | null
          partners_sidebar_image_url?: string | null
          reports_sidebar_image_url?: string | null
          updated_at?: string
          video_guide_url?: string | null
          wizard_completion_image_url?: string | null
        }
        Update: {
          created_at?: string
          customer_logo_url?: string | null
          dashboard_hero_image_alt?: string | null
          dashboard_hero_image_url?: string | null
          dashboard_secondary_image_alt?: string | null
          dashboard_secondary_image_url?: string | null
          default_control_frame_template_id?: string | null
          default_prompt_version?: string | null
          hero_image_alt?: string | null
          hero_image_url?: string | null
          hero_video_url?: string | null
          id?: string
          landing_secondary_image_alt?: string | null
          landing_secondary_image_url?: string | null
          login_url?: string | null
          partners_sidebar_image_url?: string | null
          reports_sidebar_image_url?: string | null
          updated_at?: string
          video_guide_url?: string | null
          wizard_completion_image_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_settings_default_control_frame_template_id_fkey"
            columns: ["default_control_frame_template_id"]
            isOneToOne: false
            referencedRelation: "control_frame_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      bento_layout: {
        Row: {
          component_id: string
          content_type: string
          created_at: string | null
          description: string | null
          display_order: number
          edit_route: string | null
          grid_span: string
          has_content: boolean | null
          id: string
          image_alt: string | null
          image_url: string | null
          is_active: boolean | null
          label: string
          page_route: string
          route: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          component_id: string
          content_type: string
          created_at?: string | null
          description?: string | null
          display_order: number
          edit_route?: string | null
          grid_span: string
          has_content?: boolean | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          is_active?: boolean | null
          label: string
          page_route?: string
          route: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          component_id?: string
          content_type?: string
          created_at?: string | null
          description?: string | null
          display_order?: number
          edit_route?: string | null
          grid_span?: string
          has_content?: boolean | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          is_active?: boolean | null
          label?: string
          page_route?: string
          route?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      c1_tool_executions: {
        Row: {
          duration_ms: number | null
          error_message: string | null
          executed_at: string | null
          id: string
          input_params: Json | null
          output_result: Json | null
          report_slug: string | null
          success: boolean | null
          tool_id: string | null
          user_id: string | null
        }
        Insert: {
          duration_ms?: number | null
          error_message?: string | null
          executed_at?: string | null
          id?: string
          input_params?: Json | null
          output_result?: Json | null
          report_slug?: string | null
          success?: boolean | null
          tool_id?: string | null
          user_id?: string | null
        }
        Update: {
          duration_ms?: number | null
          error_message?: string | null
          executed_at?: string | null
          id?: string
          input_params?: Json | null
          output_result?: Json | null
          report_slug?: string | null
          success?: boolean | null
          tool_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "c1_tool_executions_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "c1_tools"
            referencedColumns: ["id"]
          },
        ]
      }
      c1_tools: {
        Row: {
          api_key_env_var: string | null
          c1_enabled: boolean | null
          c1_system_prompt_hint: string | null
          category: string
          created_at: string | null
          description: string
          endpoint_url: string | null
          id: string
          is_active: boolean | null
          last_test_at: string | null
          name: string
          output_schema: Json | null
          parameters: Json
          provider: string
          requires_api_key: boolean | null
          test_passed: boolean | null
          updated_at: string | null
        }
        Insert: {
          api_key_env_var?: string | null
          c1_enabled?: boolean | null
          c1_system_prompt_hint?: string | null
          category: string
          created_at?: string | null
          description: string
          endpoint_url?: string | null
          id?: string
          is_active?: boolean | null
          last_test_at?: string | null
          name: string
          output_schema?: Json | null
          parameters: Json
          provider: string
          requires_api_key?: boolean | null
          test_passed?: boolean | null
          updated_at?: string | null
        }
        Update: {
          api_key_env_var?: string | null
          c1_enabled?: boolean | null
          c1_system_prompt_hint?: string | null
          category?: string
          created_at?: string | null
          description?: string
          endpoint_url?: string | null
          id?: string
          is_active?: boolean | null
          last_test_at?: string | null
          name?: string
          output_schema?: Json | null
          parameters?: Json
          provider?: string
          requires_api_key?: boolean | null
          test_passed?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      chart_requirements: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean
          report_type: string
          requirements: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean
          report_type: string
          requirements: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean
          report_type?: string
          requirements?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      community_activity: {
        Row: {
          avg_answer_time: number | null
          contributors: number | null
          created_at: string | null
          downloads: number | null
          forks: number | null
          id: string
          last_commit_at: string | null
          open_issues: number | null
          platform: string
          questions: number | null
          stars: number | null
          subject: string
          updated_at: string | null
        }
        Insert: {
          avg_answer_time?: number | null
          contributors?: number | null
          created_at?: string | null
          downloads?: number | null
          forks?: number | null
          id?: string
          last_commit_at?: string | null
          open_issues?: number | null
          platform: string
          questions?: number | null
          stars?: number | null
          subject: string
          updated_at?: string | null
        }
        Update: {
          avg_answer_time?: number | null
          contributors?: number | null
          created_at?: string | null
          downloads?: number | null
          forks?: number | null
          id?: string
          last_commit_at?: string | null
          open_issues?: number | null
          platform?: string
          questions?: number | null
          stars?: number | null
          subject?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      component_library: {
        Row: {
          component_type: string
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          preview_data: Json | null
          schema: Json
          updated_at: string | null
        }
        Insert: {
          component_type: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          preview_data?: Json | null
          schema: Json
          updated_at?: string | null
        }
        Update: {
          component_type?: string
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          preview_data?: Json | null
          schema?: Json
          updated_at?: string | null
        }
        Relationships: []
      }
      control_frame_templates: {
        Row: {
          content: string
          created_at: string | null
          description: string | null
          detail_level: string | null
          enable_rube_fallback: boolean | null
          id: string
          is_active: boolean
          max_rube_insights: number | null
          name: string
          rube_required: boolean | null
          updated_at: string | null
          version: string
        }
        Insert: {
          content: string
          created_at?: string | null
          description?: string | null
          detail_level?: string | null
          enable_rube_fallback?: boolean | null
          id?: string
          is_active?: boolean
          max_rube_insights?: number | null
          name: string
          rube_required?: boolean | null
          updated_at?: string | null
          version: string
        }
        Update: {
          content?: string
          created_at?: string | null
          description?: string | null
          detail_level?: string | null
          enable_rube_fallback?: boolean | null
          id?: string
          is_active?: boolean
          max_rube_insights?: number | null
          name?: string
          rube_required?: boolean | null
          updated_at?: string | null
          version?: string
        }
        Relationships: []
      }
      custom_wizards: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          featured_order: number | null
          form_schema: Json
          icon_name: string | null
          id: string
          is_active: boolean
          is_featured: boolean | null
          is_published: boolean
          last_used_at: string | null
          name: string
          practice_area: string | null
          slug: string
          system_prompt: string | null
          tags: string[] | null
          technology: string | null
          updated_at: string | null
          usage_count: number | null
          wizard_type: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          featured_order?: number | null
          form_schema?: Json
          icon_name?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean | null
          is_published?: boolean
          last_used_at?: string | null
          name: string
          practice_area?: string | null
          slug: string
          system_prompt?: string | null
          tags?: string[] | null
          technology?: string | null
          updated_at?: string | null
          usage_count?: number | null
          wizard_type: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          featured_order?: number | null
          form_schema?: Json
          icon_name?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean | null
          is_published?: boolean
          last_used_at?: string | null
          name?: string
          practice_area?: string | null
          slug?: string
          system_prompt?: string | null
          tags?: string[] | null
          technology?: string | null
          updated_at?: string | null
          usage_count?: number | null
          wizard_type?: string
        }
        Relationships: []
      }
      dashboard: {
        Row: {
          c1_response: Json
          created_at: string | null
          expires_at: string | null
          featured_type: string | null
          hash: string
          is_confidential: boolean | null
          is_stale: boolean | null
          owner_id: string | null
          processing_error: string | null
          processing_status: string | null
          prompt_sha256: string | null
          prompt_version: string | null
          slug: string
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          c1_response: Json
          created_at?: string | null
          expires_at?: string | null
          featured_type?: string | null
          hash: string
          is_confidential?: boolean | null
          is_stale?: boolean | null
          owner_id?: string | null
          processing_error?: string | null
          processing_status?: string | null
          prompt_sha256?: string | null
          prompt_version?: string | null
          slug: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          c1_response?: Json
          created_at?: string | null
          expires_at?: string | null
          featured_type?: string | null
          hash?: string
          is_confidential?: boolean | null
          is_stale?: boolean | null
          owner_id?: string | null
          processing_error?: string | null
          processing_status?: string | null
          prompt_sha256?: string | null
          prompt_version?: string | null
          slug?: string
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      deep_research_jobs: {
        Row: {
          citations: Json | null
          created_at: string | null
          error: string | null
          id: string
          input_prompt: string | null
          interaction_id: string | null
          result: Json | null
          slug: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          citations?: Json | null
          created_at?: string | null
          error?: string | null
          id?: string
          input_prompt?: string | null
          interaction_id?: string | null
          result?: Json | null
          slug: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          citations?: Json | null
          created_at?: string | null
          error?: string | null
          id?: string
          input_prompt?: string | null
          interaction_id?: string | null
          result?: Json | null
          slug?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      design_system: {
        Row: {
          created_at: string | null
          id: string
          name: string
          tokens: Json | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          tokens?: Json | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          tokens?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      edge_function_errors: {
        Row: {
          created_at: string | null
          error_message: string | null
          error_stack: string | null
          function_name: string
          id: string
          metadata: Json | null
          request_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          error_message?: string | null
          error_stack?: string | null
          function_name: string
          id?: string
          metadata?: Json | null
          request_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          error_message?: string | null
          error_stack?: string | null
          function_name?: string
          id?: string
          metadata?: Json | null
          request_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      email_notifications: {
        Row: {
          body_html: string | null
          created_at: string | null
          error_message: string | null
          id: string
          recipient_email: string
          sent_at: string | null
          status: string | null
          subject: string
          template_key: string
        }
        Insert: {
          body_html?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          recipient_email: string
          sent_at?: string | null
          status?: string | null
          subject: string
          template_key: string
        }
        Update: {
          body_html?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          recipient_email?: string
          sent_at?: string | null
          status?: string | null
          subject?: string
          template_key?: string
        }
        Relationships: []
      }
      email_settings: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          sender_email: string
          sender_name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          sender_email: string
          sender_name?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          sender_email?: string
          sender_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          body_html: string | null
          body_text: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          subject: string
          template_key: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          body_html?: string | null
          body_text: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          subject: string
          template_key: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          body_html?: string | null
          body_text?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          subject?: string
          template_key?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: []
      }
      featured_content: {
        Row: {
          clicks: number | null
          created_at: string
          description: string
          id: string
          image_url: string | null
          is_active: boolean
          last_clicked_at: string | null
          last_viewed_at: string | null
          link_url: string | null
          media_type: string | null
          title: string
          updated_at: string
          video_url: string | null
          views: number | null
        }
        Insert: {
          clicks?: number | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          last_clicked_at?: string | null
          last_viewed_at?: string | null
          link_url?: string | null
          media_type?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          views?: number | null
        }
        Update: {
          clicks?: number | null
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          last_clicked_at?: string | null
          last_viewed_at?: string | null
          link_url?: string | null
          media_type?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          views?: number | null
        }
        Relationships: []
      }
      guide_pages: {
        Row: {
          admin_only: boolean | null
          content: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean | null
          section_id: string | null
          slug: string
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          admin_only?: boolean | null
          content: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean | null
          section_id?: string | null
          slug: string
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          admin_only?: boolean | null
          content?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean | null
          section_id?: string | null
          slug?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "guide_pages_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "guide_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      guide_sections: {
        Row: {
          admin_only: boolean | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          is_active: boolean | null
          slug: string
          title: string
          updated_at: string
        }
        Insert: {
          admin_only?: boolean | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          admin_only?: boolean | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          is_active?: boolean | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      layout_templates: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          layout_data: Json
          name: string
          page_route: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          layout_data: Json
          name: string
          page_route: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          layout_data?: Json
          name?: string
          page_route?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      lead_enrichment_jobs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          enriched_row_count: number | null
          failed_row_count: number | null
          id: string
          last_polled_at: string | null
          mapping_config: Json | null
          name: string
          run_id: string | null
          status: string
          updated_at: string | null
          uploaded_file_name: string | null
          uploaded_row_count: number | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          enriched_row_count?: number | null
          failed_row_count?: number | null
          id?: string
          last_polled_at?: string | null
          mapping_config?: Json | null
          name: string
          run_id?: string | null
          status?: string
          updated_at?: string | null
          uploaded_file_name?: string | null
          uploaded_row_count?: number | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          enriched_row_count?: number | null
          failed_row_count?: number | null
          id?: string
          last_polled_at?: string | null
          mapping_config?: Json | null
          name?: string
          run_id?: string | null
          status?: string
          updated_at?: string | null
          uploaded_file_name?: string | null
          uploaded_row_count?: number | null
          user_id?: string
        }
        Relationships: []
      }
      lead_enrichment_rows: {
        Row: {
          company_name: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          description: string | null
          employee_count: string | null
          enrichment_error: string | null
          enrichment_status: string | null
          founded_year: string | null
          headquarters: string | null
          id: string
          industry: string | null
          job_id: string
          linkedin_url: string | null
          original_data: Json
          revenue_range: string | null
          row_number: number
          updated_at: string | null
          website: string | null
        }
        Insert: {
          company_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          description?: string | null
          employee_count?: string | null
          enrichment_error?: string | null
          enrichment_status?: string | null
          founded_year?: string | null
          headquarters?: string | null
          id?: string
          industry?: string | null
          job_id: string
          linkedin_url?: string | null
          original_data?: Json
          revenue_range?: string | null
          row_number: number
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          company_name?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          description?: string | null
          employee_count?: string | null
          enrichment_error?: string | null
          enrichment_status?: string | null
          founded_year?: string | null
          headquarters?: string | null
          id?: string
          industry?: string | null
          job_id?: string
          linkedin_url?: string | null
          original_data?: Json
          revenue_range?: string | null
          row_number?: number
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_enrichment_rows_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "lead_enrichment_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      model_strategies: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          performance_score: number | null
          report_type: string
          strategy: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          performance_score?: number | null
          report_type: string
          strategy: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          performance_score?: number | null
          report_type?: string
          strategy?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      monitor_updates: {
        Row: {
          content: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          monitor_id: string | null
          published_at: string | null
          relevance_score: number | null
          source_url: string | null
          summary: string
          title: string
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          monitor_id?: string | null
          published_at?: string | null
          relevance_score?: number | null
          source_url?: string | null
          summary: string
          title: string
        }
        Update: {
          content?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          monitor_id?: string | null
          published_at?: string | null
          relevance_score?: number | null
          source_url?: string | null
          summary?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitor_updates_monitor_id_fkey"
            columns: ["monitor_id"]
            isOneToOne: false
            referencedRelation: "topic_monitors"
            referencedColumns: ["id"]
          },
        ]
      }
      partner: {
        Row: {
          created_at: string | null
          domain: string | null
          id: string
          is_active: boolean | null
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
          created_at?: string | null
          domain?: string | null
          id?: string
          is_active?: boolean | null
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
          created_at?: string | null
          domain?: string | null
          id?: string
          is_active?: boolean | null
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
          created_at: string | null
          engagement_weight: number | null
          evidence_weight: number | null
          freshness_weight: number | null
          id: string
          tag_match_weight: number | null
          tier_boost_weight: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          engagement_weight?: number | null
          evidence_weight?: number | null
          freshness_weight?: number | null
          id?: string
          tag_match_weight?: number | null
          tier_boost_weight?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          engagement_weight?: number | null
          evidence_weight?: number | null
          freshness_weight?: number | null
          id?: string
          tag_match_weight?: number | null
          tier_boost_weight?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      partners: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          engagement_score: number | null
          hidden: boolean | null
          hidden_reason: string | null
          id: string
          is_active: boolean
          last_active_at: string | null
          logo_url: string | null
          manual_veto_required: boolean | null
          name: string
          sponsored: boolean | null
          tags: string[] | null
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          engagement_score?: number | null
          hidden?: boolean | null
          hidden_reason?: string | null
          id?: string
          is_active?: boolean
          last_active_at?: string | null
          logo_url?: string | null
          manual_veto_required?: boolean | null
          name: string
          sponsored?: boolean | null
          tags?: string[] | null
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          engagement_score?: number | null
          hidden?: boolean | null
          hidden_reason?: string | null
          id?: string
          is_active?: boolean
          last_active_at?: string | null
          logo_url?: string | null
          manual_veto_required?: boolean | null
          name?: string
          sponsored?: boolean | null
          tags?: string[] | null
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      performance_logs: {
        Row: {
          created_at: string
          function_name: string
          id: string
          metadata: Json
          request_id: string
          stages: Json
          total_duration_ms: number
          user_id: string | null
        }
        Insert: {
          created_at?: string
          function_name: string
          id?: string
          metadata?: Json
          request_id: string
          stages?: Json
          total_duration_ms: number
          user_id?: string | null
        }
        Update: {
          created_at?: string
          function_name?: string
          id?: string
          metadata?: Json
          request_id?: string
          stages?: Json
          total_duration_ms?: number
          user_id?: string | null
        }
        Relationships: []
      }
      product_access_roles: {
        Row: {
          created_at: string | null
          id: string
          premium_only: boolean | null
          product_id: string | null
          user_type: Database["public"]["Enums"]["user_type"]
        }
        Insert: {
          created_at?: string | null
          id?: string
          premium_only?: boolean | null
          product_id?: string | null
          user_type: Database["public"]["Enums"]["user_type"]
        }
        Update: {
          created_at?: string | null
          id?: string
          premium_only?: boolean | null
          product_id?: string | null
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Relationships: [
          {
            foreignKeyName: "product_access_roles_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          product_key: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          product_key: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          product_key?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      prompt: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_active: boolean
          is_template: boolean | null
          last_used_at: string | null
          practice_area: string | null
          prompt_key: string
          scope: string
          sha256: string
          tenant_id: string | null
          type: string | null
          usage_count: number | null
          version: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          is_template?: boolean | null
          last_used_at?: string | null
          practice_area?: string | null
          prompt_key?: string
          scope: string
          sha256: string
          tenant_id?: string | null
          type?: string | null
          usage_count?: number | null
          version: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_active?: boolean
          is_template?: boolean | null
          last_used_at?: string | null
          practice_area?: string | null
          prompt_key?: string
          scope?: string
          sha256?: string
          tenant_id?: string | null
          type?: string | null
          usage_count?: number | null
          version?: string
        }
        Relationships: []
      }
      prompt_ab_test_results: {
        Row: {
          completion_time_seconds: number | null
          created_at: string
          id: string
          prompt_id: string
          quality_score: number | null
          report_id: string
          test_id: string
          user_feedback: number | null
          variant: string
        }
        Insert: {
          completion_time_seconds?: number | null
          created_at?: string
          id?: string
          prompt_id: string
          quality_score?: number | null
          report_id: string
          test_id: string
          user_feedback?: number | null
          variant: string
        }
        Update: {
          completion_time_seconds?: number | null
          created_at?: string
          id?: string
          prompt_id?: string
          quality_score?: number | null
          report_id?: string
          test_id?: string
          user_feedback?: number | null
          variant?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_ab_test_results_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompt"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_ab_test_results_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "report"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_ab_test_results_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "prompt_ab_tests"
            referencedColumns: ["id"]
          },
        ]
      }
      prompt_ab_tests: {
        Row: {
          confidence_level: number | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          id: string
          name: string
          prompt_a_id: string
          prompt_b_id: string
          start_date: string | null
          status: string
          target_sample_size: number | null
          updated_at: string
        }
        Insert: {
          confidence_level?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          name: string
          prompt_a_id: string
          prompt_b_id: string
          start_date?: string | null
          status?: string
          target_sample_size?: number | null
          updated_at?: string
        }
        Update: {
          confidence_level?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          name?: string
          prompt_a_id?: string
          prompt_b_id?: string
          start_date?: string | null
          status?: string
          target_sample_size?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_ab_tests_prompt_a_id_fkey"
            columns: ["prompt_a_id"]
            isOneToOne: false
            referencedRelation: "prompt"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_ab_tests_prompt_b_id_fkey"
            columns: ["prompt_b_id"]
            isOneToOne: false
            referencedRelation: "prompt"
            referencedColumns: ["id"]
          },
        ]
      }
      prompt_experiments: {
        Row: {
          completed_at: string | null
          control_avg_score: number | null
          control_prompt: string
          control_reports: number | null
          created_at: string | null
          description: string | null
          experiment_name: string
          id: string
          report_type: string | null
          started_at: string | null
          status: string | null
          traffic_split: number | null
          updated_at: string | null
          variant_avg_score: number | null
          variant_prompt: string
          variant_reports: number | null
          winner: string | null
        }
        Insert: {
          completed_at?: string | null
          control_avg_score?: number | null
          control_prompt: string
          control_reports?: number | null
          created_at?: string | null
          description?: string | null
          experiment_name: string
          id?: string
          report_type?: string | null
          started_at?: string | null
          status?: string | null
          traffic_split?: number | null
          updated_at?: string | null
          variant_avg_score?: number | null
          variant_prompt: string
          variant_reports?: number | null
          winner?: string | null
        }
        Update: {
          completed_at?: string | null
          control_avg_score?: number | null
          control_prompt?: string
          control_reports?: number | null
          created_at?: string | null
          description?: string | null
          experiment_name?: string
          id?: string
          report_type?: string | null
          started_at?: string | null
          status?: string | null
          traffic_split?: number | null
          updated_at?: string | null
          variant_avg_score?: number | null
          variant_prompt?: string
          variant_reports?: number | null
          winner?: string | null
        }
        Relationships: []
      }
      prospect_lists: {
        Row: {
          category: string | null
          created_at: string
          id: string
          match_limit: number | null
          name: string
          query_text: string
          result_count: number | null
          run_id: string | null
          source_type: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          match_limit?: number | null
          name: string
          query_text: string
          result_count?: number | null
          run_id?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          match_limit?: number | null
          name?: string
          query_text?: string
          result_count?: number | null
          run_id?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prospect_results: {
        Row: {
          company_name: string | null
          created_at: string
          description: string | null
          enriched_data: Json | null
          funding_amount: number | null
          funding_round: string | null
          id: string
          list_id: string
          location: string | null
          name: string | null
          row_number: number | null
          sector: string | null
          website: string | null
        }
        Insert: {
          company_name?: string | null
          created_at?: string
          description?: string | null
          enriched_data?: Json | null
          funding_amount?: number | null
          funding_round?: string | null
          id?: string
          list_id: string
          location?: string | null
          name?: string | null
          row_number?: number | null
          sector?: string | null
          website?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string
          description?: string | null
          enriched_data?: Json | null
          funding_amount?: number | null
          funding_round?: string | null
          id?: string
          list_id?: string
          location?: string | null
          name?: string | null
          row_number?: number | null
          sector?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_results_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "prospect_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      reference_sources: {
        Row: {
          auto_include: boolean | null
          created_at: string | null
          description: string | null
          domain: string
          id: string
          is_active: boolean | null
          name: string
          priority: number | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          auto_include?: boolean | null
          created_at?: string | null
          description?: string | null
          domain: string
          id?: string
          is_active?: boolean | null
          name: string
          priority?: number | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          auto_include?: boolean | null
          created_at?: string | null
          description?: string | null
          domain?: string
          id?: string
          is_active?: boolean | null
          name?: string
          priority?: number | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
      report: {
        Row: {
          chart_generation_failed: boolean | null
          contamination_detected: string[] | null
          content: Json | null
          control_frame_version: string | null
          created_at: string | null
          credits_used: number | null
          detail_level: string | null
          display_type: string | null
          error_message: string | null
          expires_at: string | null
          featured_type: string | null
          file_sha256: string | null
          file_status: string | null
          generation_count: number | null
          generation_strategy: string | null
          has_charts: boolean | null
          id: string
          is_confidential: boolean | null
          is_public: boolean | null
          is_sticky: boolean | null
          last_retry_at: string | null
          layout_id: string | null
          layout_version: string | null
          needs_regeneration: boolean | null
          original_slug: string | null
          prompt_id: string | null
          report_type: string | null
          retry_count: number | null
          rube_insights_count: number | null
          shared_at: string | null
          slug: string
          status: Database["public"]["Enums"]["report_status"] | null
          sticky_order: number | null
          stored_path: string | null
          tenant_id: string | null
          title: string | null
          tool_execution_count: number | null
          tool_results_summary: Json | null
          updated_at: string | null
          user_id: string | null
          wizard_id: string | null
        }
        Insert: {
          chart_generation_failed?: boolean | null
          contamination_detected?: string[] | null
          content?: Json | null
          control_frame_version?: string | null
          created_at?: string | null
          credits_used?: number | null
          detail_level?: string | null
          display_type?: string | null
          error_message?: string | null
          expires_at?: string | null
          featured_type?: string | null
          file_sha256?: string | null
          file_status?: string | null
          generation_count?: number | null
          generation_strategy?: string | null
          has_charts?: boolean | null
          id?: string
          is_confidential?: boolean | null
          is_public?: boolean | null
          is_sticky?: boolean | null
          last_retry_at?: string | null
          layout_id?: string | null
          layout_version?: string | null
          needs_regeneration?: boolean | null
          original_slug?: string | null
          prompt_id?: string | null
          report_type?: string | null
          retry_count?: number | null
          rube_insights_count?: number | null
          shared_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["report_status"] | null
          sticky_order?: number | null
          stored_path?: string | null
          tenant_id?: string | null
          title?: string | null
          tool_execution_count?: number | null
          tool_results_summary?: Json | null
          updated_at?: string | null
          user_id?: string | null
          wizard_id?: string | null
        }
        Update: {
          chart_generation_failed?: boolean | null
          contamination_detected?: string[] | null
          content?: Json | null
          control_frame_version?: string | null
          created_at?: string | null
          credits_used?: number | null
          detail_level?: string | null
          display_type?: string | null
          error_message?: string | null
          expires_at?: string | null
          featured_type?: string | null
          file_sha256?: string | null
          file_status?: string | null
          generation_count?: number | null
          generation_strategy?: string | null
          has_charts?: boolean | null
          id?: string
          is_confidential?: boolean | null
          is_public?: boolean | null
          is_sticky?: boolean | null
          last_retry_at?: string | null
          layout_id?: string | null
          layout_version?: string | null
          needs_regeneration?: boolean | null
          original_slug?: string | null
          prompt_id?: string | null
          report_type?: string | null
          retry_count?: number | null
          rube_insights_count?: number | null
          shared_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["report_status"] | null
          sticky_order?: number | null
          stored_path?: string | null
          tenant_id?: string | null
          title?: string | null
          tool_execution_count?: number | null
          tool_results_summary?: Json | null
          updated_at?: string | null
          user_id?: string | null
          wizard_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "report_layouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompt"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "custom_wizards"
            referencedColumns: ["id"]
          },
        ]
      }
      report_audit_log: {
        Row: {
          action: string
          changes: Json | null
          created_at: string
          id: string
          ip_address: string | null
          metadata: Json | null
          report_id: string
          report_slug: string
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          changes?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          report_id: string
          report_slug: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          changes?: Json | null
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json | null
          report_id?: string
          report_slug?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_audit_log_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "report"
            referencedColumns: ["id"]
          },
        ]
      }
      report_components: {
        Row: {
          component_config: Json
          component_type: string
          created_at: string | null
          data_source: Json | null
          grid_position: Json
          id: string
          is_active: boolean | null
          layout_id: string | null
          styling: Json | null
          updated_at: string | null
        }
        Insert: {
          component_config?: Json
          component_type: string
          created_at?: string | null
          data_source?: Json | null
          grid_position?: Json
          id?: string
          is_active?: boolean | null
          layout_id?: string | null
          styling?: Json | null
          updated_at?: string | null
        }
        Update: {
          component_config?: Json
          component_type?: string
          created_at?: string | null
          data_source?: Json | null
          grid_position?: Json
          id?: string
          is_active?: boolean | null
          layout_id?: string | null
          styling?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_components_layout_id_fkey"
            columns: ["layout_id"]
            isOneToOne: false
            referencedRelation: "report_layouts"
            referencedColumns: ["id"]
          },
        ]
      }
      report_context_bundle: {
        Row: {
          captured_at: string | null
          created_at: string
          created_by: string | null
          enriched_data: Json | null
          excerpt: string | null
          id: string
          metadata: Json | null
          source_url: string | null
          tags: string[] | null
          tenant_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          captured_at?: string | null
          created_at?: string
          created_by?: string | null
          enriched_data?: Json | null
          excerpt?: string | null
          id?: string
          metadata?: Json | null
          source_url?: string | null
          tags?: string[] | null
          tenant_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          captured_at?: string | null
          created_at?: string
          created_by?: string | null
          enriched_data?: Json | null
          excerpt?: string | null
          id?: string
          metadata?: Json | null
          source_url?: string | null
          tags?: string[] | null
          tenant_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      report_costs: {
        Row: {
          base_credits: number
          created_at: string | null
          detail_level: string
          enabled: boolean
          id: string
          report_type: string
          rube_per_insight_credits: number | null
          updated_at: string | null
        }
        Insert: {
          base_credits?: number
          created_at?: string | null
          detail_level: string
          enabled?: boolean
          id?: string
          report_type: string
          rube_per_insight_credits?: number | null
          updated_at?: string | null
        }
        Update: {
          base_credits?: number
          created_at?: string | null
          detail_level?: string
          enabled?: boolean
          id?: string
          report_type?: string
          rube_per_insight_credits?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      report_generation_queue: {
        Row: {
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          priority: number | null
          processing_time_seconds: number | null
          request_body: Json
          retry_count: number | null
          slug: string
          started_at: string | null
          status: string | null
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          priority?: number | null
          processing_time_seconds?: number | null
          request_body: Json
          retry_count?: number | null
          slug: string
          started_at?: string | null
          status?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          priority?: number | null
          processing_time_seconds?: number | null
          request_body?: Json
          retry_count?: number | null
          slug?: string
          started_at?: string | null
          status?: string | null
          user_id?: string
        }
        Relationships: []
      }
      report_layouts: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_template: boolean | null
          name: string
          page_structure: Json
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_template?: boolean | null
          name: string
          page_structure?: Json
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_template?: boolean | null
          name?: string
          page_structure?: Json
          updated_at?: string | null
        }
        Relationships: []
      }
      report_progress: {
        Row: {
          charts_generated: number | null
          charts_target: number | null
          created_at: string | null
          current_section: string | null
          estimated_time_remaining: number | null
          progress: number
          sections_complete: number | null
          sections_total: number | null
          slug: string
          stage: string
          started_at: string | null
          tool_calls_completed: number | null
          tool_calls_total: number | null
          updated_at: string | null
        }
        Insert: {
          charts_generated?: number | null
          charts_target?: number | null
          created_at?: string | null
          current_section?: string | null
          estimated_time_remaining?: number | null
          progress: number
          sections_complete?: number | null
          sections_total?: number | null
          slug: string
          stage: string
          started_at?: string | null
          tool_calls_completed?: number | null
          tool_calls_total?: number | null
          updated_at?: string | null
        }
        Update: {
          charts_generated?: number | null
          charts_target?: number | null
          created_at?: string | null
          current_section?: string | null
          estimated_time_remaining?: number | null
          progress?: number
          sections_complete?: number | null
          sections_total?: number | null
          slug?: string
          stage?: string
          started_at?: string | null
          tool_calls_completed?: number | null
          tool_calls_total?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      report_quality_scores: {
        Row: {
          chart_count: number | null
          completeness_score: number | null
          context_bundle_count: number | null
          created_at: string | null
          depth_score: number | null
          experiment_id: string | null
          experiment_variant: string | null
          external_sources_count: number | null
          freshness_score: number | null
          generation_time_seconds: number | null
          id: string
          model_used: string | null
          overall_score: number | null
          prompt_version: string | null
          report_slug: string
          section_count: number | null
          tool_calls_count: number | null
          updated_at: string | null
          visualization_score: number | null
          word_count: number | null
        }
        Insert: {
          chart_count?: number | null
          completeness_score?: number | null
          context_bundle_count?: number | null
          created_at?: string | null
          depth_score?: number | null
          experiment_id?: string | null
          experiment_variant?: string | null
          external_sources_count?: number | null
          freshness_score?: number | null
          generation_time_seconds?: number | null
          id?: string
          model_used?: string | null
          overall_score?: number | null
          prompt_version?: string | null
          report_slug: string
          section_count?: number | null
          tool_calls_count?: number | null
          updated_at?: string | null
          visualization_score?: number | null
          word_count?: number | null
        }
        Update: {
          chart_count?: number | null
          completeness_score?: number | null
          context_bundle_count?: number | null
          created_at?: string | null
          depth_score?: number | null
          experiment_id?: string | null
          experiment_variant?: string | null
          external_sources_count?: number | null
          freshness_score?: number | null
          generation_time_seconds?: number | null
          id?: string
          model_used?: string | null
          overall_score?: number | null
          prompt_version?: string | null
          report_slug?: string
          section_count?: number | null
          tool_calls_count?: number | null
          updated_at?: string | null
          visualization_score?: number | null
          word_count?: number | null
        }
        Relationships: []
      }
      report_themes: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          theme_config: Json
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          theme_config?: Json
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          theme_config?: Json
          updated_at?: string | null
        }
        Relationships: []
      }
      report_type_assets: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          report_type: string
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          report_type: string
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          report_type?: string
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      report_type_configs: {
        Row: {
          ai_strategy: string
          chart_model: string | null
          content_model: string | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          report_type: string
          settings: Json | null
          updated_at: string | null
          use_cases: string[] | null
        }
        Insert: {
          ai_strategy: string
          chart_model?: string | null
          content_model?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          report_type: string
          settings?: Json | null
          updated_at?: string | null
          use_cases?: string[] | null
        }
        Update: {
          ai_strategy?: string
          chart_model?: string | null
          content_model?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          report_type?: string
          settings?: Json | null
          updated_at?: string | null
          use_cases?: string[] | null
        }
        Relationships: []
      }
      report_type_wizards: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          practice_area: string | null
          priority: number | null
          report_type: string
          technology: string | null
          updated_at: string | null
          wizard_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          practice_area?: string | null
          priority?: number | null
          report_type: string
          technology?: string | null
          updated_at?: string | null
          wizard_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          practice_area?: string | null
          priority?: number | null
          report_type?: string
          technology?: string | null
          updated_at?: string | null
          wizard_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "report_type_wizards_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "custom_wizards"
            referencedColumns: ["id"]
          },
        ]
      }
      report_types: {
        Row: {
          chart_config: Json | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          chart_config?: Json | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          chart_config?: Json | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      report_versions: {
        Row: {
          change_description: string | null
          content: Json | null
          created_at: string
          created_by: string | null
          detail_level: string | null
          id: string
          metadata: Json | null
          report_id: string
          report_slug: string
          report_type: string | null
          title: string | null
          version_number: number
        }
        Insert: {
          change_description?: string | null
          content?: Json | null
          created_at?: string
          created_by?: string | null
          detail_level?: string | null
          id?: string
          metadata?: Json | null
          report_id: string
          report_slug: string
          report_type?: string | null
          title?: string | null
          version_number: number
        }
        Update: {
          change_description?: string | null
          content?: Json | null
          created_at?: string
          created_by?: string | null
          detail_level?: string | null
          id?: string
          metadata?: Json | null
          report_id?: string
          report_slug?: string
          report_type?: string | null
          title?: string | null
          version_number?: number
        }
        Relationships: []
      }
      research_reports: {
        Row: {
          category: string | null
          completed_at: string | null
          created_at: string | null
          error_message: string | null
          id: string
          imported_markdown: string | null
          is_public: boolean | null
          output_data: Json | null
          processor: string | null
          progress_stage: string | null
          question: string
          report_category: string | null
          run_id: string | null
          source: string | null
          status: string
          target_audience: string | null
          thumbnail_url: string | null
          time_focus: string | null
          title: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          imported_markdown?: string | null
          is_public?: boolean | null
          output_data?: Json | null
          processor?: string | null
          progress_stage?: string | null
          question: string
          report_category?: string | null
          run_id?: string | null
          source?: string | null
          status?: string
          target_audience?: string | null
          thumbnail_url?: string | null
          time_focus?: string | null
          title: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          completed_at?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          imported_markdown?: string | null
          is_public?: boolean | null
          output_data?: Json | null
          processor?: string | null
          progress_stage?: string | null
          question?: string
          report_category?: string | null
          run_id?: string | null
          source?: string | null
          status?: string
          target_audience?: string | null
          thumbnail_url?: string | null
          time_focus?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      search_queries: {
        Row: {
          category: string | null
          created_at: string | null
          filters: Json | null
          id: string
          query: string
          results_count: number | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          filters?: Json | null
          id?: string
          query: string
          results_count?: number | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          filters?: Json | null
          id?: string
          query?: string
          results_count?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      search_results: {
        Row: {
          content: string | null
          created_at: string | null
          excerpt: string | null
          id: string
          published_at: string | null
          query_id: string | null
          relevance_score: number | null
          title: string
          url: string
        }
        Insert: {
          content?: string | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          published_at?: string | null
          query_id?: string | null
          relevance_score?: number | null
          title: string
          url: string
        }
        Update: {
          content?: string | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          published_at?: string | null
          query_id?: string | null
          relevance_score?: number | null
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "search_results_query_id_fkey"
            columns: ["query_id"]
            isOneToOne: false
            referencedRelation: "search_queries"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_settings: {
        Row: {
          canonical_url: string | null
          created_at: string | null
          description: string | null
          id: string
          keywords: string[] | null
          og_description: string | null
          og_image: string | null
          og_title: string | null
          page_path: string
          robots: string | null
          title: string | null
          twitter_card: string | null
          twitter_site: string | null
          updated_at: string | null
        }
        Insert: {
          canonical_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          keywords?: string[] | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          page_path: string
          robots?: string | null
          title?: string | null
          twitter_card?: string | null
          twitter_site?: string | null
          updated_at?: string | null
        }
        Update: {
          canonical_url?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          keywords?: string[] | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          page_path?: string
          robots?: string | null
          title?: string | null
          twitter_card?: string | null
          twitter_site?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      social_sentiment: {
        Row: {
          author: string | null
          comment_count: number | null
          created_at: string | null
          excerpt: string | null
          id: string
          post_url: string | null
          posted_at: string | null
          sentiment: string
          source: string
          subject: string
          upvotes: number | null
        }
        Insert: {
          author?: string | null
          comment_count?: number | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          post_url?: string | null
          posted_at?: string | null
          sentiment: string
          source: string
          subject: string
          upvotes?: number | null
        }
        Update: {
          author?: string | null
          comment_count?: number | null
          created_at?: string | null
          excerpt?: string | null
          id?: string
          post_url?: string | null
          posted_at?: string | null
          sentiment?: string
          source?: string
          subject?: string
          upvotes?: number | null
        }
        Relationships: []
      }
      technology_adoption_analysis: {
        Row: {
          analysis: Json
          analyzed_at: string | null
          confidence_score: number | null
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string
          industry: string | null
          report_id: string | null
          technology: string
          updated_at: string | null
        }
        Insert: {
          analysis: Json
          analyzed_at?: string | null
          confidence_score?: number | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          industry?: string | null
          report_id?: string | null
          technology: string
          updated_at?: string | null
        }
        Update: {
          analysis?: Json
          analyzed_at?: string | null
          confidence_score?: number | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string
          industry?: string | null
          report_id?: string | null
          technology?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technology_adoption_analysis_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "report"
            referencedColumns: ["id"]
          },
        ]
      }
      tier_limits: {
        Row: {
          created_at: string | null
          daily_credits: number
          features: Json | null
          id: string
          is_active: boolean | null
          max_reports_per_day: number | null
          monthly_credits: number
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          daily_credits?: number
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_reports_per_day?: number | null
          monthly_credits?: number
          tier: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          daily_credits?: number
          features?: Json | null
          id?: string
          is_active?: boolean | null
          max_reports_per_day?: number | null
          monthly_credits?: number
          tier?: Database["public"]["Enums"]["subscription_tier"]
          updated_at?: string | null
        }
        Relationships: []
      }
      topic_monitors: {
        Row: {
          category: string
          check_frequency_hours: number | null
          created_at: string | null
          description: string | null
          domains: string[] | null
          id: string
          is_global: boolean | null
          keywords: string[] | null
          last_checked_at: string | null
          name: string
          run_id: string | null
          status: string
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          category: string
          check_frequency_hours?: number | null
          created_at?: string | null
          description?: string | null
          domains?: string[] | null
          id?: string
          is_global?: boolean | null
          keywords?: string[] | null
          last_checked_at?: string | null
          name: string
          run_id?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string
          check_frequency_hours?: number | null
          created_at?: string | null
          description?: string | null
          domains?: string[] | null
          id?: string
          is_global?: boolean | null
          keywords?: string[] | null
          last_checked_at?: string | null
          name?: string
          run_id?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      usage_alerts: {
        Row: {
          alert_type: string
          created_at: string | null
          email_template: string | null
          id: string
          is_active: boolean | null
          notify_admin: boolean | null
          notify_user: boolean | null
          threshold_percent: number
          updated_at: string | null
        }
        Insert: {
          alert_type: string
          created_at?: string | null
          email_template?: string | null
          id?: string
          is_active?: boolean | null
          notify_admin?: boolean | null
          notify_user?: boolean | null
          threshold_percent?: number
          updated_at?: string | null
        }
        Update: {
          alert_type?: string
          created_at?: string | null
          email_template?: string | null
          id?: string
          is_active?: boolean | null
          notify_admin?: boolean | null
          notify_user?: boolean | null
          threshold_percent?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      usage_logs: {
        Row: {
          action: string
          created_at: string | null
          credits_used: number
          id: string
          metadata: Json | null
          report_id: string | null
          report_slug: string | null
          report_type: string | null
          user_id: string
        }
        Insert: {
          action?: string
          created_at?: string | null
          credits_used?: number
          id?: string
          metadata?: Json | null
          report_id?: string | null
          report_slug?: string | null
          report_type?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          credits_used?: number
          id?: string
          metadata?: Json | null
          report_id?: string | null
          report_slug?: string | null
          report_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usage_logs_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "report"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          advanced_builder_enabled: boolean
          company_name: string | null
          created_at: string | null
          email: string | null
          email_preferences: Json | null
          id: string
          interest_tags: string[] | null
          is_premium: boolean | null
          job_title: string | null
          premium_expires_at: string | null
          search_credits: number | null
          search_credits_refresh_at: string | null
          status: Database["public"]["Enums"]["profile_status"] | null
          subscription_tier:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          updated_at: string | null
          user_id: string
          user_type: Database["public"]["Enums"]["user_type"] | null
        }
        Insert: {
          advanced_builder_enabled?: boolean
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          email_preferences?: Json | null
          id?: string
          interest_tags?: string[] | null
          is_premium?: boolean | null
          job_title?: string | null
          premium_expires_at?: string | null
          search_credits?: number | null
          search_credits_refresh_at?: string | null
          status?: Database["public"]["Enums"]["profile_status"] | null
          subscription_tier?:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          updated_at?: string | null
          user_id: string
          user_type?: Database["public"]["Enums"]["user_type"] | null
        }
        Update: {
          advanced_builder_enabled?: boolean
          company_name?: string | null
          created_at?: string | null
          email?: string | null
          email_preferences?: Json | null
          id?: string
          interest_tags?: string[] | null
          is_premium?: boolean | null
          job_title?: string | null
          premium_expires_at?: string | null
          search_credits?: number | null
          search_credits_refresh_at?: string | null
          status?: Database["public"]["Enums"]["profile_status"] | null
          subscription_tier?:
            | Database["public"]["Enums"]["subscription_tier"]
            | null
          updated_at?: string | null
          user_id?: string
          user_type?: Database["public"]["Enums"]["user_type"] | null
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
      user_wizard_interactions: {
        Row: {
          created_at: string
          id: string
          is_favorite: boolean
          last_used_at: string | null
          updated_at: string
          user_id: string
          wizard_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_favorite?: boolean
          last_used_at?: string | null
          updated_at?: string
          user_id: string
          wizard_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_favorite?: boolean
          last_used_at?: string | null
          updated_at?: string
          user_id?: string
          wizard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_wizard_interactions_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "custom_wizards"
            referencedColumns: ["id"]
          },
        ]
      }
      wizard_components: {
        Row: {
          component_id: string | null
          created_at: string | null
          display_order: number | null
          field_mapping: Json | null
          id: string
          render_condition: Json | null
          wizard_id: string | null
        }
        Insert: {
          component_id?: string | null
          created_at?: string | null
          display_order?: number | null
          field_mapping?: Json | null
          id?: string
          render_condition?: Json | null
          wizard_id?: string | null
        }
        Update: {
          component_id?: string | null
          created_at?: string | null
          display_order?: number | null
          field_mapping?: Json | null
          id?: string
          render_condition?: Json | null
          wizard_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wizard_components_component_id_fkey"
            columns: ["component_id"]
            isOneToOne: false
            referencedRelation: "component_library"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wizard_components_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "custom_wizards"
            referencedColumns: ["id"]
          },
        ]
      }
      wizard_marketplace: {
        Row: {
          author_id: string | null
          category: string | null
          created_at: string | null
          downloads: number | null
          id: string
          is_featured: boolean | null
          is_verified: boolean | null
          rating: number | null
          tags: string[] | null
          updated_at: string | null
          wizard_id: string | null
        }
        Insert: {
          author_id?: string | null
          category?: string | null
          created_at?: string | null
          downloads?: number | null
          id?: string
          is_featured?: boolean | null
          is_verified?: boolean | null
          rating?: number | null
          tags?: string[] | null
          updated_at?: string | null
          wizard_id?: string | null
        }
        Update: {
          author_id?: string | null
          category?: string | null
          created_at?: string | null
          downloads?: number | null
          id?: string
          is_featured?: boolean | null
          is_verified?: boolean | null
          rating?: number | null
          tags?: string[] | null
          updated_at?: string | null
          wizard_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wizard_marketplace_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "custom_wizards"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bulk_fix_report_type_mismatches: {
        Args: never
        Returns: {
          fixed_count: number
          report_slugs: string[]
        }[]
      }
      calculate_ab_test_stats: {
        Args: { test_id_param: string }
        Returns: {
          avg_completion_time: number
          avg_quality_score: number
          avg_user_feedback: number
          sample_size: number
          variant: string
        }[]
      }
      calculate_queue_priority: { Args: { p_user_id: string }; Returns: number }
      deduct_user_token: { Args: { _user_id: string }; Returns: boolean }
      detect_report_type_mismatches: {
        Args: never
        Returns: {
          current_report_type: string
          report_id: string
          report_slug: string
          wizard_id: string
          wizard_type: string
        }[]
      }
      fix_report_type_mismatch: {
        Args: { p_report_id: string }
        Returns: boolean
      }
      get_auth_user_email: { Args: never; Returns: string }
      get_queue_statistics: {
        Args: never
        Returns: {
          avg_processing_time_seconds: number
          avg_wait_time_seconds: number
          total_completed_today: number
          total_failed_today: number
          total_processing: number
          total_queued: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_featured_content_clicks: {
        Args: { content_id: string }
        Returns: undefined
      }
      increment_featured_content_views: {
        Args: { content_id: string }
        Returns: undefined
      }
      increment_prompt_usage: {
        Args: { p_prompt_id?: string; p_wizard_id?: string }
        Returns: undefined
      }
      is_admin: { Args: never; Returns: boolean }
      log_report_action: {
        Args: {
          _action: string
          _changes?: Json
          _metadata?: Json
          _report_id: string
          _report_slug: string
          _user_id: string
        }
        Returns: string
      }
    }
    Enums: {
      advertisement_status:
        | "draft"
        | "scheduled"
        | "active"
        | "paused"
        | "completed"
        | "ended"
      app_role:
        | "admin"
        | "channel_partner"
        | "vendor"
        | "distributor"
        | "end_user"
        | "superadmin"
      profile_status: "pending" | "active" | "disabled"
      report_status: "draft" | "published" | "archived" | "failed"
      subscription_tier: "free" | "pro" | "enterprise"
      user_type:
        | "superadmin"
        | "admin"
        | "channel_partner"
        | "vendor"
        | "distributor"
        | "end_user"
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
      advertisement_status: [
        "draft",
        "scheduled",
        "active",
        "paused",
        "completed",
        "ended",
      ],
      app_role: [
        "admin",
        "channel_partner",
        "vendor",
        "distributor",
        "end_user",
        "superadmin",
      ],
      profile_status: ["pending", "active", "disabled"],
      report_status: ["draft", "published", "archived", "failed"],
      subscription_tier: ["free", "pro", "enterprise"],
      user_type: [
        "superadmin",
        "admin",
        "channel_partner",
        "vendor",
        "distributor",
        "end_user",
      ],
    },
  },
} as const
