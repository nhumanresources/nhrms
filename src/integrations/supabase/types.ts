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
      academy_applications: {
        Row: {
          city: string
          cohort: string
          consent: boolean
          created_at: string
          current_job_role: string | null
          degree: string | null
          email: string
          email_error: string | null
          email_sent: boolean | null
          employer: string | null
          excel_skill: string | null
          experience: string | null
          first_name: string
          hr_functions: string[] | null
          hrms_tools: string[] | null
          id: string
          industry: string | null
          ip_address: string | null
          last_name: string
          linkedin: string | null
          location_confirm: string | null
          notice: string | null
          pass_year: string | null
          phone: string
          ref_name: string | null
          referral: string | null
          resume_url: string | null
          stat_knowledge: string | null
          status: string
          strength: string | null
          user_agent: string | null
          why_programme: string | null
        }
        ComputedFields: never
        Insert: {
          city: string
          cohort?: string
          consent?: boolean
          created_at?: string
          current_job_role?: string | null
          degree?: string | null
          email: string
          email_error?: string | null
          email_sent?: boolean | null
          employer?: string | null
          excel_skill?: string | null
          experience?: string | null
          first_name: string
          hr_functions?: string[] | null
          hrms_tools?: string[] | null
          id?: string
          industry?: string | null
          ip_address?: string | null
          last_name: string
          linkedin?: string | null
          location_confirm?: string | null
          notice?: string | null
          pass_year?: string | null
          phone: string
          ref_name?: string | null
          referral?: string | null
          resume_url?: string | null
          stat_knowledge?: string | null
          status?: string
          strength?: string | null
          user_agent?: string | null
          why_programme?: string | null
        }
        Update: {
          city?: string
          cohort?: string
          consent?: boolean
          created_at?: string
          current_job_role?: string | null
          degree?: string | null
          email?: string
          email_error?: string | null
          email_sent?: boolean | null
          employer?: string | null
          excel_skill?: string | null
          experience?: string | null
          first_name?: string
          hr_functions?: string[] | null
          hrms_tools?: string[] | null
          id?: string
          industry?: string | null
          ip_address?: string | null
          last_name?: string
          linkedin?: string | null
          location_confirm?: string | null
          notice?: string | null
          pass_year?: string | null
          phone?: string
          ref_name?: string | null
          referral?: string | null
          resume_url?: string | null
          stat_knowledge?: string | null
          status?: string
          strength?: string | null
          user_agent?: string | null
          why_programme?: string | null
        }
        Relationships: []
      }
      connect_leads: {
        Row: {
          bigin_contact_id: string | null
          bigin_deal_id: string | null
          bigin_sync_error: string | null
          company: string
          company_size: string | null
          consent: boolean
          created_at: string
          designation: string | null
          email: string
          full_name: string
          id: string
          ip_address: string | null
          message: string | null
          mobile: string
          referrer: string | null
          service: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          bigin_contact_id?: string | null
          bigin_deal_id?: string | null
          bigin_sync_error?: string | null
          company: string
          company_size?: string | null
          consent?: boolean
          created_at?: string
          designation?: string | null
          email: string
          full_name: string
          id?: string
          ip_address?: string | null
          message?: string | null
          mobile: string
          referrer?: string | null
          service: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          bigin_contact_id?: string | null
          bigin_deal_id?: string | null
          bigin_sync_error?: string | null
          company?: string
          company_size?: string | null
          consent?: boolean
          created_at?: string
          designation?: string | null
          email?: string
          full_name?: string
          id?: string
          ip_address?: string | null
          message?: string | null
          mobile?: string
          referrer?: string | null
          service?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: []
      }
      job_applications: {
        Row: {
          answers: Json | null
          applicant_user_id: string | null
          cover_letter: string | null
          created_at: string
          email: string
          id: string
          job_id: string
          linkedin_url: string | null
          name: string
          phone: string
          profile_snapshot: Json | null
          resume_profile_id: string | null
          resume_url: string | null
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          answers?: Json | null
          applicant_user_id?: string | null
          cover_letter?: string | null
          created_at?: string
          email: string
          id?: string
          job_id: string
          linkedin_url?: string | null
          name: string
          phone: string
          profile_snapshot?: Json | null
          resume_profile_id?: string | null
          resume_url?: string | null
          source?: string
          status?: string
        }
        Update: {
          answers?: Json | null
          applicant_user_id?: string | null
          cover_letter?: string | null
          created_at?: string
          email?: string
          id?: string
          job_id?: string
          linkedin_url?: string | null
          name?: string
          phone?: string
          profile_snapshot?: Json | null
          resume_profile_id?: string | null
          resume_url?: string | null
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          created_at: string
          department: string
          description: string
          id: string
          is_active: boolean
          job_type: string
          location: string
          qualifications: string[]
          responsibilities: string[]
          salary_range: string | null
          screening_questions: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department: string
          description: string
          id?: string
          is_active?: boolean
          job_type?: string
          location: string
          qualifications?: string[]
          responsibilities?: string[]
          salary_range?: string | null
          screening_questions?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string
          description?: string
          id?: string
          is_active?: boolean
          job_type?: string
          location?: string
          qualifications?: string[]
          responsibilities?: string[]
          salary_range?: string | null
          screening_questions?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      labour_code_leads: {
        Row: {
          company_name: string
          created_at: string
          email: string
          id: string
          lead_type: string
          name: string
          phone: string
          synced_to_zoho: boolean | null
          white_paper_downloaded: boolean | null
          zoho_sync_error: string | null
        }
        ComputedFields: never
        Insert: {
          company_name: string
          created_at?: string
          email: string
          id?: string
          lead_type?: string
          name: string
          phone: string
          synced_to_zoho?: boolean | null
          white_paper_downloaded?: boolean | null
          zoho_sync_error?: string | null
        }
        Update: {
          company_name?: string
          created_at?: string
          email?: string
          id?: string
          lead_type?: string
          name?: string
          phone?: string
          synced_to_zoho?: boolean | null
          white_paper_downloaded?: boolean | null
          zoho_sync_error?: string | null
        }
        Relationships: []
      }
      leads_epf_advisory: {
        Row: {
          bigin_contact_error: string | null
          bigin_contact_status: string
          bigin_deal_error: string | null
          bigin_deal_status: string
          campaigns_error: string | null
          campaigns_last_attempt_at: string | null
          campaigns_status: string
          consent_at: string | null
          consent_given: boolean
          created_at: string
          crm_account_id: string | null
          crm_deal_id: string | null
          crm_last_attempt_at: string | null
          crm_record_id: string | null
          crm_sync_error: string | null
          crm_sync_status: string
          db_status: string
          delivery_error: string | null
          delivery_last_attempt_at: string | null
          delivery_status: string
          email: string
          email_normalized: string
          full_name: string
          id: string
          organisation_name: string
          phone: string
          phone_normalized: string
          submitted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bigin_contact_error?: string | null
          bigin_contact_status?: string
          bigin_deal_error?: string | null
          bigin_deal_status?: string
          campaigns_error?: string | null
          campaigns_last_attempt_at?: string | null
          campaigns_status?: string
          consent_at?: string | null
          consent_given?: boolean
          created_at?: string
          crm_account_id?: string | null
          crm_deal_id?: string | null
          crm_last_attempt_at?: string | null
          crm_record_id?: string | null
          crm_sync_error?: string | null
          crm_sync_status?: string
          db_status?: string
          delivery_error?: string | null
          delivery_last_attempt_at?: string | null
          delivery_status?: string
          email: string
          email_normalized: string
          full_name: string
          id?: string
          organisation_name: string
          phone: string
          phone_normalized: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          bigin_contact_error?: string | null
          bigin_contact_status?: string
          bigin_deal_error?: string | null
          bigin_deal_status?: string
          campaigns_error?: string | null
          campaigns_last_attempt_at?: string | null
          campaigns_status?: string
          consent_at?: string | null
          consent_given?: boolean
          created_at?: string
          crm_account_id?: string | null
          crm_deal_id?: string | null
          crm_last_attempt_at?: string | null
          crm_record_id?: string | null
          crm_sync_error?: string | null
          crm_sync_status?: string
          db_status?: string
          delivery_error?: string | null
          delivery_last_attempt_at?: string | null
          delivery_status?: string
          email?: string
          email_normalized?: string
          full_name?: string
          id?: string
          organisation_name?: string
          phone?: string
          phone_normalized?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_keys: {
        Row: {
          created_at: string
          key_hash: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key_hash: string
          name: string
        }
        Update: {
          created_at?: string
          key_hash?: string
          name?: string
        }
        Relationships: []
      }
      resume_profiles: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          label: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          label?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          label?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      zoho_oauth_state: {
        Row: {
          access_api_domain: string | null
          access_expires_at: string | null
          access_token: string | null
          api_domain: string | null
          grant_code_hash: string
          id: string
          refresh_token: string
          scope: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_api_domain?: string | null
          access_expires_at?: string | null
          access_token?: string | null
          api_domain?: string | null
          grant_code_hash: string
          id?: string
          refresh_token: string
          scope?: string | null
          updated_at?: string
        }
        Update: {
          access_api_domain?: string | null
          access_expires_at?: string | null
          access_token?: string | null
          api_domain?: string | null
          grant_code_hash?: string
          id?: string
          refresh_token?: string
          scope?: string | null
          updated_at?: string
        }
        Relationships: []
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
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
