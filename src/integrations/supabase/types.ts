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
          photo_attribution: string | null
          photo_license: string | null
          photo_source_url: string | null
          photo_url: string | null
          publication_status: string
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
          photo_attribution?: string | null
          photo_license?: string | null
          photo_source_url?: string | null
          photo_url?: string | null
          publication_status?: string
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
          photo_attribution?: string | null
          photo_license?: string | null
          photo_source_url?: string | null
          photo_url?: string | null
          publication_status?: string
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
      discount_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          event_id: string | null
          expires_at: string | null
          id: string
          is_demo: boolean
          max_uses: number | null
          percent_off: number
          seed_batch: string | null
          uses: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          event_id?: string | null
          expires_at?: string | null
          id?: string
          is_demo?: boolean
          max_uses?: number | null
          percent_off: number
          seed_batch?: string | null
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          event_id?: string | null
          expires_at?: string | null
          id?: string
          is_demo?: boolean
          max_uses?: number | null
          percent_off?: number
          seed_batch?: string | null
          uses?: number
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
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
          snappystub_slug: string | null
          snappystub_synced_at: string | null
          snappystub_url: string | null
          starts_at: string
          status: string
          tagline: string
          ticketing_provider: string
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
          snappystub_slug?: string | null
          snappystub_synced_at?: string | null
          snappystub_url?: string | null
          starts_at: string
          status?: string
          tagline?: string
          ticketing_provider?: string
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
          snappystub_slug?: string | null
          snappystub_synced_at?: string | null
          snappystub_url?: string | null
          starts_at?: string
          status?: string
          tagline?: string
          ticketing_provider?: string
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
      media_assets: {
        Row: {
          alt_text: string
          archive_event_id: string | null
          archived_at: string | null
          artist_id: string | null
          category: string
          checksum_sha256: string
          created_at: string
          description: string | null
          duration_seconds: number | null
          event_id: string | null
          height: number | null
          id: string
          imported_at: string
          is_demo: boolean
          is_featured: boolean
          media_type: string
          mime_type: string
          optimized_bytes: number | null
          original_bytes: number
          original_filename: string
          publication_status: string
          rights_status: string
          seed_batch: string | null
          source_origin: string
          source_path: string
          source_url: string | null
          storage_bucket: string | null
          storage_path: string | null
          storage_url: string | null
          tags: string[]
          thumbnail_url: string | null
          title: string
          updated_at: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          archive_event_id?: string | null
          archived_at?: string | null
          artist_id?: string | null
          category?: string
          checksum_sha256: string
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          event_id?: string | null
          height?: number | null
          id?: string
          imported_at?: string
          is_demo?: boolean
          is_featured?: boolean
          media_type: string
          mime_type: string
          optimized_bytes?: number | null
          original_bytes: number
          original_filename: string
          publication_status?: string
          rights_status?: string
          seed_batch?: string | null
          source_origin?: string
          source_path: string
          source_url?: string | null
          storage_bucket?: string | null
          storage_path?: string | null
          storage_url?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          width?: number | null
        }
        Update: {
          alt_text?: string
          archive_event_id?: string | null
          archived_at?: string | null
          artist_id?: string | null
          category?: string
          checksum_sha256?: string
          created_at?: string
          description?: string | null
          duration_seconds?: number | null
          event_id?: string | null
          height?: number | null
          id?: string
          imported_at?: string
          is_demo?: boolean
          is_featured?: boolean
          media_type?: string
          mime_type?: string
          optimized_bytes?: number | null
          original_bytes?: number
          original_filename?: string
          publication_status?: string
          rights_status?: string
          seed_batch?: string | null
          source_origin?: string
          source_path?: string
          source_url?: string | null
          storage_bucket?: string | null
          storage_path?: string | null
          storage_url?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_archive_event_id_fkey"
            columns: ["archive_event_id"]
            isOneToOne: false
            referencedRelation: "media_event_archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_assets_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_assets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      media_collection_items: {
        Row: {
          collection_id: string
          id: string
          media_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          id?: string
          media_id: string
          sort_order?: number
        }
        Update: {
          collection_id?: string
          id?: string
          media_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "media_collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "media_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_collection_items_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      media_collections: {
        Row: {
          archive_event_id: string | null
          artist_id: string | null
          collection_type: string
          created_at: string
          description: string | null
          event_id: string | null
          id: string
          is_demo: boolean
          is_featured: boolean
          is_published: boolean
          seed_batch: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archive_event_id?: string | null
          artist_id?: string | null
          collection_type?: string
          created_at?: string
          description?: string | null
          event_id?: string | null
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          seed_batch?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          archive_event_id?: string | null
          artist_id?: string | null
          collection_type?: string
          created_at?: string
          description?: string | null
          event_id?: string | null
          id?: string
          is_demo?: boolean
          is_featured?: boolean
          is_published?: boolean
          seed_batch?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_collections_archive_event_id_fkey"
            columns: ["archive_event_id"]
            isOneToOne: false
            referencedRelation: "media_event_archives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_collections_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_collections_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      media_event_archives: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          description: string | null
          event_date: string | null
          id: string
          is_demo: boolean
          is_published: boolean
          province: string | null
          seed_batch: string | null
          slug: string
          source_media_id: string | null
          title: string
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          description?: string | null
          event_date?: string | null
          id?: string
          is_demo?: boolean
          is_published?: boolean
          province?: string | null
          seed_batch?: string | null
          slug: string
          source_media_id?: string | null
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          description?: string | null
          event_date?: string | null
          id?: string
          is_demo?: boolean
          is_published?: boolean
          province?: string | null
          seed_batch?: string | null
          slug?: string
          source_media_id?: string | null
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_event_archives_source_media_id_fkey"
            columns: ["source_media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      media_imports: {
        Row: {
          attempt_count: number
          created_at: string
          destination_url: string | null
          details: NonNullable<Json>
          duplicate_of: string | null
          id: string
          last_attempt_at: string
          media_id: string | null
          migration_status: string
          processing_error: string | null
          source_asset_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          destination_url?: string | null
          details?: NonNullable<Json>
          duplicate_of?: string | null
          id?: string
          last_attempt_at?: string
          media_id?: string | null
          migration_status: string
          processing_error?: string | null
          source_asset_key: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          destination_url?: string | null
          details?: NonNullable<Json>
          duplicate_of?: string | null
          id?: string
          last_attempt_at?: string
          media_id?: string | null
          migration_status?: string
          processing_error?: string | null
          source_asset_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_imports_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_imports_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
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
      orders: {
        Row: {
          buyer_email: string
          buyer_name: string
          created_at: string
          discount_cents: number
          discount_code_id: string | null
          event_id: string
          id: string
          is_demo: boolean
          payment_mode: string
          refund_reason: string
          seed_batch: string | null
          status: string
          subtotal_cents: number
          total_cents: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_email: string
          buyer_name: string
          created_at?: string
          discount_cents?: number
          discount_code_id?: string | null
          event_id: string
          id?: string
          is_demo?: boolean
          payment_mode?: string
          refund_reason?: string
          seed_batch?: string | null
          status?: string
          subtotal_cents?: number
          total_cents?: number
          user_id?: string | null
        }
        Update: {
          buyer_email?: string
          buyer_name?: string
          created_at?: string
          discount_cents?: number
          discount_code_id?: string | null
          event_id?: string
          id?: string
          is_demo?: boolean
          payment_mode?: string
          refund_reason?: string
          seed_batch?: string | null
          status?: string
          subtotal_cents?: number
          total_cents?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      organizer_members: {
        Row: {
          created_at: string
          organizer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organizer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          organizer_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organizer_members_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizers"
            referencedColumns: ["id"]
          },
        ]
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
      profiles: {
        Row: {
          city: string
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          email?: string
          full_name?: string
          id: string
          phone?: string
        }
        Update: {
          city?: string
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      snappystub_orders: {
        Row: {
          created_at: string
          currency: string
          event_id: string | null
          event_slug: string
          fees_minor: number
          order_id: string
          paid_at: string | null
          refunded_at: string | null
          status: string
          subtotal_minor: number
          tickets: number
          total_minor: number
          updated_at: string
          widget_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          event_id?: string | null
          event_slug: string
          fees_minor?: number
          order_id: string
          paid_at?: string | null
          refunded_at?: string | null
          status: string
          subtotal_minor?: number
          tickets?: number
          total_minor?: number
          updated_at?: string
          widget_id?: string | null
        }
        Update: {
          created_at?: string
          currency?: string
          event_id?: string | null
          event_slug?: string
          fees_minor?: number
          order_id?: string
          paid_at?: string | null
          refunded_at?: string | null
          status?: string
          subtotal_minor?: number
          tickets?: number
          total_minor?: number
          updated_at?: string
          widget_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "snappystub_orders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      snappystub_settings: {
        Row: {
          app_origin: string
          grid_widget_id: string | null
          id: boolean
          last_sync_count: number | null
          last_sync_error: string | null
          last_synced_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app_origin?: string
          grid_widget_id?: string | null
          id?: boolean
          last_sync_count?: number | null
          last_sync_error?: string | null
          last_synced_at?: string | null
          updated_at?: string
        }
        Update: {
          app_origin?: string
          grid_widget_id?: string | null
          id?: boolean
          last_sync_count?: number | null
          last_sync_error?: string | null
          last_synced_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      snappystub_webhook_events: {
        Row: {
          delivery_id: string
          event_key: string
          event_type: string
          outcome: string
          received_at: string
        }
        ComputedFields: never
        Insert: {
          delivery_id: string
          event_key: string
          event_type: string
          outcome: string
          received_at?: string
        }
        Update: {
          delivery_id?: string
          event_key?: string
          event_type?: string
          outcome?: string
          received_at?: string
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
          currency: string
          description: string
          event_id: string
          id: string
          is_demo: boolean
          name: string
          price_cents: number
          quantity: number
          sales_end_at: string | null
          seed_batch: string | null
          snappystub_ticket_type_id: string | null
          sold: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          currency?: string
          description?: string
          event_id: string
          id?: string
          is_demo?: boolean
          name: string
          price_cents?: number
          quantity: number
          sales_end_at?: string | null
          seed_batch?: string | null
          snappystub_ticket_type_id?: string | null
          sold?: number
          sort_order?: number
        }
        Update: {
          currency?: string
          description?: string
          event_id?: string
          id?: string
          is_demo?: boolean
          name?: string
          price_cents?: number
          quantity?: number
          sales_end_at?: string | null
          seed_batch?: string | null
          snappystub_ticket_type_id?: string | null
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
      tickets: {
        Row: {
          attendee_name: string
          checked_in_at: string | null
          checked_in_by: string | null
          code: string
          created_at: string
          event_id: string
          id: string
          is_demo: boolean
          order_id: string
          price_cents: number
          seed_batch: string | null
          status: string
          ticket_type_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attendee_name?: string
          checked_in_at?: string | null
          checked_in_by?: string | null
          code?: string
          created_at?: string
          event_id: string
          id?: string
          is_demo?: boolean
          order_id: string
          price_cents?: number
          seed_batch?: string | null
          status?: string
          ticket_type_id: string
          user_id?: string | null
        }
        Update: {
          attendee_name?: string
          checked_in_at?: string | null
          checked_in_by?: string | null
          code?: string
          created_at?: string
          event_id?: string
          id?: string
          is_demo?: boolean
          order_id?: string
          price_cents?: number
          seed_batch?: string | null
          status?: string
          ticket_type_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_ticket_type_id_fkey"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_verification_checks: {
        Row: {
          check_type: string
          checked_at: string
          details: string
          error_code: number | null
          id: string
          status: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          check_type: string
          checked_at?: string
          details?: string
          error_code?: number | null
          id?: string
          status: string
          video_id: string
        }
        Update: {
          check_type?: string
          checked_at?: string
          details?: string
          error_code?: number | null
          id?: string
          status?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_verification_checks_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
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
          last_checked_at: string | null
          last_playback_error: string | null
          last_verified_at: string | null
          published: boolean
          seed_batch: string | null
          sort_order: number
          thumbnail_url: string | null
          title: string
          verification_status: string
          video_url: string | null
          youtube_embed_url: string | null
          youtube_video_id: string | null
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
          last_checked_at?: string | null
          last_playback_error?: string | null
          last_verified_at?: string | null
          published?: boolean
          seed_batch?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          verification_status?: string
          video_url?: string | null
          youtube_embed_url?: string | null
          youtube_video_id?: string | null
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
          last_checked_at?: string | null
          last_playback_error?: string | null
          last_verified_at?: string | null
          published?: boolean
          seed_batch?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          verification_status?: string
          video_url?: string | null
          youtube_embed_url?: string | null
          youtube_video_id?: string | null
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
      waitlist_entries: {
        Row: {
          created_at: string
          email: string
          event_id: string
          id: string
          is_demo: boolean
          name: string
          quantity: number
          seed_batch: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          event_id: string
          id?: string
          is_demo?: boolean
          name?: string
          quantity?: number
          seed_batch?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          event_id?: string
          id?: string
          is_demo?: boolean
          name?: string
          quantity?: number
          seed_batch?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      admin_generate_synthetic: { Args: { p_count: number }; Returns: number }
      admin_remove_demo_content: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_remove_synthetic: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      check_discount: {
        Args: { p_code: string; p_event: string }
        Returns: number
      }
      check_in_ticket: { Args: { p_code: string }; Returns: Json }
      claim_first_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_event_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_organizer_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      place_order: {
        Args: {
          p_code: string
          p_email: string
          p_event: string
          p_items: Json
          p_name: string
        }
        Returns: string
      }
      request_refund: {
        Args: { p_order: string; p_reason: string }
        Returns: undefined
      }
      resolve_refund: {
        Args: { p_approve: boolean; p_order: string }
        Returns: undefined
      }
      snappystub_public_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          app_origin: string
          grid_widget_id: string
        }[]
      }
      snappystub_record_webhook: {
        Args: { p_delivery: string; p_payload: Json }
        Returns: string
      }
      snappystub_sync_events: {
        Args: { p_events: Json; p_origin: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "organizer" | "user"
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
      app_role: ["admin", "organizer", "user"],
    },
  },
} as const
