export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      addresses: {
        Row: {
          area: string | null;
          city: string;
          created_at: string;
          district: string | null;
          full_name: string;
          house_number: string;
          id: string;
          is_default: boolean;
          landmark: string | null;
          phone: string;
          pincode: string;
          state: string;
          street: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          area?: string | null;
          city: string;
          created_at?: string;
          district?: string | null;
          full_name: string;
          house_number: string;
          id?: string;
          is_default?: boolean;
          landmark?: string | null;
          phone: string;
          pincode: string;
          state: string;
          street: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          area?: string | null;
          city?: string;
          created_at?: string;
          district?: string | null;
          full_name?: string;
          house_number?: string;
          id?: string;
          is_default?: boolean;
          landmark?: string | null;
          phone?: string;
          pincode?: string;
          state?: string;
          street?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addresses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      cart_items: {
        Row: {
          cart_id: string;
          created_at: string;
          id: string;
          product_id: string;
          quantity: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          cart_id: string;
          created_at?: string;
          id?: string;
          product_id: string;
          quantity: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          cart_id?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          quantity?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey";
            columns: ["cart_id"];
            isOneToOne: false;
            referencedRelation: "carts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_items_variant_id_product_id_fkey";
            columns: ["variant_id", "product_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id", "product_id"];
          },
        ];
      };
      carts: {
        Row: {
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "carts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          id: string;
          image_url: string | null;
          is_active: boolean;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory_movements: {
        Row: {
          change_type: string;
          created_at: string;
          id: string;
          new_quantity: number;
          performed_by: string | null;
          previous_quantity: number;
          quantity_change: number;
          reason: string;
          sku: string;
          variant_id: string | null;
          variant_snapshot: string;
        };
        ComputedFields: never;
        Insert: {
          change_type: string;
          created_at?: string;
          id?: string;
          new_quantity: number;
          performed_by?: string | null;
          previous_quantity: number;
          quantity_change: number;
          reason: string;
          sku: string;
          variant_id?: string | null;
          variant_snapshot: string;
        };
        Update: {
          change_type?: string;
          created_at?: string;
          id?: string;
          new_quantity?: number;
          performed_by?: string | null;
          previous_quantity?: number;
          quantity_change?: number;
          reason?: string;
          sku?: string;
          variant_id?: string | null;
          variant_snapshot?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventory_movements_performed_by_fkey";
            columns: ["performed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscriptions: {
        Row: {
          created_at: string;
          email: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          color: string;
          created_at: string;
          id: string;
          image_url: string | null;
          order_id: string;
          product_id: string | null;
          product_name_snapshot: string;
          quantity: number;
          size: string;
          total_price: number | null;
          unit_price: number;
          updated_at: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          color: string;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          order_id: string;
          product_id?: string | null;
          product_name_snapshot: string;
          quantity: number;
          size: string;
          total_price?: never;
          unit_price: number;
          updated_at?: string;
          variant_id?: string | null;
        };
        Update: {
          color?: string;
          created_at?: string;
          id?: string;
          image_url?: string | null;
          order_id?: string;
          product_id?: string | null;
          product_name_snapshot?: string;
          quantity?: number;
          size?: string;
          total_price?: never;
          unit_price?: number;
          updated_at?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_variant_id_product_id_fkey";
            columns: ["variant_id", "product_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id", "product_id"];
          },
        ];
      };
      order_status_history: {
        Row: {
          actor_name: string;
          changed_by: string | null;
          created_at: string;
          customer_cancellation_reason: string | null;
          id: string;
          order_id: string;
          order_status: Database["public"]["Enums"]["fulfillment_state"];
          previous_status:
            Database["public"]["Enums"]["fulfillment_state"] | null;
        };
        ComputedFields: never;
        Insert: {
          actor_name: string;
          changed_by?: string | null;
          created_at?: string;
          customer_cancellation_reason?: string | null;
          id?: string;
          order_id: string;
          order_status: Database["public"]["Enums"]["fulfillment_state"];
          previous_status?:
            Database["public"]["Enums"]["fulfillment_state"] | null;
        };
        Update: {
          actor_name?: string;
          changed_by?: string | null;
          created_at?: string;
          customer_cancellation_reason?: string | null;
          id?: string;
          order_id?: string;
          order_status?: Database["public"]["Enums"]["fulfillment_state"];
          previous_status?:
            Database["public"]["Enums"]["fulfillment_state"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_status_history_changed_by_fkey";
            columns: ["changed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_status_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          address_id: string | null;
          assigned_to: string | null;
          checkout_key: string | null;
          checkout_phone: string | null;
          collected_at: string | null;
          collected_by: string | null;
          created_at: string;
          customer_cancellation_reason: string | null;
          customer_email: string | null;
          customer_id: string;
          customer_name: string | null;
          customer_notes: string | null;
          customer_phone: string | null;
          delivery_address: string | null;
          delivery_charge: number;
          discount: number;
          gateway_method: string | null;
          id: string;
          order_number: string;
          order_status: Database["public"]["Enums"]["fulfillment_state"];
          payment_method: string;
          payment_status: Database["public"]["Enums"]["payment_state"];
          razorpay_order_id: string | null;
          razorpay_payment_id: string | null;
          refund_amount: number | null;
          refund_by: string | null;
          refund_id: string | null;
          refund_status: string | null;
          registered_at: string | null;
          reserved_until: string | null;
          restored_at: string | null;
          subtotal: number;
          total_amount: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address_id?: string | null;
          assigned_to?: string | null;
          checkout_key?: string | null;
          checkout_phone?: string | null;
          collected_at?: string | null;
          collected_by?: string | null;
          created_at?: string;
          customer_cancellation_reason?: string | null;
          customer_email?: string | null;
          customer_id: string;
          customer_name?: string | null;
          customer_notes?: string | null;
          customer_phone?: string | null;
          delivery_address?: string | null;
          delivery_charge?: number;
          discount?: number;
          gateway_method?: string | null;
          id?: string;
          order_number?: string;
          order_status?: Database["public"]["Enums"]["fulfillment_state"];
          payment_method?: string;
          payment_status?: Database["public"]["Enums"]["payment_state"];
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          refund_amount?: number | null;
          refund_by?: string | null;
          refund_id?: string | null;
          refund_status?: string | null;
          registered_at?: string | null;
          reserved_until?: string | null;
          restored_at?: string | null;
          subtotal?: number;
          total_amount?: never;
          updated_at?: string;
        };
        Update: {
          address_id?: string | null;
          assigned_to?: string | null;
          checkout_key?: string | null;
          checkout_phone?: string | null;
          collected_at?: string | null;
          collected_by?: string | null;
          created_at?: string;
          customer_cancellation_reason?: string | null;
          customer_email?: string | null;
          customer_id?: string;
          customer_name?: string | null;
          customer_notes?: string | null;
          customer_phone?: string | null;
          delivery_address?: string | null;
          delivery_charge?: number;
          discount?: number;
          gateway_method?: string | null;
          id?: string;
          order_number?: string;
          order_status?: Database["public"]["Enums"]["fulfillment_state"];
          payment_method?: string;
          payment_status?: Database["public"]["Enums"]["payment_state"];
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          refund_amount?: number | null;
          refund_by?: string | null;
          refund_id?: string | null;
          refund_status?: string | null;
          registered_at?: string | null;
          reserved_until?: string | null;
          restored_at?: string | null;
          subtotal?: number;
          total_amount?: never;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey";
            columns: ["address_id"];
            isOneToOne: false;
            referencedRelation: "addresses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_assigned_to_fkey";
            columns: ["assigned_to"];
            isOneToOne: false;
            referencedRelation: "staff_profiles";
            referencedColumns: ["user_id"];
          },
          {
            foreignKeyName: "orders_collected_by_fkey";
            columns: ["collected_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_refund_by_fkey";
            columns: ["refund_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_events: {
        Row: {
          actor: string | null;
          created_at: string;
          event_id: string;
          event_type: string;
          order_id: string;
          reference: string | null;
        };
        ComputedFields: never;
        Insert: {
          actor?: string | null;
          created_at?: string;
          event_id: string;
          event_type: string;
          order_id: string;
          reference?: string | null;
        };
        Update: {
          actor?: string | null;
          created_at?: string;
          event_id?: string;
          event_type?: string;
          order_id?: string;
          reference?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "payment_events_actor_fkey";
            columns: ["actor"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payment_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      product_3d_assets: {
        Row: {
          created_at: string;
          file_size: number;
          filename: string | null;
          format: string;
          id: string;
          is_active: boolean;
          model_url: string;
          product_id: string;
          thumbnail_url: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          file_size: number;
          filename?: string | null;
          format: string;
          id?: string;
          is_active?: boolean;
          model_url: string;
          product_id: string;
          thumbnail_url?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          file_size?: number;
          filename?: string | null;
          format?: string;
          id?: string;
          is_active?: boolean;
          model_url?: string;
          product_id?: string;
          thumbnail_url?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_3d_assets_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_audit: {
        Row: {
          action: string;
          after_price: Json | null;
          before_price: Json | null;
          created_at: string;
          id: string;
          performed_by: string | null;
          product_id: string;
          sku: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          after_price?: Json | null;
          before_price?: Json | null;
          created_at?: string;
          id?: string;
          performed_by?: string | null;
          product_id: string;
          sku: string;
        };
        Update: {
          action?: string;
          after_price?: Json | null;
          before_price?: Json | null;
          created_at?: string;
          id?: string;
          performed_by?: string | null;
          product_id?: string;
          sku?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_audit_performed_by_fkey";
            columns: ["performed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          created_at: string;
          display_order: number;
          id: string;
          image_type: string;
          image_url: string;
          product_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_order?: number;
          id?: string;
          image_type: string;
          image_url: string;
          product_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_order?: number;
          id?: string;
          image_type?: string;
          image_url?: string;
          product_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          colour: string;
          created_at: string;
          id: string;
          is_active: boolean;
          price_adjustment: number;
          product_id: string;
          size: string;
          sku: string;
          stock_quantity: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          colour: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          price_adjustment?: number;
          product_id: string;
          size: string;
          sku: string;
          stock_quantity?: number;
          updated_at?: string;
        };
        Update: {
          colour?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          price_adjustment?: number;
          product_id?: string;
          size?: string;
          sku?: string;
          stock_quantity?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          base_price: number;
          care: string;
          category_id: string;
          created_at: string;
          description: string | null;
          fabric: string;
          fit: string | null;
          id: string;
          is_active: boolean;
          is_featured: boolean;
          material: string | null;
          name: string;
          new_arrival: boolean;
          sale_price: number | null;
          short_description: string | null;
          sku: string;
          slug: string;
          tags: string[];
          tax_percent: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          base_price: number;
          care?: string;
          category_id: string;
          created_at?: string;
          description?: string | null;
          fabric?: string;
          fit?: string | null;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          material?: string | null;
          name: string;
          new_arrival?: boolean;
          sale_price?: number | null;
          short_description?: string | null;
          sku: string;
          slug: string;
          tags?: string[];
          tax_percent?: number | null;
          updated_at?: string;
        };
        Update: {
          base_price?: number;
          care?: string;
          category_id?: string;
          created_at?: string;
          description?: string | null;
          fabric?: string;
          fit?: string | null;
          id?: string;
          is_active?: boolean;
          is_featured?: boolean;
          material?: string | null;
          name?: string;
          new_arrival?: boolean;
          sale_price?: number | null;
          short_description?: string | null;
          sku?: string;
          slug?: string;
          tags?: string[];
          tax_percent?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          contact_phone: string | null;
          created_at: string;
          email: string | null;
          email_verified: boolean;
          full_name: string;
          id: string;
          is_active: boolean;
          phone: string | null;
          phone_verified: boolean;
          role: Database["public"]["Enums"]["zenso_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          email?: string | null;
          email_verified?: boolean;
          full_name?: string;
          id: string;
          is_active?: boolean;
          phone?: string | null;
          phone_verified?: boolean;
          role?: Database["public"]["Enums"]["zenso_role"];
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          email?: string | null;
          email_verified?: boolean;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          phone?: string | null;
          phone_verified?: boolean;
          role?: Database["public"]["Enums"]["zenso_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      staff_profiles: {
        Row: {
          assigned_order_scope: string;
          created_at: string;
          department: string | null;
          designation: string | null;
          employee_code: string;
          id: string;
          joining_date: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assigned_order_scope?: string;
          created_at?: string;
          department?: string | null;
          designation?: string | null;
          employee_code: string;
          id?: string;
          joining_date?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          assigned_order_scope?: string;
          created_at?: string;
          department?: string | null;
          designation?: string | null;
          employee_code?: string;
          id?: string;
          joining_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "staff_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      system_settings: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
          value: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
          value: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
          value?: NonNullable<Json>;
        };
        Relationships: [];
      };
      wishlist_items: {
        Row: {
          created_at: string;
          product_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          product_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          product_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wishlist_items_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      assigned_contacts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          full_name: string;
          order_id: string;
          phone: string;
        }[];
      };
      cancel_own_order: {
        Args: { expected: string; reason: string; target: string };
        Returns: boolean;
      };
      checkout_options: { Args: Record<PropertyKey, never>; Returns: Json };
      collect_cod: { Args: { target: string }; Returns: undefined };
      configure_checkout: {
        Args: { cod: boolean; delivery: number };
        Returns: undefined;
      };
      default_address: { Args: { target: string }; Returns: undefined };
      edit_customer_bag: {
        Args: { lines: Json; operation: string };
        Returns: number;
      };
      gateway_change: {
        Args: {
          action: string;
          details: Json;
          event_key: string;
          target: string;
        };
        Returns: boolean;
      };
      manage_account: {
        Args: {
          desired: Database["public"]["Enums"]["zenso_role"];
          employee?: string;
          enabled: boolean;
          target: string;
        };
        Returns: undefined;
      };
      my_order_events: {
        Args: { target: string };
        Returns: {
          created_at: string;
          order_status: Database["public"]["Enums"]["fulfillment_state"];
        }[];
      };
      place_order: {
        Args: {
          buyer: string;
          destination: string;
          instructions: string;
          method: string;
          phone_number: string;
          quote: Json;
          token: string;
        };
        Returns: string;
      };
      save_catalog_product: { Args: { payload: Json }; Returns: string };
      set_inventory: {
        Args: {
          expected: string;
          note: string;
          quantity: number;
          variant: string;
        };
        Returns: undefined;
      };
      subscribe_newsletter: { Args: { address: string }; Returns: undefined };
      trending_styles: {
        Args: Record<PropertyKey, never>;
        Returns: { position_no: number; style_id: string }[];
      };
      top_styles: {
        Args: Record<PropertyKey, never>;
        Returns: {
          position_no: number;
          style_id: string;
        }[];
      };
    };
    Enums: {
      fulfillment_state:
        | "pending"
        | "confirmed"
        | "processing"
        | "packed"
        | "shipped"
        | "delivered"
        | "cancelled";
      payment_state: "pending" | "paid" | "failed" | "refunded";
      zenso_role: "customer" | "staff" | "admin" | "super_admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      fulfillment_state: [
        "pending",
        "confirmed",
        "processing",
        "packed",
        "shipped",
        "delivered",
        "cancelled",
      ],
      payment_state: ["pending", "paid", "failed", "refunded"],
      zenso_role: ["customer", "staff", "admin", "super_admin"],
    },
  },
} as const;
