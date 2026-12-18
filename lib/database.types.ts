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
    PostgrestVersion: "17.1";
  };
  izleme: {
    Tables: {
      clickup_list_statuses: {
        Row: {
          common_status: string | null;
          list_id: string;
          mapping: string;
          orderindex: number;
          status_id: string;
          status_name: string;
          status_type: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          common_status?: string | null;
          list_id: string;
          mapping?: string;
          orderindex: number;
          status_id: string;
          status_name: string;
          status_type?: string | null;
          updated_at?: string;
        };
        Update: {
          common_status?: string | null;
          list_id?: string;
          mapping?: string;
          orderindex?: number;
          status_id?: string;
          status_name?: string;
          status_type?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clickup_list_statuses_list_id_fkey";
            columns: ["list_id"];
            isOneToOne: false;
            referencedRelation: "clickup_lists";
            referencedColumns: ["list_id"];
          },
        ];
      };
      clickup_lists: {
        Row: {
          created_at: string;
          kind: string;
          list_id: string;
          list_name: string;
          match_status: string;
          matched_at: string | null;
          sprint_end: string | null;
          sprint_id: number | null;
          sprint_matched_at: string | null;
          sprint_start: string | null;
          status: string;
          team: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          kind?: string;
          list_id: string;
          list_name: string;
          match_status?: string;
          matched_at?: string | null;
          sprint_end?: string | null;
          sprint_id?: number | null;
          sprint_matched_at?: string | null;
          sprint_start?: string | null;
          status?: string;
          team?: string | null;
        };
        Update: {
          created_at?: string;
          kind?: string;
          list_id?: string;
          list_name?: string;
          match_status?: string;
          matched_at?: string | null;
          sprint_end?: string | null;
          sprint_id?: number | null;
          sprint_matched_at?: string | null;
          sprint_start?: string | null;
          status?: string;
          team?: string | null;
        };
        Relationships: [];
      };
      clickup_sync_lock: {
        Row: {
          acquired_at: string | null;
          id: number;
          owner: string | null;
        };
        ComputedFields: never;
        Insert: {
          acquired_at?: string | null;
          id?: number;
          owner?: string | null;
        };
        Update: {
          acquired_at?: string | null;
          id?: number;
          owner?: string | null;
        };
        Relationships: [];
      };
      clickup_sync_state: {
        Row: {
          last_full_sync_at: string | null;
          list_id: string;
          watermark: string | null;
        };
        ComputedFields: never;
        Insert: {
          last_full_sync_at?: string | null;
          list_id: string;
          watermark?: string | null;
        };
        Update: {
          last_full_sync_at?: string | null;
          list_id?: string;
          watermark?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "clickup_sync_state_list_id_fkey";
            columns: ["list_id"];
            isOneToOne: true;
            referencedRelation: "clickup_lists";
            referencedColumns: ["list_id"];
          },
        ];
      };
      clickup_task_raw: {
        Row: {
          clickup_task_id: string;
          date_updated: string;
          fetched_at: string;
          id: number;
          import_id: string | null;
          ingest_mode: string;
          list_id: string | null;
          payload: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          clickup_task_id: string;
          date_updated: string;
          fetched_at?: string;
          id?: never;
          import_id?: string | null;
          ingest_mode: string;
          list_id?: string | null;
          payload: NonNullable<Json>;
        };
        Update: {
          clickup_task_id?: string;
          date_updated?: string;
          fetched_at?: string;
          id?: never;
          import_id?: string | null;
          ingest_mode?: string;
          list_id?: string | null;
          payload?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "clickup_task_raw_import_id_fkey";
            columns: ["import_id"];
            isOneToOne: false;
            referencedRelation: "import_log";
            referencedColumns: ["id"];
          },
        ];
      };
      competency_thresholds: {
        Row: {
          competency_id: string;
          id: number;
          set_at: string;
          set_by: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          competency_id: string;
          id?: never;
          set_at?: string;
          set_by: string;
          value: number;
        };
        Update: {
          competency_id?: string;
          id?: never;
          set_at?: string;
          set_by?: string;
          value?: number;
        };
        Relationships: [];
      };
      critical_thresholds: {
        Row: {
          id: number;
          set_at: string;
          set_by: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          set_at?: string;
          set_by: string;
          value: number;
        };
        Update: {
          id?: never;
          set_at?: string;
          set_by?: string;
          value?: number;
        };
        Relationships: [];
      };
      import_log: {
        Row: {
          errors: NonNullable<Json>;
          finished_at: string | null;
          id: string;
          mode: string;
          processed: number;
          rejected: number;
          result: string | null;
          source: string;
          started_at: string;
        };
        ComputedFields: never;
        Insert: {
          errors?: NonNullable<Json>;
          finished_at?: string | null;
          id?: string;
          mode: string;
          processed?: number;
          rejected?: number;
          result?: string | null;
          source: string;
          started_at?: string;
        };
        Update: {
          errors?: NonNullable<Json>;
          finished_at?: string | null;
          id?: string;
          mode?: string;
          processed?: number;
          rejected?: number;
          result?: string | null;
          source?: string;
          started_at?: string;
        };
        Relationships: [];
      };
      luma_events: {
        Row: {
          event_id: number;
          linked_at: string;
          luma_event_id: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: number;
          linked_at?: string;
          luma_event_id: string;
        };
        Update: {
          event_id?: number;
          linked_at?: string;
          luma_event_id?: string;
        };
        Relationships: [];
      };
      luma_registrations: {
        Row: {
          approval_status: string;
          checked_in_at: string | null;
          email: string | null;
          first_name: string | null;
          guest_id: string;
          import_id: string;
          last_name: string | null;
          luma_event_id: string;
          name: string | null;
          registered_at: string | null;
          ticket_name: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          approval_status: string;
          checked_in_at?: string | null;
          email?: string | null;
          first_name?: string | null;
          guest_id: string;
          import_id: string;
          last_name?: string | null;
          luma_event_id: string;
          name?: string | null;
          registered_at?: string | null;
          ticket_name?: string | null;
          user_id?: string | null;
        };
        Update: {
          approval_status?: string;
          checked_in_at?: string | null;
          email?: string | null;
          first_name?: string | null;
          guest_id?: string;
          import_id?: string;
          last_name?: string | null;
          luma_event_id?: string;
          name?: string | null;
          registered_at?: string | null;
          ticket_name?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      monthly_metric_values: {
        Row: {
          created_at: string;
          is_partial: boolean;
          metric_key: string;
          month: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          is_partial?: boolean;
          metric_key: string;
          month: string;
          value: number;
        };
        Update: {
          created_at?: string;
          is_partial?: boolean;
          metric_key?: string;
          month?: string;
          value?: number;
        };
        Relationships: [];
      };
      participant_access_log: {
        Row: {
          accessed_at: string;
          event_id: number | null;
          id: number;
          participant_id: string | null;
          screen: string;
          unmatched_record_id: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          accessed_at?: string;
          event_id?: number | null;
          id?: never;
          participant_id?: string | null;
          screen: string;
          unmatched_record_id?: number | null;
          user_id: string;
        };
        Update: {
          accessed_at?: string;
          event_id?: number | null;
          id?: never;
          participant_id?: string | null;
          screen?: string;
          unmatched_record_id?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      participant_source_ids: {
        Row: {
          matched_at: string;
          participant_id: string;
          source: string;
          source_person_id: string;
        };
        ComputedFields: never;
        Insert: {
          matched_at?: string;
          participant_id: string;
          source: string;
          source_person_id: string;
        };
        Update: {
          matched_at?: string;
          participant_id?: string;
          source?: string;
          source_person_id?: string;
        };
        Relationships: [];
      };
      product_targets: {
        Row: {
          id: number;
          iteration_id: number;
          set_at: string;
          set_by: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          id?: never;
          iteration_id: number;
          set_at?: string;
          set_by: string;
          value: number;
        };
        Update: {
          id?: never;
          iteration_id?: number;
          set_at?: string;
          set_by?: string;
          value?: number;
        };
        Relationships: [];
      };
      sprint_closure_tasks: {
        Row: {
          clickup_task_id: string;
          due_at: string | null;
          list_id: string;
          name: string;
          sprint_id: number;
          start_at: string | null;
          status: string;
          team: string | null;
        };
        ComputedFields: never;
        Insert: {
          clickup_task_id: string;
          due_at?: string | null;
          list_id: string;
          name: string;
          sprint_id: number;
          start_at?: string | null;
          status: string;
          team?: string | null;
        };
        Update: {
          clickup_task_id?: string;
          due_at?: string | null;
          list_id?: string;
          name?: string;
          sprint_id?: number;
          start_at?: string | null;
          status?: string;
          team?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sprint_closure_tasks_sprint_id_fkey";
            columns: ["sprint_id"];
            isOneToOne: false;
            referencedRelation: "sprint_closures";
            referencedColumns: ["sprint_id"];
          },
        ];
      };
      sprint_closures: {
        Row: {
          closed_at: string;
          created_at: string;
          import_id: string;
          sprint_ends_on: string;
          sprint_id: number;
          sprint_starts_on: string;
        };
        ComputedFields: never;
        Insert: {
          closed_at: string;
          created_at?: string;
          import_id: string;
          sprint_ends_on: string;
          sprint_id: number;
          sprint_starts_on: string;
        };
        Update: {
          closed_at?: string;
          created_at?: string;
          import_id?: string;
          sprint_ends_on?: string;
          sprint_id?: number;
          sprint_starts_on?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sprint_closures_import_id_fkey";
            columns: ["import_id"];
            isOneToOne: false;
            referencedRelation: "import_log";
            referencedColumns: ["id"];
          },
        ];
      };
      sprint_start_plan_tasks: {
        Row: {
          clickup_task_id: string;
          first_due_date: string | null;
          list_id: string;
          name: string;
          sprint_id: number;
          team: string | null;
        };
        ComputedFields: never;
        Insert: {
          clickup_task_id: string;
          first_due_date?: string | null;
          list_id: string;
          name: string;
          sprint_id: number;
          team?: string | null;
        };
        Update: {
          clickup_task_id?: string;
          first_due_date?: string | null;
          list_id?: string;
          name?: string;
          sprint_id?: number;
          team?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sprint_start_plan_tasks_sprint_id_fkey";
            columns: ["sprint_id"];
            isOneToOne: false;
            referencedRelation: "sprint_start_plans";
            referencedColumns: ["sprint_id"];
          },
        ];
      };
      sprint_start_plans: {
        Row: {
          created_at: string;
          import_id: string;
          recorded_at: string;
          sprint_ends_on: string;
          sprint_id: number;
          sprint_starts_on: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          import_id: string;
          recorded_at: string;
          sprint_ends_on: string;
          sprint_id: number;
          sprint_starts_on: string;
        };
        Update: {
          created_at?: string;
          import_id?: string;
          recorded_at?: string;
          sprint_ends_on?: string;
          sprint_id?: number;
          sprint_starts_on?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sprint_start_plans_import_id_fkey";
            columns: ["import_id"];
            isOneToOne: false;
            referencedRelation: "import_log";
            referencedColumns: ["id"];
          },
        ];
      };
      task_blockers: {
        Row: {
          clickup_task_id: string;
          description: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          clickup_task_id: string;
          description?: string | null;
          updated_at?: string;
        };
        Update: {
          clickup_task_id?: string;
          description?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_blockers_clickup_task_id_fkey";
            columns: ["clickup_task_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["source_record_id"];
          },
        ];
      };
      task_changes: {
        Row: {
          changed_at: string;
          clickup_event_id: string | null;
          clickup_task_id: string;
          common_status: string | null;
          field: string;
          id: number;
          import_id: string | null;
          ingest_mode: string;
          list_id: string | null;
          new_status_id: string | null;
          new_value: Json | null;
          old_status_id: string | null;
          old_value: Json | null;
          recorded_at: string;
          sprint_list_id: string | null;
          team: string | null;
          time_precision: string;
        };
        ComputedFields: never;
        Insert: {
          changed_at: string;
          clickup_event_id?: string | null;
          clickup_task_id: string;
          common_status?: string | null;
          field: string;
          id?: never;
          import_id?: string | null;
          ingest_mode: string;
          list_id?: string | null;
          new_status_id?: string | null;
          new_value?: Json | null;
          old_status_id?: string | null;
          old_value?: Json | null;
          recorded_at?: string;
          sprint_list_id?: string | null;
          team?: string | null;
          time_precision: string;
        };
        Update: {
          changed_at?: string;
          clickup_event_id?: string | null;
          clickup_task_id?: string;
          common_status?: string | null;
          field?: string;
          id?: never;
          import_id?: string | null;
          ingest_mode?: string;
          list_id?: string | null;
          new_status_id?: string | null;
          new_value?: Json | null;
          old_status_id?: string | null;
          old_value?: Json | null;
          recorded_at?: string;
          sprint_list_id?: string | null;
          team?: string | null;
          time_precision?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_changes_import_id_fkey";
            columns: ["import_id"];
            isOneToOne: false;
            referencedRelation: "import_log";
            referencedColumns: ["id"];
          },
        ];
      };
      task_snapshots: {
        Row: {
          clickup_task_id: string;
          common_status: string | null;
          due_date: string | null;
          id: number;
          import_id: string;
          list_id: string;
          snapshot_at: string;
          sprint_list_id: string | null;
          status_id: string | null;
          status_name: string | null;
          team: string | null;
        };
        ComputedFields: never;
        Insert: {
          clickup_task_id: string;
          common_status?: string | null;
          due_date?: string | null;
          id?: never;
          import_id: string;
          list_id: string;
          snapshot_at: string;
          sprint_list_id?: string | null;
          status_id?: string | null;
          status_name?: string | null;
          team?: string | null;
        };
        Update: {
          clickup_task_id?: string;
          common_status?: string | null;
          due_date?: string | null;
          id?: never;
          import_id?: string;
          list_id?: string;
          snapshot_at?: string;
          sprint_list_id?: string | null;
          status_id?: string | null;
          status_name?: string | null;
          team?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "task_snapshots_import_id_fkey";
            columns: ["import_id"];
            isOneToOne: false;
            referencedRelation: "import_log";
            referencedColumns: ["id"];
          },
        ];
      };
      task_tags: {
        Row: {
          clickup_task_id: string;
          tag: string;
        };
        ComputedFields: never;
        Insert: {
          clickup_task_id: string;
          tag: string;
        };
        Update: {
          clickup_task_id?: string;
          tag?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_tags_clickup_task_id_fkey";
            columns: ["clickup_task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["source_record_id"];
          },
        ];
      };
      tasks: {
        Row: {
          archived: boolean;
          clickup_closed_at: string | null;
          clickup_created_at: string | null;
          clickup_done_at: string | null;
          common_status: string | null;
          description_markdown: string | null;
          due_at: string | null;
          due_date: string | null;
          is_active: boolean;
          last_seen_at: string;
          list_id: string;
          name: string;
          parent_task_id: string | null;
          priority: string | null;
          schema_version: string;
          source: string;
          source_record_id: string;
          source_updated_at: string;
          sprint_id: number | null;
          sprint_list_conflict: boolean;
          sprint_list_id: string | null;
          start_at: string | null;
          start_date: string | null;
          status_id: string | null;
          status_name: string | null;
          status_type: string | null;
          team: string | null;
          time_estimate_ms: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          archived?: boolean;
          clickup_closed_at?: string | null;
          clickup_created_at?: string | null;
          clickup_done_at?: string | null;
          common_status?: string | null;
          description_markdown?: string | null;
          due_at?: string | null;
          due_date?: string | null;
          is_active?: boolean;
          last_seen_at?: string;
          list_id: string;
          name: string;
          parent_task_id?: string | null;
          priority?: string | null;
          schema_version?: string;
          source?: string;
          source_record_id: string;
          source_updated_at: string;
          sprint_id?: number | null;
          sprint_list_conflict?: boolean;
          sprint_list_id?: string | null;
          start_at?: string | null;
          start_date?: string | null;
          status_id?: string | null;
          status_name?: string | null;
          status_type?: string | null;
          team?: string | null;
          time_estimate_ms?: number | null;
          updated_at?: string;
        };
        Update: {
          archived?: boolean;
          clickup_closed_at?: string | null;
          clickup_created_at?: string | null;
          clickup_done_at?: string | null;
          common_status?: string | null;
          description_markdown?: string | null;
          due_at?: string | null;
          due_date?: string | null;
          is_active?: boolean;
          last_seen_at?: string;
          list_id?: string;
          name?: string;
          parent_task_id?: string | null;
          priority?: string | null;
          schema_version?: string;
          source?: string;
          source_record_id?: string;
          source_updated_at?: string;
          sprint_id?: number | null;
          sprint_list_conflict?: boolean;
          sprint_list_id?: string | null;
          start_at?: string | null;
          start_date?: string | null;
          status_id?: string | null;
          status_name?: string | null;
          status_type?: string | null;
          team?: string | null;
          time_estimate_ms?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      unmatched_records: {
        Row: {
          field: string;
          first_seen_at: string;
          id: number;
          last_checked_at: string;
          reason: string;
          source: string;
          source_record_id: string;
          status: string;
          summary: string | null;
        };
        ComputedFields: never;
        Insert: {
          field: string;
          first_seen_at?: string;
          id?: never;
          last_checked_at?: string;
          reason: string;
          source: string;
          source_record_id: string;
          status?: string;
          summary?: string | null;
        };
        Update: {
          field?: string;
          first_seen_at?: string;
          id?: never;
          last_checked_at?: string;
          reason?: string;
          source?: string;
          source_record_id?: string;
          status?: string;
          summary?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      task_snapshot_runs: {
        Row: {
          clickup_task_id: string | null;
          common_status: string | null;
          due_date: string | null;
          id: number | null;
          import_id: string | null;
          import_result: string | null;
          import_started_at: string | null;
          list_id: string | null;
          snapshot_at: string | null;
          sprint_list_id: string | null;
          status_id: string | null;
          status_name: string | null;
          team: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "task_snapshots_import_id_fkey";
            columns: ["import_id"];
            isOneToOne: false;
            referencedRelation: "import_log";
            referencedColumns: ["id"];
          },
        ];
      };
      unmatched_records_list: {
        Row: {
          field: string | null;
          first_seen_at: string | null;
          id: number | null;
          last_checked_at: string | null;
          reason: string | null;
          source: string | null;
          source_record_id: string | null;
          status: string | null;
          summary: string | null;
        };
        ComputedFields: never;
        Insert: {
          field?: string | null;
          first_seen_at?: string | null;
          id?: number | null;
          last_checked_at?: string | null;
          reason?: string | null;
          source?: string | null;
          source_record_id?: string | null;
          status?: string | null;
          summary?: string | null;
        };
        Update: {
          field?: string | null;
          first_seen_at?: string | null;
          id?: number | null;
          last_checked_at?: string | null;
          reason?: string | null;
          source?: string | null;
          source_record_id?: string | null;
          status?: string | null;
          summary?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      assert_source_table: { Args: { p_table: unknown }; Returns: undefined };
      clickup_lock_acquire: { Args: { p_owner: string }; Returns: boolean };
      clickup_lock_release: { Args: { p_owner: string }; Returns: undefined };
      deactivate_source_records: {
        Args: { p_keys: Json; p_table: unknown };
        Returns: number;
      };
      gunluk_record_id: {
        Args: { p_program_day: string; p_user_id: string };
        Returns: string;
      };
      import_luma_registrations: {
        Args: {
          p_errors?: Json;
          p_event_id: number;
          p_luma_event_id: string | null;
          p_rejected?: number;
          p_rows: Json;
        };
        Returns: Json;
      };
      mark_unmatched_matched: {
        Args: { p_field: string; p_source: string; p_source_record_id: string };
        Returns: boolean;
      };
      match_list_team: {
        Args: { p_list_id: string };
        Returns: {
          reason: string;
          team: string;
        }[];
      };
      match_participant: {
        Args: {
          p_email?: string;
          p_full_name?: string;
          p_source: string;
          p_source_person_id: string;
          p_source_record_id?: string;
          p_summary?: string;
        };
        Returns: {
          matched_by: string;
          participant_id: string;
          reason: string;
        }[];
      };
      match_participant_by_name: {
        Args: {
          p_email?: string;
          p_full_name: string;
          p_source: string;
          p_source_person_id?: string;
        };
        Returns: {
          participant_id: string;
          reason: string;
        }[];
      };
      match_participants: {
        Args: { p_records: Json; p_source: string };
        Returns: {
          key: string;
          matched_by: string;
          participant_id: string;
          reason: string;
        }[];
      };
      match_sprint_list: {
        Args: { p_list_id: string };
        Returns: {
          reason: string;
          sprint_id: number;
        }[];
      };
      match_team: {
        Args: { p_participant_ids?: string[]; p_team_name?: string };
        Returns: {
          reason: string;
          squad_id: number;
          team: string;
        }[];
      };
      normalize_person_name: { Args: { p_name: string }; Returns: string };
      normalize_team_name: { Args: { p_name: string }; Returns: string };
      record_sprint_closures: {
        Args: { p_import_id: string };
        Returns: number;
      };
      record_sprint_start_plans: {
        Args: { p_import_id: string };
        Returns: number;
      };
      record_unmatched: {
        Args: {
          p_field: string;
          p_reason: string;
          p_source: string;
          p_source_record_id: string;
          p_summary?: string;
        };
        Returns: undefined;
      };
      rematch_unmatched_lists: {
        Args: Record<PropertyKey, never>;
        Returns: {
          r_error: string;
          r_kind: string;
          r_list_id: string;
          r_matched: boolean;
        }[];
      };
      resolve_task_sprint_id: {
        Args: {
          p_due_date: string;
          p_sprint_list_conflict: boolean;
          p_sprint_list_id: string;
        };
        Returns: number;
      };
      set_sprint_list_dates: {
        Args: { p_end: string; p_list_id: string; p_start: string };
        Returns: {
          reason: string;
          sprint_id: number;
        }[];
      };
      source_key: { Args: { p_table: unknown }; Returns: string[] };
      take_task_snapshot: {
        Args: { p_import_id: string; p_list_ids: string[] };
        Returns: {
          errors: Json;
          written: number;
        }[];
      };
      trigger_clickup_sync: { Args: { p_mode: string }; Returns: undefined };
      upsert_source_record: {
        Args: { p_row: Json; p_table: unknown };
        Returns: string;
      };
      upsert_source_records: {
        Args: { p_rows: Json; p_table: unknown };
        Returns: {
          inserted: number;
          reactivated: number;
          skipped: number;
          updated: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  ortak: {
    Tables: {
      apps: {
        Row: {
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          name: string;
        };
        Update: {
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      events: {
        Row: {
          ends_at: string | null;
          id: number;
          iteration_id: number | null;
          kind: string;
          sprint_id: number | null;
          starts_at: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          ends_at?: string | null;
          id?: never;
          iteration_id?: number | null;
          kind: string;
          sprint_id?: number | null;
          starts_at: string;
          title: string;
        };
        Update: {
          ends_at?: string | null;
          id?: never;
          iteration_id?: number | null;
          kind?: string;
          sprint_id?: number | null;
          starts_at?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_iteration_id_fkey";
            columns: ["iteration_id"];
            isOneToOne: false;
            referencedRelation: "iterations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_sprint_id_fkey";
            columns: ["sprint_id"];
            isOneToOne: false;
            referencedRelation: "sprints";
            referencedColumns: ["id"];
          },
        ];
      };
      iterations: {
        Row: {
          ends_on: string;
          id: number;
          name: string;
          starts_on: string;
        };
        ComputedFields: never;
        Insert: {
          ends_on: string;
          id?: never;
          name: string;
          starts_on: string;
        };
        Update: {
          ends_on?: string;
          id?: never;
          name?: string;
          starts_on?: string;
        };
        Relationships: [];
      };
      permissions: {
        Row: {
          action: string;
          app_id: string;
          id: number;
          resource: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          app_id: string;
          id?: never;
          resource: string;
        };
        Update: {
          action?: string;
          app_id?: string;
          id?: never;
          resource?: string;
        };
        Relationships: [
          {
            foreignKeyName: "permissions_app_id_fkey";
            columns: ["app_id"];
            isOneToOne: false;
            referencedRelation: "apps";
            referencedColumns: ["id"];
          },
        ];
      };
      role_permissions: {
        Row: {
          permission_id: number;
          role_id: number;
        };
        ComputedFields: never;
        Insert: {
          permission_id: number;
          role_id: number;
        };
        Update: {
          permission_id?: number;
          role_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey";
            columns: ["permission_id"];
            isOneToOne: false;
            referencedRelation: "permissions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
        ];
      };
      roles: {
        Row: {
          app_id: string;
          id: number;
          key: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          app_id: string;
          id?: never;
          key: string;
          name: string;
        };
        Update: {
          app_id?: string;
          id?: never;
          key?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "roles_app_id_fkey";
            columns: ["app_id"];
            isOneToOne: false;
            referencedRelation: "apps";
            referencedColumns: ["id"];
          },
        ];
      };
      sprints: {
        Row: {
          clickup_list_id: number | null;
          ends_on: string;
          id: number;
          iteration_id: number;
          name: string;
          starts_on: string;
        };
        ComputedFields: never;
        Insert: {
          clickup_list_id?: number | null;
          ends_on: string;
          id?: never;
          iteration_id: number;
          name: string;
          starts_on: string;
        };
        Update: {
          clickup_list_id?: number | null;
          ends_on?: string;
          id?: never;
          iteration_id?: number;
          name?: string;
          starts_on?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sprints_iteration_id_fkey";
            columns: ["iteration_id"];
            isOneToOne: false;
            referencedRelation: "iterations";
            referencedColumns: ["id"];
          },
        ];
      };
      squad_members: {
        Row: {
          joined_on: string;
          left_on: string | null;
          member_role: string;
          squad_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          joined_on?: string;
          left_on?: string | null;
          member_role: string;
          squad_id: number;
          user_id: string;
        };
        Update: {
          joined_on?: string;
          left_on?: string | null;
          member_role?: string;
          squad_id?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "squad_members_squad_id_fkey";
            columns: ["squad_id"];
            isOneToOne: false;
            referencedRelation: "squads";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "squad_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      squads: {
        Row: {
          app_id: string | null;
          id: number;
          key: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          app_id?: string | null;
          id?: never;
          key: string;
          name: string;
        };
        Update: {
          app_id?: string | null;
          id?: never;
          key?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "squads_app_id_fkey";
            columns: ["app_id"];
            isOneToOne: true;
            referencedRelation: "apps";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          expires_at: string | null;
          granted_at: string;
          granted_by: string | null;
          role_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          expires_at?: string | null;
          granted_at?: string;
          granted_by?: string | null;
          role_id: number;
          user_id: string;
        };
        Update: {
          expires_at?: string | null;
          granted_at?: string;
          granted_by?: string | null;
          role_id?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_roles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          email: string;
          id: string;
          is_active: boolean;
          is_active_changed_at: string | null;
          name: string;
          surname: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          email: string;
          id: string;
          is_active?: boolean;
          is_active_changed_at?: string | null;
          name: string;
          surname: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          is_active?: boolean;
          is_active_changed_at?: string | null;
          name?: string;
          surname?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_permission: {
        Args: { p_action: string; p_app: string; p_resource: string };
        Returns: boolean;
      };
      is_mentor_of: { Args: { p_user: string }; Returns: boolean };
      set_user_active: {
        Args: { p_active: boolean; p_user_id: string };
        Returns: {
          is_active: boolean;
          is_active_changed_at: string;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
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
  izleme: {
    Enums: {},
  },
  ortak: {
    Enums: {},
  },
} as const;
