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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          contact_request_status: string
          created_at: string
          id: string
          last_message_at: string | null
          listing_id: string
          owner_id: string
          renter_id: string
        }
        Insert: {
          contact_request_status?: string
          created_at?: string
          id?: string
          last_message_at?: string | null
          listing_id: string
          owner_id: string
          renter_id: string
        }
        Update: {
          contact_request_status?: string
          created_at?: string
          id?: string
          last_message_at?: string | null
          listing_id?: string
          owner_id?: string
          renter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_listing_owner_fkey"
            columns: ["listing_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "conversations_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_renter_id_fkey"
            columns: ["renter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_images: {
        Row: {
          created_at: string
          display_order: number
          id: string
          listing_id: string
          storage_path: string
        }
        Insert: {
          created_at?: string
          display_order: number
          id?: string
          listing_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          listing_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_images_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          category_id: string
          city: string
          created_at: string
          description: string
          id: string
          locality: string
          owner_id: string
          rent_per_day: number
          security_deposit: number
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          category_id: string
          city: string
          created_at?: string
          description: string
          id?: string
          locality: string
          owner_id: string
          rent_per_day: number
          security_deposit?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          city?: string
          created_at?: string
          description?: string
          id?: string
          locality?: string
          owner_id?: string
          rent_per_day?: number
          security_deposit?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          bio: string | null
          city: string | null
          created_at: string
          display_name: string | null
          id: string
          locality: string | null
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          bio?: string | null
          city?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          locality?: string | null
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string | null
          city?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          locality?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rental_requests: {
        Row: {
          answered_at: string | null
          conversation_id: string
          created_at: string
          daily_rate: number
          duration_days: number
          id: string
          listing_id: string
          owner_id: string
          renter_id: string
          return_on: string | null
          start_on: string
          status: string
          total_rent: number | null
          updated_at: string
        }
        Insert: {
          answered_at?: string | null
          conversation_id: string
          created_at?: string
          daily_rate: number
          duration_days: number
          id?: string
          listing_id: string
          owner_id: string
          renter_id: string
          return_on?: never
          start_on: string
          status?: string
          total_rent?: never
          updated_at?: string
        }
        Update: {
          answered_at?: string | null
          conversation_id?: string
          created_at?: string
          daily_rate?: number
          duration_days?: number
          id?: string
          listing_id?: string
          owner_id?: string
          renter_id?: string
          return_on?: never
          start_on?: string
          status?: string
          total_rent?: never
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: "rental_requests_conversation_id_fkey"; columns: ["conversation_id"]; isOneToOne: false; referencedRelation: "conversations"; referencedColumns: ["id"] },
          { foreignKeyName: "rental_requests_listing_id_fkey"; columns: ["listing_id"]; isOneToOne: false; referencedRelation: "listings"; referencedColumns: ["id"] },
          { foreignKeyName: "rental_requests_listing_owner_fkey"; columns: ["listing_id", "owner_id"]; isOneToOne: false; referencedRelation: "listings"; referencedColumns: ["id", "owner_id"] },
          { foreignKeyName: "rental_requests_owner_id_fkey"; columns: ["owner_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "rental_requests_renter_id_fkey"; columns: ["renter_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      rental_reviews: {
        Row: { created_at: string; id: string; rating: number; rental_request_id: string; reviewee_id: string; reviewer_id: string }
        Insert: { created_at?: string; id?: string; rating: number; rental_request_id: string; reviewee_id: string; reviewer_id: string }
        Update: { created_at?: string; id?: string; rating?: number; rental_request_id?: string; reviewee_id?: string; reviewer_id?: string }
        Relationships: [
          { foreignKeyName: "rental_reviews_rental_request_id_fkey"; columns: ["rental_request_id"]; isOneToOne: false; referencedRelation: "rental_requests"; referencedColumns: ["id"] },
          { foreignKeyName: "rental_reviews_reviewee_id_fkey"; columns: ["reviewee_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "rental_reviews_reviewer_id_fkey"; columns: ["reviewer_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      decide_contact_request: {
        Args: { p_conversation_id: string; p_decision: string }
        Returns: undefined
      }
      get_accepted_owner_phone: {
        Args: { p_conversation_id: string }
        Returns: string | null
      }
      get_my_phone_number: {
        Args: Record<PropertyKey, never>
        Returns: string | null
      }
      is_sharehub_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      set_my_phone_number: {
        Args: { p_phone_number: string }
        Returns: undefined
      }
      cancel_rental_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
      create_rental_request: {
        Args: { p_conversation_id: string; p_duration_days: number; p_start_on: string }
        Returns: Tables<"rental_requests">
      }
      decide_rental_request: {
        Args: { p_decision: string; p_request_id: string }
        Returns: Tables<"rental_requests">
      }
      get_listing_availability: {
        Args: { p_listing_ids: string[] }
        Returns: { listing_id: string; return_on: string; start_on: string }[]
      }
      submit_rental_review: {
        Args: { p_rating: number; p_request_id: string }
        Returns: Tables<"rental_reviews">
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
