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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      artists: {
        Row: {
          bio: string
          booking_available: boolean
          city: string
          cover_url: string | null
          created_at: string
          featured: boolean
          genre: string
          id: string
          is_demo: boolean
          name: string
          photo_url: string | null
          seed_batch: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          bio?: string
          booking_available?: boolean
          city?: string
          cover_url?: string | null
          created_at?: string
          featured?: boolean
          genre: string
          id?: string
          is_demo?: boolean
          name: string
          photo_url?: string | null
          seed_batch?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          bio?: string
          booking_available?: boolean
          city?: string
          cover_url?: string | null
          created_at?: string
          featured?: boolean
          genre?: string
          id?: string
          is_demo?: boolean
          name?: string
          photo_url?: string | null
          seed_batch?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_demo: boolean
          kind: string
          message: string
          name: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_demo?: boolean
          kind?: string
          message: string
          name: string
          subject?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_demo?: boolean
          kind?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      event_artists: {
        Row: {
          artist_id: string
          event_id: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          event_id: string
        }
        Update: {
          artist_id?: string
          event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_artists_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_artists_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_submissions: {
        Row: {
          created_at: string
          id: string
          is_demo: boolean
          payload: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_demo?: boolean
          payload: NonNullable<Json>
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_demo?: boolean
          payload?: NonNullable<Json>
          status?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          accessibility: string
          address: string
          age_restriction: string
          banner_url: string | null
          capacity: number
          category: string
          city: string
          created_at: string
          description: string
          ends_at: string
          faqs: NonNullable<Json>
          featured: boolean
          id: string
          is_demo: boolean
          organizer_id: string | null
          popularity: number
          poster_url: string | null
          province: string
          refund_policy: string
          schedule: NonNullable<Json>
          seed_batch: string | null
          slug: string
          starts_at: string
          status: string
          tagline: string
          title: string
          venue: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          accessibility?: string
          address?: string
          age_restriction?: string
          banner_url?: string | null
          capacity?: number
          category: string
          city: string
          created_at?: string
          description?: string
          ends_at: string
          faqs?: NonNullable<Json>
          featured?: boolean
          id?: string
          is_demo?: boolean
          organizer_id?: string | null
          popularity?: number
          poster_url?: string | null
          province: string
          refund_policy?: string
          schedule?: NonNullable<Json>
          seed_batch?: string | null
          slug: string
          starts_at: string
          status?: string
          tagline?: string
          title: string
          venue: string
          video_url?: string | null
        }
        Update: {
          accessibility?: string
          address?: string
          age_restriction?: string
          banner_url?: string | null
          capacity?: number
          category?: string
          city?: string
          created_at?: string
          description?: string
          ends_at?: string
          faqs?: NonNullable<Json>
          featured?: boolean
          id?: string
          is_demo?: boolean
          organizer_id?: string | null
          popularity?: number
          poster_url?: string | null
          province?: string
          refund_policy?: string
          schedule?: NonNullable<Json>
          seed_batch?: string | null
          slug?: string
          starts_at?: string
          status?: string
          tagline?: string
          title?: string
          venue?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_slides: {
        Row: {
          active: boolean
          event_id: string | null
          id: string
          image_url: string
          is_demo: boolean
          seed_batch: string | null
          sort_order: number
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          event_id?: string | null
          id?: string
          image_url: string
          is_demo?: boolean
          seed_batch?: string | null
          sort_order?: number
          video_url?: string | null
        }
        Update: {
          active?: boolean
          event_id?: string | null
          id?: string
          image_url?: string
          is_demo?: boolean
          seed_batch?: string | null
          sort_order?: number
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hero_slides_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          city: string | null
          consent: boolean
          created_at: string
          email: string
          id: string
          interests: string[]
          is_demo: boolean
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          consent?: boolean
          created_at?: string
          email: string
          id?: string
          interests?: string[]
          is_demo?: boolean
        }
        Update: {
          city?: string | null
          consent?: boolean
          created_at?: string
          email?: string
          id?: string
          interests?: string[]
          is_demo?: boolean
        }
        Relationships: []
      }
      organizers: {
        Row: {
          city: string
          created_at: string
          description: string
          email: string
          id: string
          is_demo: boolean
          name: string
          seed_batch: string | null
          slug: string
          status: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          description?: string
          email?: string
          id?: string
          is_demo?: boolean
          name: string
          seed_batch?: string | null
          slug: string
          status?: string
        }
        Update: {
          city?: string
          created_at?: string
          description?: string
          email?: string
          id?: string
          is_demo?: boolean
          name?: string
          seed_batch?: string | null
          slug?: string
          status?: string
        }
        Relationships: []
      }
      sponsors: {
        Row: {
          active: boolean
          id: string
          industry: string
          is_demo: boolean
          name: string
          seed_batch: string | null
          sort_order: number
          tagline: string
          tier: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          industry: string
          is_demo?: boolean
          name: string
          seed_batch?: string | null
          sort_order?: number
          tagline?: string
          tier?: string
          website?: string | null
        }
        Update: {
          active?: boolean
          id?: string
          industry?: string
          is_demo?: boolean
          name?: string
          seed_batch?: string | null
          sort_order?: number
          tagline?: string
          tier?: string
          website?: string | null
        }
        Relationships: []
      }
      ticket_types: {
        Row: {
          description: string
          event_id: string
          id: string
          is_demo: boolean
          name: string
          price_cents: number
          quantity: number
          sales_end_at: string | null
          seed_batch: string | null
          sold: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          description?: string
          event_id: string
          id?: string
          is_demo?: boolean
          name: string
          price_cents?: number
          quantity: number
          sales_end_at?: string | null
          seed_batch?: string | null
          sold?: number
          sort_order?: number
        }
        Update: {
          description?: string
          event_id?: string
          id?: string
          is_demo?: boolean
          name?: string
          price_cents?: number
          quantity?: number
          sales_end_at?: string | null
          seed_batch?: string | null
          sold?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "ticket_types_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          artist_id: string | null
          category: string
          created_at: string
          description: string
          duration: string
          featured: boolean
          id: string
          is_demo: boolean
          published: boolean
          seed_batch: string | null
          sort_order: number
          thumbnail_url: string | null
          title: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          artist_id?: string | null
          category: string
          created_at?: string
          description?: string
          duration?: string
          featured?: boolean
          id?: string
          is_demo?: boolean
          published?: boolean
          seed_batch?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          video_url?: string | null
        }
        Update: {
          artist_id?: string | null
          category?: string
          created_at?: string
          description?: string
          duration?: string
          featured?: boolean
          id?: string
          is_demo?: boolean
          published?: boolean
          seed_batch?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "videos_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
