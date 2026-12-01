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
      cities: {
        Row: {
          id: number
          lat: number
          lng: number
          name_ar: string
          name_en: string
        }
        Insert: {
          id?: number
          lat: number
          lng: number
          name_ar: string
          name_en: string
        }
        Update: {
          id?: number
          lat?: number
          lng?: number
          name_ar?: string
          name_en?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          carrier_id: string
          created_at: string
          id: string
          price_sar: number
          proposed_pickup_at: string
          request_id: string
          status: Database["public"]["Enums"]["offer_status"]
          trip_id: string
          updated_at: string
        }
        Insert: {
          carrier_id: string
          created_at?: string
          id?: string
          price_sar: number
          proposed_pickup_at: string
          request_id: string
          status?: Database["public"]["Enums"]["offer_status"]
          trip_id: string
          updated_at?: string
        }
        Update: {
          carrier_id?: string
          created_at?: string
          id?: string
          price_sar?: number
          proposed_pickup_at?: string
          request_id?: string
          status?: Database["public"]["Enums"]["offer_status"]
          trip_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_carrier_id_fkey"
            columns: ["carrier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          created_at: string
          description: string | null
          dimension_source: Database["public"]["Enums"]["dimension_source"]
          height_cm: number
          id: string
          length_cm: number
          quantity: number
          request_id: string
          weight_kg: number
          width_cm: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          dimension_source?: Database["public"]["Enums"]["dimension_source"]
          height_cm: number
          id?: string
          length_cm: number
          quantity?: number
          request_id: string
          weight_kg: number
          width_cm: number
        }
        Update: {
          created_at?: string
          description?: string | null
          dimension_source?: Database["public"]["Enums"]["dimension_source"]
          height_cm?: number
          id?: string
          length_cm?: number
          quantity?: number
          request_id?: string
          weight_kg?: number
          width_cm?: number
        }
        Relationships: [
          {
            foreignKeyName: "packages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          created_at: string
          full_name: string
          id: string
          license_number: string | null
          license_verified_at: string | null
          license_verified_by: string | null
          phone: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          created_at?: string
          full_name?: string
          id: string
          license_number?: string | null
          license_verified_at?: string | null
          license_verified_by?: string | null
          phone?: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          created_at?: string
          full_name?: string
          id?: string
          license_number?: string | null
          license_verified_at?: string | null
          license_verified_by?: string | null
          phone?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: [
          {
            foreignKeyName: "profiles_license_verified_by_fkey"
            columns: ["license_verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shipment_requests: {
        Row: {
          accepted_offer_id: string | null
          cancel_reason: string | null
          cancelled_by: string | null
          created_at: string
          customer_id: string
          destination_address: string
          destination_city: string
          destination_lat: number | null
          destination_lng: number | null
          id: string
          late_cancellation: boolean
          pickup_address: string
          pickup_city: string
          pickup_lat: number | null
          pickup_lng: number | null
          preferred_pickup_date: string
          ref_no: number
          status: Database["public"]["Enums"]["request_status"]
          transport_document_no: string | null
          updated_at: string
        }
        Insert: {
          accepted_offer_id?: string | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          created_at?: string
          customer_id: string
          destination_address: string
          destination_city: string
          destination_lat?: number | null
          destination_lng?: number | null
          id?: string
          late_cancellation?: boolean
          pickup_address: string
          pickup_city: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          preferred_pickup_date: string
          ref_no?: never
          status?: Database["public"]["Enums"]["request_status"]
          transport_document_no?: string | null
          updated_at?: string
        }
        Update: {
          accepted_offer_id?: string | null
          cancel_reason?: string | null
          cancelled_by?: string | null
          created_at?: string
          customer_id?: string
          destination_address?: string
          destination_city?: string
          destination_lat?: number | null
          destination_lng?: number | null
          id?: string
          late_cancellation?: boolean
          pickup_address?: string
          pickup_city?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          preferred_pickup_date?: string
          ref_no?: never
          status?: Database["public"]["Enums"]["request_status"]
          transport_document_no?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipment_requests_accepted_offer_fk"
            columns: ["accepted_offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_requests_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipment_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: number
          note: string | null
          request_id: string
          status: Database["public"]["Enums"]["request_status"]
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: never
          note?: string | null
          request_id: string
          status: Database["public"]["Enums"]["request_status"]
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: never
          note?: string | null
          request_id?: string
          status?: Database["public"]["Enums"]["request_status"]
        }
        Relationships: [
          {
            foreignKeyName: "status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "status_history_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "shipment_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          arrival_date: string
          available_volume_m3: number
          available_weight_kg: number
          carrier_id: string
          created_at: string
          departure_date: string
          destination_city: string
          destination_radius_km: number
          id: string
          origin_city: string
          origin_radius_km: number
          status: Database["public"]["Enums"]["trip_status"]
          vehicle_id: string
        }
        Insert: {
          arrival_date: string
          available_volume_m3: number
          available_weight_kg: number
          carrier_id: string
          created_at?: string
          departure_date: string
          destination_city: string
          destination_radius_km?: number
          id?: string
          origin_city: string
          origin_radius_km?: number
          status?: Database["public"]["Enums"]["trip_status"]
          vehicle_id: string
        }
        Update: {
          arrival_date?: string
          available_volume_m3?: number
          available_weight_kg?: number
          carrier_id?: string
          created_at?: string
          departure_date?: string
          destination_city?: string
          destination_radius_km?: number
          id?: string
          origin_city?: string
          origin_radius_km?: number
          status?: Database["public"]["Enums"]["trip_status"]
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_carrier_id_fkey"
            columns: ["carrier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          cargo_height_cm: number
          cargo_length_cm: number
          cargo_width_cm: number
          carrier_id: string
          created_at: string
          id: string
          max_payload_kg: number
          plate_number: string
          vehicle_type: string
        }
        Insert: {
          cargo_height_cm: number
          cargo_length_cm: number
          cargo_width_cm: number
          carrier_id: string
          created_at?: string
          id?: string
          max_payload_kg: number
          plate_number: string
          vehicle_type: string
        }
        Update: {
          cargo_height_cm?: number
          cargo_length_cm?: number
          cargo_width_cm?: number
          carrier_id?: string
          created_at?: string
          id?: string
          max_payload_kg?: number
          plate_number?: string
          vehicle_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_carrier_id_fkey"
            columns: ["carrier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_offer: { Args: { p_offer: string }; Returns: undefined }
      active_shipment_count: { Args: { p_user: string }; Returns: number }
      admin_advance_status: {
        Args: {
          p_expected: Database["public"]["Enums"]["request_status"]
          p_note: string
          p_request: string
        }
        Returns: Database["public"]["Enums"]["request_status"]
      }
      admin_remove_carrier: {
        Args: { p_reason: string; p_request: string }
        Returns: undefined
      }
      advance_shipment_status: {
        Args: {
          p_expected: Database["public"]["Enums"]["request_status"]
          p_request: string
        }
        Returns: Database["public"]["Enums"]["request_status"]
      }
      can_see_request: { Args: { p_request: string }; Returns: boolean }
      can_view_profile: { Args: { p_profile: string }; Returns: boolean }
      cancel_request: {
        Args: { p_reason?: string; p_request: string }
        Returns: undefined
      }
      city_distance_km: { Args: { a: string; b: string }; Returns: number }
      compatible_requests: {
        Args: { p_trip: string }
        Returns: {
          days_from_departure: number
          destination_city: string
          destination_deadhead_km: number
          offer_sent: boolean
          package_count: number
          pickup_city: string
          pickup_deadhead_km: number
          preferred_pickup_date: string
          request_id: string
          total_volume_m3: number
          total_weight_kg: number
        }[]
      }
      default_match_radius_km: { Args: never; Returns: number }
      get_offers: {
        Args: { p_request: string }
        Returns: {
          carrier_name: string
          carrier_phone: string
          offer_id: string
          price_sar: number
          proposed_pickup_at: string
          status: Database["public"]["Enums"]["offer_status"]
          vehicle_type: string
        }[]
      }
      has_role: {
        Args: { r: Database["public"]["Enums"]["user_role"] }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      late_cancellation_hours: { Args: never; Returns: number }
      log_status: {
        Args: {
          p_note?: string
          p_request: string
          p_status: Database["public"]["Enums"]["request_status"]
        }
        Returns: undefined
      }
      match_date_window_days: { Args: never; Returns: number }
      owns_request: {
        Args: { p_only_open?: boolean; p_request: string }
        Returns: boolean
      }
      package_fits: {
        Args: {
          h: number
          l: number
          vh: number
          vl: number
          vw: number
          w: number
        }
        Returns: boolean
      }
      reopen_request: { Args: { p_request: string }; Returns: undefined }
      request_fits_trip: {
        Args: { p_request: string; p_trip: string }
        Returns: boolean
      }
      request_matches_trip: {
        Args: { p_request: string; p_trip: string }
        Returns: boolean
      }
      request_totals: {
        Args: { p_request: string }
        Returns: Record<string, unknown>
      }
      set_account_status: {
        Args: {
          p_status: Database["public"]["Enums"]["account_status"]
          p_user: string
        }
        Returns: undefined
      }
      set_license_verification: {
        Args: { p_user: string; p_verified: boolean }
        Returns: undefined
      }
      set_transport_document: {
        Args: { p_number: string; p_request: string }
        Returns: undefined
      }
      withdraw_offer: { Args: { p_offer: string }; Returns: undefined }
    }
    Enums: {
      account_status: "active" | "suspended"
      dimension_source: "manual" | "estimated"
      offer_status: "pending" | "accepted" | "rejected" | "withdrawn"
      request_status:
        | "open"
        | "offered"
        | "confirmed"
        | "picked_up"
        | "in_transit"
        | "delivered"
        | "cancelled"
      trip_status: "active" | "completed" | "cancelled"
      user_role: "customer" | "carrier" | "admin"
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
      account_status: ["active", "suspended"],
      dimension_source: ["manual", "estimated"],
      offer_status: ["pending", "accepted", "rejected", "withdrawn"],
      request_status: [
        "open",
        "offered",
        "confirmed",
        "picked_up",
        "in_transit",
        "delivered",
        "cancelled",
      ],
      trip_status: ["active", "completed", "cancelled"],
      user_role: ["customer", "carrier", "admin"],
    },
  },
} as const
