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
      entity_names: {
        Row: {
          entity_id: string
          id: number
          is_preferred: boolean
          language_code: string | null
          name: string
          name_type: Database["public"]["Enums"]["entity_name_type"]
          notes: string | null
        }
        Insert: {
          entity_id: string
          id?: number
          is_preferred?: boolean
          language_code?: string | null
          name: string
          name_type: Database["public"]["Enums"]["entity_name_type"]
          notes?: string | null
        }
        Update: {
          entity_id?: string
          id?: number
          is_preferred?: boolean
          language_code?: string | null
          name?: string
          name_type?: Database["public"]["Enums"]["entity_name_type"]
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_names_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_place_assertions: {
        Row: {
          end_year_bce: number | null
          entity_id: string
          evidence_quality:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          id: number
          notes: string | null
          place_id: string
          provenance_confidence:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification: string | null
          relationship_type: string
          start_year_bce: number | null
        }
        Insert: {
          end_year_bce?: number | null
          entity_id: string
          evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          id?: number
          notes?: string | null
          place_id: string
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification?: string | null
          relationship_type?: string
          start_year_bce?: number | null
        }
        Update: {
          end_year_bce?: number | null
          entity_id?: string
          evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          id?: number
          notes?: string | null
          place_id?: string
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification?: string | null
          relationship_type?: string
          start_year_bce?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_place_assertions_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_place_assertions_place_id_fkey"
            columns: ["place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_sources: {
        Row: {
          citation_detail: string | null
          entity_id: string
          notes: string | null
          source_id: number
          support_type: string | null
        }
        Insert: {
          citation_detail?: string | null
          entity_id: string
          notes?: string | null
          source_id: number
          support_type?: string | null
        }
        Update: {
          citation_detail?: string | null
          entity_id?: string
          notes?: string | null
          source_id?: number
          support_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_sources_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_assertion_sources: {
        Row: {
          assertion_id: string
          citation_detail: string | null
          source_id: number
        }
        Insert: {
          assertion_id: string
          citation_detail?: string | null
          source_id: number
        }
        Update: {
          assertion_id?: string
          citation_detail?: string | null
          source_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "lh_assertion_sources_assertion_id_fkey"
            columns: ["assertion_id"]
            isOneToOne: false
            referencedRelation: "lh_assertions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lh_assertion_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_assertions: {
        Row: {
          created_at: string
          end_year_bce: number | null
          evidence_class: string
          experience_id: string
          geographic_scope: string
          id: string
          qualification: string | null
          review_status: string
          start_year_bce: number | null
          statement: string
        }
        Insert: {
          created_at?: string
          end_year_bce?: number | null
          evidence_class: string
          experience_id: string
          geographic_scope: string
          id: string
          qualification?: string | null
          review_status?: string
          start_year_bce?: number | null
          statement: string
        }
        Update: {
          created_at?: string
          end_year_bce?: number | null
          evidence_class?: string
          experience_id?: string
          geographic_scope?: string
          id?: string
          qualification?: string | null
          review_status?: string
          start_year_bce?: number | null
          statement?: string
        }
        Relationships: [
          {
            foreignKeyName: "lh_assertions_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "lh_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_experiences: {
        Row: {
          created_at: string
          editorial_note: string | null
          end_year_bce: number
          entity_id: string
          id: string
          region_label: string
          start_year_bce: number
          status: string
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          editorial_note?: string | null
          end_year_bce: number
          entity_id: string
          id: string
          region_label: string
          start_year_bce: number
          status?: string
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          editorial_note?: string | null
          end_year_bce?: number
          entity_id?: string
          id?: string
          region_label?: string
          start_year_bce?: number
          status?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lh_experiences_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_hotspot_assertions: {
        Row: {
          assertion_id: string
          hotspot_id: string
        }
        Insert: {
          assertion_id: string
          hotspot_id: string
        }
        Update: {
          assertion_id?: string
          hotspot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lh_hotspot_assertions_assertion_id_fkey"
            columns: ["assertion_id"]
            isOneToOne: false
            referencedRelation: "lh_assertions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lh_hotspot_assertions_hotspot_id_fkey"
            columns: ["hotspot_id"]
            isOneToOne: false
            referencedRelation: "lh_hotspots"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_hotspot_media: {
        Row: {
          display_order: number
          hotspot_id: string
          media_id: string
        }
        Insert: {
          display_order?: number
          hotspot_id: string
          media_id: string
        }
        Update: {
          display_order?: number
          hotspot_id?: string
          media_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lh_hotspot_media_hotspot_id_fkey"
            columns: ["hotspot_id"]
            isOneToOne: false
            referencedRelation: "lh_hotspots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lh_hotspot_media_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "lh_media"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_hotspots: {
        Row: {
          created_at: string
          display_order: number
          id: string
          label: string
          scene_id: string
          summary: string | null
          x_percent: number
          y_percent: number
        }
        Insert: {
          created_at?: string
          display_order?: number
          id: string
          label: string
          scene_id: string
          summary?: string | null
          x_percent: number
          y_percent: number
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          label?: string
          scene_id?: string
          summary?: string | null
          x_percent?: number
          y_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "lh_hotspots_scene_id_fkey"
            columns: ["scene_id"]
            isOneToOne: false
            referencedRelation: "lh_scenes"
            referencedColumns: ["id"]
          },
        ]
      }
      lh_media: {
        Row: {
          attribution_text: string
          created_at: string
          id: string
          license_name: string
          license_url: string | null
          media_kind: string
          object_date_note: string | null
          object_findspot: string | null
          object_identifier: string | null
          review_status: string
          rights_holder: string
          source_page_url: string
          title: string
          url: string
        }
        Insert: {
          attribution_text: string
          created_at?: string
          id: string
          license_name: string
          license_url?: string | null
          media_kind: string
          object_date_note?: string | null
          object_findspot?: string | null
          object_identifier?: string | null
          review_status?: string
          rights_holder: string
          source_page_url: string
          title: string
          url: string
        }
        Update: {
          attribution_text?: string
          created_at?: string
          id?: string
          license_name?: string
          license_url?: string | null
          media_kind?: string
          object_date_note?: string | null
          object_findspot?: string | null
          object_identifier?: string | null
          review_status?: string
          rights_holder?: string
          source_page_url?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      lh_scenes: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          experience_id: string
          hero_media_id: string | null
          id: string
          reconstruction_disclaimer: string
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          experience_id: string
          hero_media_id?: string | null
          id: string
          reconstruction_disclaimer?: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          experience_id?: string
          hero_media_id?: string | null
          id?: string
          reconstruction_disclaimer?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "lh_scenes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "lh_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lh_scenes_hero_media_fk"
            columns: ["hero_media_id"]
            isOneToOne: false
            referencedRelation: "lh_media"
            referencedColumns: ["id"]
          },
        ]
      }
      movement_assertions: {
        Row: {
          created_at: string
          destination_place_id: string | null
          end_year_bce: number | null
          entity_id: string
          evidence_quality:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          id: number
          movement_key: string
          movement_type_id: string
          notes: string | null
          origin_place_id: string | null
          provenance_confidence:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification: string | null
          start_year_bce: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          destination_place_id?: string | null
          end_year_bce?: number | null
          entity_id: string
          evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          id?: number
          movement_key: string
          movement_type_id: string
          notes?: string | null
          origin_place_id?: string | null
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification?: string | null
          start_year_bce?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          destination_place_id?: string | null
          end_year_bce?: number | null
          entity_id?: string
          evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          id?: number
          movement_key?: string
          movement_type_id?: string
          notes?: string | null
          origin_place_id?: string | null
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification?: string | null
          start_year_bce?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "movement_assertions_destination_place_id_fkey"
            columns: ["destination_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movement_assertions_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movement_assertions_movement_type_id_fkey"
            columns: ["movement_type_id"]
            isOneToOne: false
            referencedRelation: "movement_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movement_assertions_origin_place_id_fkey"
            columns: ["origin_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      movement_sources: {
        Row: {
          citation_detail: string | null
          movement_assertion_id: number
          notes: string | null
          source_id: number
          support_type: string | null
        }
        Insert: {
          citation_detail?: string | null
          movement_assertion_id: number
          notes?: string | null
          source_id: number
          support_type?: string | null
        }
        Update: {
          citation_detail?: string | null
          movement_assertion_id?: number
          notes?: string | null
          source_id?: number
          support_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movement_sources_movement_assertion_id_fkey"
            columns: ["movement_assertion_id"]
            isOneToOne: false
            referencedRelation: "movement_assertions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movement_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      movement_types: {
        Row: {
          default_visual_style: string | null
          description: string
          display_name: string
          id: string
          is_active: boolean
        }
        Insert: {
          default_visual_style?: string | null
          description: string
          display_name: string
          id: string
          is_active?: boolean
        }
        Update: {
          default_visual_style?: string | null
          description?: string
          display_name?: string
          id?: string
          is_active?: boolean
        }
        Relationships: []
      }
      ontology_entities: {
        Row: {
          attestation_status: string | null
          canonical_name: string
          created_at: string
          end_year_bce: number | null
          entity_evidence_quality:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          entity_type: Database["public"]["Enums"]["entity_type"]
          id: string
          notes: string | null
          provenance_confidence:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          scope_status: string | null
          start_year_bce: number | null
          subtype: string | null
          updated_at: string
        }
        Insert: {
          attestation_status?: string | null
          canonical_name: string
          created_at?: string
          end_year_bce?: number | null
          entity_evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          entity_type: Database["public"]["Enums"]["entity_type"]
          id: string
          notes?: string | null
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          scope_status?: string | null
          start_year_bce?: number | null
          subtype?: string | null
          updated_at?: string
        }
        Update: {
          attestation_status?: string | null
          canonical_name?: string
          created_at?: string
          end_year_bce?: number | null
          entity_evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          entity_type?: Database["public"]["Enums"]["entity_type"]
          id?: string
          notes?: string | null
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          scope_status?: string | null
          start_year_bce?: number | null
          subtype?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      places: {
        Row: {
          canonical_name: string
          id: string
          map_anchor_note: string | null
          map_lat: number | null
          map_lon: number | null
          notes: string | null
          parent_place_id: string | null
          place_type: string | null
        }
        Insert: {
          canonical_name: string
          id: string
          map_anchor_note?: string | null
          map_lat?: number | null
          map_lon?: number | null
          notes?: string | null
          parent_place_id?: string | null
          place_type?: string | null
        }
        Update: {
          canonical_name?: string
          id?: string
          map_anchor_note?: string | null
          map_lat?: number | null
          map_lon?: number | null
          notes?: string | null
          parent_place_id?: string | null
          place_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "places_parent_place_id_fkey"
            columns: ["parent_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
        ]
      }
      population_density_snapshots: {
        Row: {
          asset_url: string | null
          created_at: string
          id: number
          notes: string | null
          source_dataset: string
          source_scenario: string
          spatial_resolution: string
          year_bce: number
        }
        Insert: {
          asset_url?: string | null
          created_at?: string
          id?: number
          notes?: string | null
          source_dataset?: string
          source_scenario?: string
          spatial_resolution?: string
          year_bce: number
        }
        Update: {
          asset_url?: string | null
          created_at?: string
          id?: number
          notes?: string | null
          source_dataset?: string
          source_scenario?: string
          spatial_resolution?: string
          year_bce?: number
        }
        Relationships: []
      }
      relationship_assertions: {
        Row: {
          created_at: string
          end_year_bce: number | null
          evidence_quality:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          geographic_scope_place_id: string | null
          id: number
          notes: string | null
          object_entity_id: string
          provenance_confidence:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification: string | null
          relationship_type_id: string
          start_year_bce: number | null
          subject_entity_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_year_bce?: number | null
          evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          geographic_scope_place_id?: string | null
          id?: number
          notes?: string | null
          object_entity_id: string
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification?: string | null
          relationship_type_id: string
          start_year_bce?: number | null
          subject_entity_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_year_bce?: number | null
          evidence_quality?:
            | Database["public"]["Enums"]["evidence_quality"]
            | null
          geographic_scope_place_id?: string | null
          id?: number
          notes?: string | null
          object_entity_id?: string
          provenance_confidence?:
            | Database["public"]["Enums"]["confidence_level"]
            | null
          qualification?: string | null
          relationship_type_id?: string
          start_year_bce?: number | null
          subject_entity_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationship_assertions_geographic_scope_place_id_fkey"
            columns: ["geographic_scope_place_id"]
            isOneToOne: false
            referencedRelation: "places"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_assertions_object_entity_id_fkey"
            columns: ["object_entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_assertions_relationship_type_id_fkey"
            columns: ["relationship_type_id"]
            isOneToOne: false
            referencedRelation: "relationship_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_assertions_subject_entity_id_fkey"
            columns: ["subject_entity_id"]
            isOneToOne: false
            referencedRelation: "ontology_entities"
            referencedColumns: ["id"]
          },
        ]
      }
      relationship_sources: {
        Row: {
          citation_detail: string | null
          notes: string | null
          relationship_assertion_id: number
          source_id: number
          support_type: string | null
        }
        Insert: {
          citation_detail?: string | null
          notes?: string | null
          relationship_assertion_id: number
          source_id: number
          support_type?: string | null
        }
        Update: {
          citation_detail?: string | null
          notes?: string | null
          relationship_assertion_id?: number
          source_id?: number
          support_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "relationship_sources_relationship_assertion_id_fkey"
            columns: ["relationship_assertion_id"]
            isOneToOne: false
            referencedRelation: "relationship_assertions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_sources_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      relationship_types: {
        Row: {
          allows_geo_scope: boolean
          allows_time_scope: boolean
          description: string | null
          display_name: string
          id: string
          inverse_display_name: string | null
          is_active: boolean
          is_directional: boolean
          object_entity_type: Database["public"]["Enums"]["entity_type"]
          relationship_family: string
          semantic_strength: string | null
          subject_entity_type: Database["public"]["Enums"]["entity_type"]
        }
        Insert: {
          allows_geo_scope?: boolean
          allows_time_scope?: boolean
          description?: string | null
          display_name: string
          id: string
          inverse_display_name?: string | null
          is_active?: boolean
          is_directional?: boolean
          object_entity_type: Database["public"]["Enums"]["entity_type"]
          relationship_family: string
          semantic_strength?: string | null
          subject_entity_type: Database["public"]["Enums"]["entity_type"]
        }
        Update: {
          allows_geo_scope?: boolean
          allows_time_scope?: boolean
          description?: string | null
          display_name?: string
          id?: string
          inverse_display_name?: string | null
          is_active?: boolean
          is_directional?: boolean
          object_entity_type?: Database["public"]["Enums"]["entity_type"]
          relationship_family?: string
          semantic_strength?: string | null
          subject_entity_type?: Database["public"]["Enums"]["entity_type"]
        }
        Relationships: []
      }
      sources: {
        Row: {
          authors: string | null
          citation_key: string | null
          doi: string | null
          id: number
          issue: string | null
          journal: string | null
          notes: string | null
          pages: string | null
          publication_type: string | null
          publication_year: number | null
          publisher: string | null
          title: string
          url: string | null
          volume: string | null
        }
        Insert: {
          authors?: string | null
          citation_key?: string | null
          doi?: string | null
          id?: number
          issue?: string | null
          journal?: string | null
          notes?: string | null
          pages?: string | null
          publication_type?: string | null
          publication_year?: number | null
          publisher?: string | null
          title: string
          url?: string | null
          volume?: string | null
        }
        Update: {
          authors?: string | null
          citation_key?: string | null
          doi?: string | null
          id?: number
          issue?: string | null
          journal?: string | null
          notes?: string | null
          pages?: string | null
          publication_type?: string | null
          publication_year?: number | null
          publisher?: string | null
          title?: string
          url?: string | null
          volume?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      confidence_level: "high" | "medium" | "low"
      entity_name_type:
        | "canonical"
        | "alternate_spelling"
        | "endonym"
        | "exonym"
        | "abbreviation"
        | "legacy_term"
        | "historiographic_label"
        | "contested_label"
        | "deprecated_term"
      entity_type:
        | "language"
        | "archaeological_culture"
        | "society"
        | "historical_population"
        | "umbrella_term"
      evidence_quality: "green" | "yellow" | "red"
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
      confidence_level: ["high", "medium", "low"],
      entity_name_type: [
        "canonical",
        "alternate_spelling",
        "endonym",
        "exonym",
        "abbreviation",
        "legacy_term",
        "historiographic_label",
        "contested_label",
        "deprecated_term",
      ],
      entity_type: [
        "language",
        "archaeological_culture",
        "society",
        "historical_population",
        "umbrella_term",
      ],
      evidence_quality: ["green", "yellow", "red"],
    },
  },
} as const
