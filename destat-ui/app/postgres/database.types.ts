// Generated from live PostgreSQL columns by scripts/generate-db-types.mjs.
// Scope: public.survey, public.answer, public.daily_visitor, public.daily_live_survey and public.daily_archived_survey. Use SUPABASE_ACCESS_TOKEN for full official types.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type Database = {
  public: {
    Tables: {
      survey: {
        Row: {
          "id": string;
          "chain_id": number;
          "factory": string;
          "tx_hash": string;
          "title": string;
          "description": string;
          "target_number": string;
          "reward_amount": string;
          "questions": Json;
          "image": string;
          "owner": string;
          "view": number;
          "created_at": string;
          "finish": boolean;
        };
        Insert: {
          "id": string;
          "chain_id": number;
          "factory": string;
          "tx_hash": string;
          "title": string;
          "description": string;
          "target_number": string;
          "reward_amount": string;
          "questions": Json;
          "image": string;
          "owner": string;
          "view"?: number;
          "created_at"?: string;
          "finish"?: boolean;
        };
        Update: {
          "id"?: string;
          "chain_id"?: number;
          "factory"?: string;
          "tx_hash"?: string;
          "title"?: string;
          "description"?: string;
          "target_number"?: string;
          "reward_amount"?: string;
          "questions"?: Json;
          "image"?: string;
          "owner"?: string;
          "view"?: number;
          "created_at"?: string;
          "finish"?: boolean;
        };
        Relationships: [];
      };
      answer: {
        Row: {
          "id": number;
          "answers": Json;
          "survey_id": string;
        };
        Insert: {
          "id"?: never;
          "answers": Json;
          "survey_id": string;
        };
        Update: {
          "id"?: never;
          "answers"?: Json;
          "survey_id"?: string;
        };
        Relationships: [{ foreignKeyName: "answer_survey_id_survey_id_fkey"; columns: ["survey_id"]; isOneToOne: false; referencedRelation: "survey"; referencedColumns: ["id"] }];
      };
      daily_visitor: {
        Row: {
          "id": number;
          "count": number | null;
          "day_start": string;
        };
        Insert: {
          "id"?: number;
          "count"?: number | null;
          "day_start": string;
        };
        Update: {
          "id"?: number;
          "count"?: number | null;
          "day_start"?: string;
        };
        Relationships: [];
      };
      daily_live_survey: {
        Row: {
          "id": number;
          "count": number;
          "day_start": string;
          "created_at": string;
        };
        Insert: {
          "id"?: number;
          "count"?: number;
          "day_start": string;
          "created_at"?: string;
        };
        Update: {
          "id"?: number;
          "count"?: number;
          "day_start"?: string;
          "created_at"?: string;
        };
        Relationships: [];
      };
      daily_archived_survey: {
        Row: {
          "id": number;
          "count": number;
          "day_start": string;
          "created_at": string;
        };
        Insert: {
          "id"?: number;
          "count"?: number;
          "day_start": string;
          "created_at"?: string;
        };
        Update: {
          "id"?: number;
          "count"?: number;
          "day_start"?: string;
          "created_at"?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
