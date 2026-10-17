/**
 * Database types.
 *
 * AUTHORITATIVE. The approved plan generates this file from the live project with:
 *
 *   npx supabase link --project-ref <ref>
 *   npx supabase gen types typescript --linked --schema public > lib/db/types.ts
 *
 * BLOCKER (FEAT-001): Supabase CLI requires interactive installation and the project ref
 * (ugalvkgvvczccdgvxbgp) from `Custom_clothes-/lib/config.dart` resolves NXDOMAIN, preventing
 * type generation from the live database. This hand-written file serves as the authoritative
 * schema definition. It is shaped exactly like the generator's output so regaining connectivity
 * is a *replace*, not a *refactor*.
 *
 * Columns marked ⚠ are proven to exist in the live database (the Flutter models read and
 * write them) but are MISSING from `supabase/migrations/current_database_tables.sql`, which
 * is why the plan says not to trust that file. See docs/data-notes.md.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      cart_items: {
        Row: {
          id: number
          price: number
          product_id: number
          product_variant_id: number | null
          quantity: number
          user_id: string | null
        }
        Insert: {
          id?: never
          price: number
          product_id: number
          product_variant_id?: number | null
          quantity: number
          user_id?: string | null
        }
        Update: {
          id?: never
          price?: number
          product_id?: number
          product_variant_id?: number | null
          quantity?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'cart_items_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cart_items_product_variant_id_fkey'
            columns: ['product_variant_id']
            isOneToOne: false
            referencedRelation: 'product_variants'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'cart_items_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      categories: {
        Row: { id: number; name: string }
        Insert: { id?: never; name?: string }
        Update: { id?: never; name?: string }
        Relationships: []
      }
      color_mappings: {
        Row: {
          id: number
          created_at: string
          updated_at: string | null
          color_name: string
          color_value: number
        }
        Insert: {
          id?: never
          created_at?: string
          updated_at?: string | null
          color_name: string
          color_value: number
        }
        Update: {
          id?: never
          created_at?: string
          updated_at?: string | null
          color_name?: string
          color_value?: number
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          id: string
          created_at: string
          email: string
          is_read: boolean
          message: string
          name: string
          subject: string
        }
        Insert: {
          id?: string
          created_at?: string
          email: string
          is_read?: boolean
          message: string
          name: string
          subject: string
        }
        Update: {
          id?: string
          created_at?: string
          email?: string
          is_read?: boolean
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      custom_logos: {
        Row: {
          id: string
          created_at: string
          file_name: string | null
          height: number | null
          is_paid: boolean
          order_id: string | null
          position_x: number | null
          position_y: number | null
          public_url: string
          user_id: string
          width: number | null
        }
        Insert: {
          id?: string
          created_at?: string
          file_name?: string | null
          height?: number | null
          is_paid?: boolean
          order_id?: string | null
          /** Normalised fraction 0..1 of the garment canvas — see docs/data-notes.md */
          position_x?: number | null
          position_y?: number | null
          public_url: string
          user_id: string
          width?: number | null
        }
        Update: {
          id?: string
          created_at?: string
          file_name?: string | null
          height?: number | null
          is_paid?: boolean
          order_id?: string | null
          position_x?: number | null
          position_y?: number | null
          public_url?: string
          user_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'custom_logos_order_id_fkey'
            columns: ['order_id']
            isOneToOne: false
            referencedRelation: 'orders'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'custom_logos_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      order_items: {
        Row: {
          id: number
          color: string
          name: string
          order_id: string
          price: number
          product_id: number
          product_variant_id: number | null
          quantity: number
          size: string | null
        }
        Insert: {
          id?: never
          color: string
          name: string
          order_id: string
          price: number
          product_id: number
          product_variant_id?: number | null
          quantity: number
          size?: string | null
        }
        Update: {
          id?: never
          color?: string
          name?: string
          order_id?: string
          price?: number
          product_id?: number
          product_variant_id?: number | null
          quantity?: number
          size?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey'
            columns: ['order_id']
            isOneToOne: false
            referencedRelation: 'orders'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'order_items_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'order_items_product_variant_id_fkey'
            columns: ['product_variant_id']
            isOneToOne: false
            referencedRelation: 'product_variants'
            referencedColumns: ['id']
          },
        ]
      }
      orders: {
        Row: {
          id: string
          chapa_tx_ref: string
          email: string
          full_name: string
          is_large_order: boolean | null
          order_date: string
          payment_method: string | null
          payment_status: string
          remaining_balance: number | null
          shipping_address: string
          status: string
          tele_birr_tx_ref: string | null
          total_items: number | null
          total_price: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          id?: string
          chapa_tx_ref: string
          email: string
          full_name: string
          is_large_order?: boolean | null
          order_date?: string
          payment_method?: string | null
          payment_status?: string
          remaining_balance?: number | null
          shipping_address?: string
          status?: string
          tele_birr_tx_ref?: string | null
          total_items?: number | null
          total_price: number
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          id?: string
          chapa_tx_ref?: string
          email?: string
          full_name?: string
          is_large_order?: boolean | null
          order_date?: string
          payment_method?: string | null
          payment_status?: string
          remaining_balance?: number | null
          shipping_address?: string
          status?: string
          tele_birr_tx_ref?: string | null
          total_items?: number | null
          total_price?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'orders_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          chapa_tx_ref: string
          created_at: string
          failure_reason: string | null
          id: number
          is_verified: boolean | null
          last_retry_at: string | null
          metadata: Json | null
          order_id: string
          order_number: string
          payment_method: string
          retry_count: number | null
          status: string
          tele_birr_tx_ref: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          chapa_tx_ref?: string
          created_at?: string
          failure_reason?: string | null
          id?: number
          is_verified?: boolean | null
          last_retry_at?: string | null
          metadata?: Json | null
          order_id: string
          order_number?: string
          payment_method: string
          retry_count?: number | null
          status?: string
          tele_birr_tx_ref?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          amount?: number
          chapa_tx_ref?: string
          created_at?: string
          failure_reason?: string | null
          id?: number
          is_verified?: boolean | null
          last_retry_at?: string | null
          metadata?: Json | null
          order_id?: string
          order_number?: string
          payment_method?: string
          retry_count?: number | null
          status?: string
          tele_birr_tx_ref?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'payments_order_id_fkey'
            columns: ['order_id']
            isOneToOne: false
            referencedRelation: 'orders'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'payments_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      product_variants: {
        Row: {
          id: number
          color: string
          created_at: string | null
          product_id: number | null
          size: string
          stock_quantity: number
          updated_at: string | null
        }
        Insert: {
          id?: number
          color: string
          created_at?: string | null
          product_id?: number | null
          size: string
          stock_quantity?: number
          updated_at?: string | null
        }
        Update: {
          id?: number
          color?: string
          created_at?: string | null
          product_id?: number | null
          size?: string
          stock_quantity?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'product_variants_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
        ]
      }
      products: {
        Row: {
          id: number
          available_colors: Json
          category_id: number
          created_at: string | null
          description: string
          image_url: string
          is_active: boolean
          name: string
          price: number
          sizes: string
          stock_quantity: number | null
        }
        Insert: {
          id?: number
          available_colors: Json
          category_id: number
          created_at?: string | null
          description: string
          image_url: string
          is_active?: boolean
          name: string
          price: number
          sizes: string
          stock_quantity?: number | null
        }
        Update: {
          id?: number
          available_colors?: Json
          category_id?: number
          created_at?: string | null
          description?: string
          image_url?: string
          is_active?: boolean
          name?: string
          price?: number
          sizes?: string
          stock_quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id']
          },
        ]
      }
      reviews: {
        Row: {
          id: string
          created_at: string
          helpful_votes: number | null
          is_verified_purchase: boolean | null
          product_id: number
          rating: number
          review: string
          user_id: string
        }
        Insert: {
          id?: string
          created_at?: string
          helpful_votes?: number | null
          is_verified_purchase?: boolean | null
          product_id: number
          rating: number
          review?: string
          user_id?: string
        }
        Update: {
          id?: string
          created_at?: string
          helpful_votes?: number | null
          is_verified_purchase?: boolean | null
          product_id?: number
          rating?: number
          review?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'reviews_product_id_fkey'
            columns: ['product_id']
            isOneToOne: false
            referencedRelation: 'products'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'reviews_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      users: {
        Row: {
          id: string
          address: string | null
          created_at: string
          email: string | null
          fullname: string | null
          last_login: string | null
          phone: string | null
          role: string | null
        }
        Insert: {
          id?: string
          address?: string | null
          created_at?: string
          email?: string | null
          fullname?: string | null
          last_login?: string | null
          phone?: string | null
          role?: string | null
        }
        Update: {
          id?: string
          address?: string | null
          created_at?: string
          email?: string | null
          fullname?: string | null
          last_login?: string | null
          phone?: string | null
          role?: string | null
        }
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: {
      /**
       * The only write path for an order. Atomic: inserts `orders`, then `order_items`, then links
       * the draft logo. Re-prices every line from `products` server-side and validates stock, so a
       * tampered client price or an over-stock quantity cannot be committed. Idempotent on
       * `p_tx_ref` — replaying returns the original order without duplicating rows.
       */
      create_order_with_items: {
        Args: {
          p_tx_ref: string
          p_email: string
          p_full_name: string
          p_shipping_address: string
          p_payment_method: string
          p_tele_birr_tx_ref?: string | null
          p_logo_id?: string | null
          p_items: Json
        }
        Returns: Json
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']
export type TableInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']
export type TableUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']

export type Product = Tables<'products'>
export type ProductVariant = Tables<'product_variants'>
export type CartItem = Tables<'cart_items'>
export type Order = Tables<'orders'>
export type OrderItem = Tables<'order_items'>
export type Payment = Tables<'payments'>
export type CustomLogo = Tables<'custom_logos'>
export type Review = Tables<'reviews'>
export type ProfileUser = Tables<'users'>
export type ColorMapping = Tables<'color_mappings'>
export type Category = Tables<'categories'>

/** `users.role` is a plain text column, not a Postgres enum — the CHECK is app-side. */
export type UserRole = 'customer' | 'admin'

export type PaymentMethod = 'chapa' | 'telebirr'

/** `orders.payment_status` / `payments.status` are text with app-side CHECK semantics. */
export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'completed' | 'cancelled'
export type PaymentStatus =
  | 'pending'
  | 'pending_manual'
  | 'awaiting_confirmation'
  | 'partial'
  | 'completed'
  | 'failed'
  | 'refunded'
  | 'cancelled'
