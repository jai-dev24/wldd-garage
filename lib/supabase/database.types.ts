
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"deleted_at": string | null,"edited_at": string | null,"id": string,"parent_id": string | null,"tool_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"parent_id"?: string | null,"tool_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"parent_id"?: string | null,"tool_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "created_at": string,"id": number,"tool_id": string,"type": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"tool_id": string,"type": string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"tool_id"?: string,"type"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"flags": {
                  Row: {
                    "created_at": string,"id": string,"reason": string,"reporter_id": string,"resolved_at": string | null,"resolved_by": string | null,"tool_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"reason": string,"reporter_id": string,"resolved_at"?: string | null,"resolved_by"?: string | null,"tool_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reason"?: string,"reporter_id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"tool_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "flags_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flags_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flags_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "flags_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"comment_id": string | null,"created_at": string,"id": number,"kind": string,"read_at": string | null,"recipient_id": string,"request_id": string | null,"tool_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: never,"kind": string,"read_at"?: string | null,"recipient_id": string,"request_id"?: string | null,"tool_id"?: string | null
                  }
                  Update: {
                    "actor_id"?: string | null,"comment_id"?: string | null,"created_at"?: string,"id"?: never,"kind"?: string,"read_at"?: string | null,"recipient_id"?: string,"request_id"?: string | null,"tool_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"bio": string | null,"created_at": string,"deactivated_at": string | null,"deactivated_reason": string | null,"email": string,"id": string,"is_active": boolean,"is_admin": boolean,"name": string,"role": string | null,"slack_handle": string | null,"team": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"bio"?: string | null,"created_at"?: string,"deactivated_at"?: string | null,"deactivated_reason"?: string | null,"email": string,"id": string,"is_active"?: boolean,"is_admin"?: boolean,"name"?: string,"role"?: string | null,"slack_handle"?: string | null,"team"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"bio"?: string | null,"created_at"?: string,"deactivated_at"?: string | null,"deactivated_reason"?: string | null,"email"?: string,"id"?: string,"is_active"?: boolean,"is_admin"?: boolean,"name"?: string,"role"?: string | null,"slack_handle"?: string | null,"team"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"request_votes": {
                  Row: {
                    "created_at": string,"request_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"request_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"request_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_votes_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"requests": {
                  Row: {
                    "claimed_at": string | null,"claimed_by": string | null,"created_at": string,"description": string,"id": string,"linked_tool_id": string | null,"requested_by": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "claimed_at"?: string | null,"claimed_by"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"linked_tool_id"?: string | null,"requested_by": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "claimed_at"?: string | null,"claimed_by"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"linked_tool_id"?: string | null,"requested_by"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "requests_claimed_by_fkey"
      columns: ["claimed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "requests_linked_tool_id_fkey"
      columns: ["linked_tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "requests_linked_tool_id_fkey"
      columns: ["linked_tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"tool_builders": {
                  Row: {
                    "added_at": string,"profile_id": string,"tool_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"profile_id": string,"tool_id": string
                  }
                  Update: {
                    "added_at"?: string,"profile_id"?: string,"tool_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tool_builders_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_builders_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tool_builders_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    }
                  ]
                },"tools": {
                  Row: {
                    "access_notes": string | null,"category": string,"created_at": string,"demo_video_url": string | null,"description": string,"embed_html": string | null,"flow_file_path": string | null,"flow_text": string | null,"forked_from_id": string | null,"guide_files": NonNullable<Json>,"hidden_reason": string | null,"id": string,"is_hidden": boolean,"last_activity_at": string,"last_commit_at": string | null,"live_url": string | null,"name": string,"owner_id": string,"problem_solved": string | null,"readme_cache": string | null,"readme_fetched_at": string | null,"repo_stars": number | null,"repo_url": string | null,"screenshot_paths": (string)[],"search": unknown,"secret_warnings": NonNullable<Json>,"setup_steps": string | null,"slug": string,"status": string,"tagline": string,"tags": (string)[],"type": string,"updated_at": string,"useful_for": (string)[],"workflow_kind": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "access_notes"?: string | null,"category": string,"created_at"?: string,"demo_video_url"?: string | null,"description"?: string,"embed_html"?: string | null,"flow_file_path"?: string | null,"flow_text"?: string | null,"forked_from_id"?: string | null,"guide_files"?: NonNullable<Json>,"hidden_reason"?: string | null,"id"?: string,"is_hidden"?: boolean,"last_activity_at"?: string,"last_commit_at"?: string | null,"live_url"?: string | null,"name": string,"owner_id": string,"problem_solved"?: string | null,"readme_cache"?: string | null,"readme_fetched_at"?: string | null,"repo_stars"?: number | null,"repo_url"?: string | null,"screenshot_paths"?: (string)[],"search"?: never,"secret_warnings"?: NonNullable<Json>,"setup_steps"?: string | null,"slug": string,"status"?: string,"tagline"?: string,"tags"?: (string)[],"type": string,"updated_at"?: string,"useful_for"?: (string)[],"workflow_kind"?: string | null
                  }
                  Update: {
                    "access_notes"?: string | null,"category"?: string,"created_at"?: string,"demo_video_url"?: string | null,"description"?: string,"embed_html"?: string | null,"flow_file_path"?: string | null,"flow_text"?: string | null,"forked_from_id"?: string | null,"guide_files"?: NonNullable<Json>,"hidden_reason"?: string | null,"id"?: string,"is_hidden"?: boolean,"last_activity_at"?: string,"last_commit_at"?: string | null,"live_url"?: string | null,"name"?: string,"owner_id"?: string,"problem_solved"?: string | null,"readme_cache"?: string | null,"readme_fetched_at"?: string | null,"repo_stars"?: number | null,"repo_url"?: string | null,"screenshot_paths"?: (string)[],"search"?: never,"secret_warnings"?: NonNullable<Json>,"setup_steps"?: string | null,"slug"?: string,"status"?: string,"tagline"?: string,"tags"?: (string)[],"type"?: string,"updated_at"?: string,"useful_for"?: (string)[],"workflow_kind"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tools_forked_from_id_fkey"
      columns: ["forked_from_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tools_forked_from_id_fkey"
      columns: ["forked_from_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tools_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"upvotes": {
                  Row: {
                    "created_at": string,"tool_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"tool_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"tool_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "upvotes_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "upvotes_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "upvotes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_invites": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"invited_by": string | null,"make_admin": boolean,"name": string | null,"role": string | null,"team": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"invited_by"?: string | null,"make_admin"?: boolean,"name"?: string | null,"role"?: string | null,"team"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"invited_by"?: string | null,"make_admin"?: boolean,"name"?: string | null,"role"?: string | null,"team"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_invites_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"uses": {
                  Row: {
                    "created_at": string,"tool_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"tool_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"tool_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "uses_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tool_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "uses_tool_id_fkey"
      columns: ["tool_id"]
isOneToOne: false
      referencedRelation: "tools"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "uses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "tool_cards": {
                  Row: {
                    "category": string,"comment_count": number | null,"created_at": string,"id": string,"is_hidden": boolean,"last_activity_at": string,"last_commit_at": string | null,"live_url": string | null,"name": string,"opens_30d": number | null,"owner_avatar": string | null,"owner_id": string,"owner_name": string,"popularity": number | null,"repo_stars": number | null,"repo_url": string | null,"screenshot_paths": (string)[],"search": unknown,"slug": string,"status": string,"tagline": string,"tags": (string)[],"type": string,"updated_at": string,"upvote_count": number | null,"use_count": number | null,"views_7d": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "tools_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_delete_user":
{ Args: { "p_id": string,"p_transfer_to"?: string }; Returns: undefined
                           },
"admin_list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_url": string,"comments": number,"deactivated_reason": string,"email": string,"id": string,"is_active": boolean,"is_admin": boolean,"joined_at": string,"last_active_at": string,"last_sign_in_at": string,"name": string,"role": string,"team": string,"tools_built": number,"tools_used": number,"upvotes": number,"views_30d": number,"wishes": number
            }[]
                           },
"admin_set_user_active":
{ Args: { "p_active": boolean,"p_id": string,"p_reason"?: string }; Returns: undefined
                           },
"admin_update_user":
{ Args: { "p_id": string,"p_name": string,"p_role": string,"p_team": string }; Returns: undefined
                           },
"allowed_email_domain":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"assert_admin":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"can_see_tool":
{ Args: { "p_tool_id": string }; Returns: boolean
                           },
"claim_request":
{ Args: { "p_claim"?: boolean,"p_request_id": string }; Returns: undefined
                           },
"complete_request":
{ Args: { "p_request_id": string,"p_tool_id": string }; Returns: undefined
                           },
"immutable_array_to_string":
{ Args: { "arr": (string)[],"sep": string }; Returns: string
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_member":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_tool_builder":
{ Args: { "p_tool_id": string }; Returns: boolean
                           },
"is_tool_owner":
{ Args: { "p_tool_id": string }; Returns: boolean
                           },
"log_tool_event":
{ Args: { "p_tool_id": string,"p_type": string }; Returns: undefined
                           },
"notify":
{ Args: { "p_actor": string,"p_comment"?: string,"p_kind": string,"p_recipient": string,"p_request"?: string,"p_tool"?: string }; Returns: undefined
                           },
"resolve_flag":
{ Args: { "p_flag_id": string }; Returns: undefined
                           },
"search_tools":
{ Args: { "p_category"?: string,"p_limit"?: number,"p_status"?: string,"q"?: string }; Returns: {
              "category": string,
"comment_count": number | null,
"created_at": string,
"id": string,
"is_hidden": boolean,
"last_activity_at": string,
"last_commit_at": string | null,
"live_url": string | null,
"name": string,
"opens_30d": number | null,
"owner_avatar": string | null,
"owner_id": string,
"owner_name": string,
"popularity": number | null,
"repo_stars": number | null,
"repo_url": string | null,
"screenshot_paths": (string)[],
"search": unknown,
"slug": string,
"status": string,
"tagline": string,
"tags": (string)[],
"type": string,
"updated_at": string,
"upvote_count": number | null,
"use_count": number | null,
"views_7d": number | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "tool_cards"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_admin":
{ Args: { "p_is_admin": boolean,"p_profile_id": string }; Returns: undefined
                           },
"set_tool_hidden":
{ Args: { "p_hidden": boolean,"p_reason"?: string,"p_tool_id": string }; Returns: undefined
                           },
"tool_stats":
{ Args: Record<PropertyKey, never>; Returns: {
              "comment_count": number,"opens_30d": number,"tool_id": string,"upvote_count": number,"use_count": number,"views_7d": number
            }[]
                           },
"transfer_tool_ownership":
{ Args: { "p_new_owner": string,"p_tool_id": string }; Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
