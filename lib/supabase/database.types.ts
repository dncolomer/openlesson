/**
 * Auto-generated TypeScript schema types for the verification-only public schema
 * (26 tables, 5 functions) matching supabase/migrations/20261128120000_baseline.sql.
 *
 * Regenerate against a linked Supabase project with: npm run db:types
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      agent_api_keys: {
        Row: {
          id: string;
          user_id: string | null;
          key_hash: string;
          key_prefix: string;
          label: string | null;
          rate_limit: number | null;
          is_active: boolean | null;
          created_at: string | null;
          last_used_at: string | null;
          scopes: string[] | null;
          expires_at: string | null;
          organization_id: string | null;
          guest_user_id: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          key_hash: string;
          key_prefix: string;
          label?: string | null;
          rate_limit?: number | null;
          is_active?: boolean | null;
          created_at?: string | null;
          last_used_at?: string | null;
          scopes?: string[] | null;
          expires_at?: string | null;
          organization_id?: string | null;
          guest_user_id?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          key_hash?: string;
          key_prefix?: string;
          label?: string | null;
          rate_limit?: number | null;
          is_active?: boolean | null;
          created_at?: string | null;
          last_used_at?: string | null;
          scopes?: string[] | null;
          expires_at?: string | null;
          organization_id?: string | null;
          guest_user_id?: string | null;
        };
        Relationships: [];
      };
      embedding_models: {
        Row: {
          id: string;
          family: string;
          version: string;
          algorithm_id: string;
          dim: number;
          created_at: string;
        };
        Insert: {
          id: string;
          family: string;
          version: string;
          algorithm_id: string;
          dim: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          family?: string;
          version?: string;
          algorithm_id?: string;
          dim?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      embeddings_api_keys: {
        Row: {
          id: string;
          organization_id: string;
          key_hash: string;
          key_prefix: string;
          last_four: string;
          key_ciphertext: string;
          monthly_limit: number;
          period_start: string;
          period_used: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          key_hash: string;
          key_prefix?: string;
          last_four: string;
          key_ciphertext: string;
          monthly_limit?: number;
          period_start?: string;
          period_used?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          key_hash?: string;
          key_prefix?: string;
          last_four?: string;
          key_ciphertext?: string;
          monthly_limit?: number;
          period_start?: string;
          period_used?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      flow_links: {
        Row: {
          id: string;
          owner_user_id: string;
          flow_kind: string;
          flow_id: string;
          public_token: string;
          label: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_user_id: string;
          flow_kind: string;
          flow_id: string;
          public_token: string;
          label?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_user_id?: string;
          flow_kind?: string;
          flow_id?: string;
          public_token?: string;
          label?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      activity_editor_drafts: {
        Row: {
          id: string;
          token_hash: string;
          payload: Json;
          organization_id: string | null;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          token_hash: string;
          payload: Json;
          organization_id?: string | null;
          expires_at: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          token_hash?: string;
          payload?: Json;
          organization_id?: string | null;
          expires_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      interface_tokens: {
        Row: {
          id: string;
          kind: string;
          organization_id: string;
          protocol_id: string | null;
          protocol_setting_id: string | null;
          token_hash: string;
          expires_at: string;
          created_by_api_key_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          kind: string;
          organization_id: string;
          protocol_id?: string | null;
          protocol_setting_id?: string | null;
          token_hash: string;
          expires_at: string;
          created_by_api_key_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          kind?: string;
          organization_id?: string;
          protocol_id?: string | null;
          protocol_setting_id?: string | null;
          token_hash?: string;
          expires_at?: string;
          created_by_api_key_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      knowledge_regions: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          embedding_model_id: string;
          dim: number;
          centroid: Json;
          cohort_cohesion: number;
          mean_radius: number;
          cosine_threshold: number;
          subject_count: number;
          subjects: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          owner_user_id: string;
          family_embedding_model_id: string | null;
          verify_flow_id: string | null;
          organization_id: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          embedding_model_id?: string;
          dim?: number;
          centroid: Json;
          cohort_cohesion?: number;
          mean_radius?: number;
          cosine_threshold?: number;
          subject_count?: number;
          subjects?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          owner_user_id: string;
          family_embedding_model_id?: string | null;
          verify_flow_id?: string | null;
          organization_id?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          embedding_model_id?: string;
          dim?: number;
          centroid?: Json;
          cohort_cohesion?: number;
          mean_radius?: number;
          cosine_threshold?: number;
          subject_count?: number;
          subjects?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          owner_user_id?: string;
          family_embedding_model_id?: string | null;
          verify_flow_id?: string | null;
          organization_id?: string | null;
        };
        Relationships: [];
      };
      lti_context_regions: {
        Row: {
          platform_id: string;
          deployment_id: string;
          context_id: string;
          knowledge_region_id: string;
          created_at: string;
        };
        Insert: {
          platform_id: string;
          deployment_id: string;
          context_id: string;
          knowledge_region_id: string;
          created_at?: string;
        };
        Update: {
          platform_id?: string;
          deployment_id?: string;
          context_id?: string;
          knowledge_region_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      lti_launches: {
        Row: {
          id: string;
          platform_id: string;
          deployment_id: string;
          issuer: string;
          sub: string;
          context_id: string;
          flow_token: string | null;
          flow_kind: string | null;
          region_id: string | null;
          resource_link_id: string;
          ags_endpoint: Json | null;
          nrps_endpoint: Json | null;
          identity: string;
          instructor: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          platform_id: string;
          deployment_id?: string;
          issuer: string;
          sub: string;
          context_id?: string;
          flow_token?: string | null;
          flow_kind?: string | null;
          region_id?: string | null;
          resource_link_id?: string;
          ags_endpoint?: Json | null;
          nrps_endpoint?: Json | null;
          identity: string;
          instructor?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          platform_id?: string;
          deployment_id?: string;
          issuer?: string;
          sub?: string;
          context_id?: string;
          flow_token?: string | null;
          flow_kind?: string | null;
          region_id?: string | null;
          resource_link_id?: string;
          ags_endpoint?: Json | null;
          nrps_endpoint?: Json | null;
          identity?: string;
          instructor?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      lti_oidc_state: {
        Row: {
          state: string;
          nonce: string;
          platform_id: string;
          iss: string;
          client_id: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          state: string;
          nonce: string;
          platform_id: string;
          iss?: string;
          client_id?: string;
          expires_at: string;
          created_at?: string;
        };
        Update: {
          state?: string;
          nonce?: string;
          platform_id?: string;
          iss?: string;
          client_id?: string;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      lti_platforms: {
        Row: {
          id: string;
          organization_id: string;
          issuer: string;
          client_id: string;
          auth_login_url: string;
          auth_token_url: string;
          keyset_url: string;
          deployment_ids: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          issuer: string;
          client_id: string;
          auth_login_url: string;
          auth_token_url?: string;
          keyset_url: string;
          deployment_ids?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          issuer?: string;
          client_id?: string;
          auth_login_url?: string;
          auth_token_url?: string;
          keyset_url?: string;
          deployment_ids?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      lti_tool_keys: {
        Row: {
          kid: string;
          public_jwk: Json;
          private_jwk: Json;
          active: boolean;
          created_at: string;
        };
        Insert: {
          kid: string;
          public_jwk: Json;
          private_jwk: Json;
          active?: boolean;
          created_at?: string;
        };
        Update: {
          kid?: string;
          public_jwk?: Json;
          private_jwk?: Json;
          active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      mcp_oauth_authorization_codes: {
        Row: {
          id: string;
          code_hash: string;
          client_id: string;
          user_id: string;
          scopes: string[];
          resource: string;
          redirect_uri: string;
          code_challenge: string;
          code_challenge_method: string;
          expires_at: string;
          used_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code_hash: string;
          client_id: string;
          user_id: string;
          scopes: string[];
          resource: string;
          redirect_uri: string;
          code_challenge: string;
          code_challenge_method?: string;
          expires_at: string;
          used_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          code_hash?: string;
          client_id?: string;
          user_id?: string;
          scopes?: string[];
          resource?: string;
          redirect_uri?: string;
          code_challenge?: string;
          code_challenge_method?: string;
          expires_at?: string;
          used_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      mcp_oauth_clients: {
        Row: {
          id: string;
          client_id: string;
          client_name: string | null;
          redirect_uris: string[];
          grant_types: string[];
          token_endpoint_auth_method: string;
          client_secret_hash: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          client_name?: string | null;
          redirect_uris: string[];
          grant_types?: string[];
          token_endpoint_auth_method?: string;
          client_secret_hash?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          client_name?: string | null;
          redirect_uris?: string[];
          grant_types?: string[];
          token_endpoint_auth_method?: string;
          client_secret_hash?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      mcp_oauth_tokens: {
        Row: {
          id: string;
          access_token_hash: string;
          access_token_prefix: string;
          refresh_token_hash: string | null;
          client_id: string;
          user_id: string;
          scopes: string[];
          resource: string;
          expires_at: string;
          refresh_expires_at: string | null;
          revoked_at: string | null;
          rate_limit: number;
          created_at: string;
          last_used_at: string | null;
        };
        Insert: {
          id?: string;
          access_token_hash: string;
          access_token_prefix: string;
          refresh_token_hash?: string | null;
          client_id: string;
          user_id: string;
          scopes: string[];
          resource: string;
          expires_at: string;
          refresh_expires_at?: string | null;
          revoked_at?: string | null;
          rate_limit?: number;
          created_at?: string;
          last_used_at?: string | null;
        };
        Update: {
          id?: string;
          access_token_hash?: string;
          access_token_prefix?: string;
          refresh_token_hash?: string | null;
          client_id?: string;
          user_id?: string;
          scopes?: string[];
          resource?: string;
          expires_at?: string;
          refresh_expires_at?: string | null;
          revoked_at?: string | null;
          rate_limit?: number;
          created_at?: string;
          last_used_at?: string | null;
        };
        Relationships: [];
      };
      organization_guest_users: {
        Row: {
          id: string;
          organization_id: string | null;
          email: string;
          status: string;
          claimed_by_user_id: string | null;
          claimed_at: string | null;
          created_by_user_id: string | null;
          created_by_api_key_id: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string | null;
          email: string;
          status?: string;
          claimed_by_user_id?: string | null;
          claimed_at?: string | null;
          created_by_user_id?: string | null;
          created_by_api_key_id?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string | null;
          email?: string;
          status?: string;
          claimed_by_user_id?: string | null;
          claimed_at?: string | null;
          created_by_user_id?: string | null;
          created_by_api_key_id?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organization_invites: {
        Row: {
          id: string;
          organization_id: string;
          token: string;
          created_by: string | null;
          used_by: string | null;
          used_at: string | null;
          created_at: string | null;
          token_hash: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          token: string;
          created_by?: string | null;
          used_by?: string | null;
          used_at?: string | null;
          created_at?: string | null;
          token_hash?: string | null;
        };
        Update: {
          id?: string;
          organization_id?: string;
          token?: string;
          created_by?: string | null;
          used_by?: string | null;
          used_at?: string | null;
          created_at?: string | null;
          token_hash?: string | null;
        };
        Relationships: [];
      };
      organization_members: {
        Row: {
          user_id: string;
          organization_id: string;
          is_org_admin: boolean;
          created_at: string;
        };
        Insert: {
          user_id: string;
          organization_id: string;
          is_org_admin?: boolean;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          organization_id?: string;
          is_org_admin?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          metadata: Json | null;
          created_at: string | null;
          updated_at: string | null;
          kind: string;
          billing_email: string | null;
          archived_at: string | null;
          xai_api_key_id: string | null;
          xai_api_key_name: string | null;
          xai_api_key_ciphertext: string | null;
          xai_api_key_status: string;
          xai_api_key_error: string | null;
          xai_api_key_created_at: string | null;
          xai_collection_id: string | null;
          xai_collection_name: string | null;
          xai_collection_status: string;
          xai_collection_error: string | null;
          logo_url: string | null;
          custom_aesthetic_urls: string[];
          llm_backend: string;
          llm_provider: string | null;
          llm_base_url: string | null;
          llm_api_key_ciphertext: string | null;
          llm_api_key_last_four: string | null;
          llm_model: string | null;
          blob_backend: string;
          blob_provider: string | null;
          blob_base_url: string | null;
          blob_api_key_ciphertext: string | null;
          blob_api_key_last_four: string | null;
          sidebar_style: Json | null;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          metadata?: Json | null;
          created_at?: string | null;
          updated_at?: string | null;
          kind?: string;
          billing_email?: string | null;
          archived_at?: string | null;
          xai_api_key_id?: string | null;
          xai_api_key_name?: string | null;
          xai_api_key_ciphertext?: string | null;
          xai_api_key_status?: string;
          xai_api_key_error?: string | null;
          xai_api_key_created_at?: string | null;
          xai_collection_id?: string | null;
          xai_collection_name?: string | null;
          xai_collection_status?: string;
          xai_collection_error?: string | null;
          logo_url?: string | null;
          custom_aesthetic_urls?: string[];
          llm_backend?: string;
          llm_provider?: string | null;
          llm_base_url?: string | null;
          llm_api_key_ciphertext?: string | null;
          llm_api_key_last_four?: string | null;
          llm_model?: string | null;
          blob_backend?: string;
          blob_provider?: string | null;
          blob_base_url?: string | null;
          blob_api_key_ciphertext?: string | null;
          blob_api_key_last_four?: string | null;
          sidebar_style?: Json | null;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          metadata?: Json | null;
          created_at?: string | null;
          updated_at?: string | null;
          kind?: string;
          billing_email?: string | null;
          archived_at?: string | null;
          xai_api_key_id?: string | null;
          xai_api_key_name?: string | null;
          xai_api_key_ciphertext?: string | null;
          xai_api_key_status?: string;
          xai_api_key_error?: string | null;
          xai_api_key_created_at?: string | null;
          xai_collection_id?: string | null;
          xai_collection_name?: string | null;
          xai_collection_status?: string;
          xai_collection_error?: string | null;
          logo_url?: string | null;
          custom_aesthetic_urls?: string[];
          llm_backend?: string;
          llm_provider?: string | null;
          llm_base_url?: string | null;
          llm_api_key_ciphertext?: string | null;
          llm_api_key_last_four?: string | null;
          llm_model?: string | null;
          blob_backend?: string;
          blob_provider?: string | null;
          blob_base_url?: string | null;
          blob_api_key_ciphertext?: string | null;
          blob_api_key_last_four?: string | null;
          sidebar_style?: Json | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          username: string | null;
          metadata: Json | null;
          created_at: string | null;
          updated_at: string | null;
          is_admin: boolean | null;
          organization_id: string | null;
          is_org_admin: boolean | null;
        };
        Insert: {
          id: string;
          username?: string | null;
          metadata?: Json | null;
          created_at?: string | null;
          updated_at?: string | null;
          is_admin?: boolean | null;
          organization_id?: string | null;
          is_org_admin?: boolean | null;
        };
        Update: {
          id?: string;
          username?: string | null;
          metadata?: Json | null;
          created_at?: string | null;
          updated_at?: string | null;
          is_admin?: boolean | null;
          organization_id?: string | null;
          is_org_admin?: boolean | null;
        };
        Relationships: [];
      };
      proof_of_work: {
        Row: {
          id: string;
          session_id: string | null;
          proof_of_work_type: string;
          file_name: string;
          mime_type: string;
          file_size: number | null;
          xai_file_id: string | null;
          payload: Json | null;
          timestamp_ms: number;
          chunk_index: number;
          metadata: Json;
          tool_name: string | null;
          tool_action: string | null;
          device_name: string | null;
          sample_count: number | null;
          user_id: string | null;
          guest_user_id: string | null;
          organization_id: string | null;
          created_by_api_key_id: string | null;
          created_at: string;
          xai_collection_id: string | null;
          pow_model_version: string;
          pow_catalog_version: string;
          verify_flow_id: string | null;
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          proof_of_work_type: string;
          file_name?: string;
          mime_type?: string;
          file_size?: number | null;
          xai_file_id?: string | null;
          payload?: Json | null;
          timestamp_ms?: number;
          chunk_index?: number;
          metadata?: Json;
          tool_name?: string | null;
          tool_action?: string | null;
          device_name?: string | null;
          sample_count?: number | null;
          user_id?: string | null;
          guest_user_id?: string | null;
          organization_id?: string | null;
          created_by_api_key_id?: string | null;
          created_at?: string;
          xai_collection_id?: string | null;
          pow_model_version?: string;
          pow_catalog_version?: string;
          verify_flow_id?: string | null;
        };
        Update: {
          id?: string;
          session_id?: string | null;
          proof_of_work_type?: string;
          file_name?: string;
          mime_type?: string;
          file_size?: number | null;
          xai_file_id?: string | null;
          payload?: Json | null;
          timestamp_ms?: number;
          chunk_index?: number;
          metadata?: Json;
          tool_name?: string | null;
          tool_action?: string | null;
          device_name?: string | null;
          sample_count?: number | null;
          user_id?: string | null;
          guest_user_id?: string | null;
          organization_id?: string | null;
          created_by_api_key_id?: string | null;
          created_at?: string;
          xai_collection_id?: string | null;
          pow_model_version?: string;
          pow_catalog_version?: string;
          verify_flow_id?: string | null;
        };
        Relationships: [];
      };
      protocol_settings: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          style: Json;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          style?: Json;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          name?: string;
          style?: Json;
          is_default?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      region_simulation_jobs: {
        Row: {
          id: string;
          owner_user_id: string;
          region_id: string | null;
          product: string;
          status: string;
          family: string;
          follow_up_job_id: string | null;
          plan: Json;
          plan_cursor: number;
          checkpoint: Json | null;
          lease_owner: string | null;
          lease_until: string | null;
          progress: Json;
          result: Json | null;
          cost_usd: number;
          error: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_user_id: string;
          region_id?: string | null;
          product?: string;
          status?: string;
          family?: string;
          follow_up_job_id?: string | null;
          plan?: Json;
          plan_cursor?: number;
          checkpoint?: Json | null;
          lease_owner?: string | null;
          lease_until?: string | null;
          progress?: Json;
          result?: Json | null;
          cost_usd?: number;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_user_id?: string;
          region_id?: string | null;
          product?: string;
          status?: string;
          family?: string;
          follow_up_job_id?: string | null;
          plan?: Json;
          plan_cursor?: number;
          checkpoint?: Json | null;
          lease_owner?: string | null;
          lease_until?: string | null;
          progress?: Json;
          result?: Json | null;
          cost_usd?: number;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      session_embedding_vectors: {
        Row: {
          session_embedding_id: string;
          embedding_model_id: string;
          dim: number;
          vector: Json;
          created_at: string;
        };
        Insert: {
          session_embedding_id: string;
          embedding_model_id: string;
          dim: number;
          vector: Json;
          created_at?: string;
        };
        Update: {
          session_embedding_id?: string;
          embedding_model_id?: string;
          dim?: number;
          vector?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      knowledge_region_centroids: {
        Row: {
          knowledge_region_id: string;
          embedding_model_id: string;
          dim: number;
          centroid: Json;
          cohort_cohesion: number | null;
          mean_radius: number | null;
          cosine_threshold: number | null;
          subject_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          knowledge_region_id: string;
          embedding_model_id: string;
          dim: number;
          centroid: Json;
          cohort_cohesion?: number | null;
          mean_radius?: number | null;
          cosine_threshold?: number | null;
          subject_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          knowledge_region_id?: string;
          embedding_model_id?: string;
          dim?: number;
          centroid?: Json;
          cohort_cohesion?: number | null;
          mean_radius?: number | null;
          cosine_threshold?: number | null;
          subject_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      session_embedding_jobs: {
        Row: {
          id: string;
          owner_user_id: string | null;
          session_embedding_id: string;
          flow_id: string | null;
          run_id: string | null;
          region_id: string | null;
          embedding_model_id: string;
          status: string;
          catalog_problem_id: string | null;
          flow_snapshot: Json | null;
          region_snapshot: Json | null;
          session_raw: Json;
          problem_snapshot: Json | null;
          uncertainty_tree: Json | null;
          reference_embeddings_sent: Json | null;
          reference_embeddings_returned: Json | null;
          embed_request: Json | null;
          embed_response: Json | null;
          distance_request: Json | null;
          distance_response: Json | null;
          distance_status: string | null;
          error: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_user_id?: string | null;
          session_embedding_id: string;
          flow_id?: string | null;
          run_id?: string | null;
          region_id?: string | null;
          embedding_model_id: string;
          status?: string;
          catalog_problem_id?: string | null;
          flow_snapshot?: Json | null;
          region_snapshot?: Json | null;
          session_raw: Json;
          problem_snapshot?: Json | null;
          uncertainty_tree?: Json | null;
          reference_embeddings_sent?: Json | null;
          reference_embeddings_returned?: Json | null;
          embed_request?: Json | null;
          embed_response?: Json | null;
          distance_request?: Json | null;
          distance_response?: Json | null;
          distance_status?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_user_id?: string | null;
          session_embedding_id?: string;
          flow_id?: string | null;
          run_id?: string | null;
          region_id?: string | null;
          embedding_model_id?: string;
          status?: string;
          catalog_problem_id?: string | null;
          flow_snapshot?: Json | null;
          region_snapshot?: Json | null;
          session_raw?: Json;
          problem_snapshot?: Json | null;
          uncertainty_tree?: Json | null;
          reference_embeddings_sent?: Json | null;
          reference_embeddings_returned?: Json | null;
          embed_request?: Json | null;
          embed_response?: Json | null;
          distance_request?: Json | null;
          distance_response?: Json | null;
          distance_status?: string | null;
          error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      session_model_embeddings: {
        Row: {
          id: string;
          job_id: string | null;
          session_embedding_id: string | null;
          embedding_model_id: string;
          model_version: string | null;
          dim: number;
          vector: Json;
          taxonomies: Json | null;
          host_response: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id?: string | null;
          session_embedding_id?: string | null;
          embedding_model_id: string;
          model_version?: string | null;
          dim: number;
          vector: Json;
          taxonomies?: Json | null;
          host_response: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string | null;
          session_embedding_id?: string | null;
          embedding_model_id?: string;
          model_version?: string | null;
          dim?: number;
          vector?: Json;
          taxonomies?: Json | null;
          host_response?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      session_reference_distances: {
        Row: {
          id: string;
          job_id: string | null;
          session_embedding_id: string | null;
          embedding_model_id: string;
          catalog_problem_id: string;
          result: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id?: string | null;
          session_embedding_id?: string | null;
          embedding_model_id: string;
          catalog_problem_id: string;
          result: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          job_id?: string | null;
          session_embedding_id?: string | null;
          embedding_model_id?: string;
          catalog_problem_id?: string;
          result?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      session_embeddings: {
        Row: {
          id: string;
          flow_kind: string;
          flow_id: string | null;
          run_id: string | null;
          identity: string | null;
          source: string | null;
          embedding_model_id: string;
          dim: number;
          vector: Json;
          raw: Json;
          created_at: string;
          owner_user_id: string | null;
          session_id: string | null;
          channel_vectors: Json;
          link_label: string | null;
          study_code: string | null;
        };
        Insert: {
          id: string;
          flow_kind: string;
          flow_id?: string | null;
          run_id?: string | null;
          identity?: string | null;
          source?: string | null;
          embedding_model_id: string;
          dim: number;
          vector: Json;
          raw: Json;
          created_at?: string;
          owner_user_id?: string | null;
          session_id?: string | null;
          channel_vectors?: Json;
          link_label?: string | null;
          study_code?: string | null;
        };
        Update: {
          id?: string;
          flow_kind?: string;
          flow_id?: string | null;
          run_id?: string | null;
          identity?: string | null;
          source?: string | null;
          embedding_model_id?: string;
          dim?: number;
          vector?: Json;
          raw?: Json;
          created_at?: string;
          owner_user_id?: string | null;
          session_id?: string | null;
          channel_vectors?: Json;
          link_label?: string | null;
          study_code?: string | null;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          id: string;
          user_id: string;
          problem: string;
          status: string;
          duration_ms: number | null;
          metadata: Json | null;
          created_at: string | null;
          ended_at: string | null;
          agent_api_key_id: string | null;
          session_started_at: string | null;
          kind: string;
          result: Json | null;
          field_model: Json | null;
          verify_flow_id: string | null;
          identity: string | null;
          private_token_hash: string | null;
          guest_user_id: string | null;
          assigned_user_id: string | null;
          organization_id: string | null;
          public_token: string | null;
          access_mode: string | null;
          guest_link: Json;
        };
        Insert: {
          id?: string;
          user_id: string;
          problem: string;
          status?: string;
          duration_ms?: number | null;
          metadata?: Json | null;
          created_at?: string | null;
          ended_at?: string | null;
          agent_api_key_id?: string | null;
          session_started_at?: string | null;
          kind?: string;
          result?: Json | null;
          field_model?: Json | null;
          verify_flow_id?: string | null;
          identity?: string | null;
          private_token_hash?: string | null;
          guest_user_id?: string | null;
          assigned_user_id?: string | null;
          organization_id?: string | null;
          public_token?: string | null;
          access_mode?: string | null;
          guest_link?: Json;
        };
        Update: {
          id?: string;
          user_id?: string;
          problem?: string;
          status?: string;
          duration_ms?: number | null;
          metadata?: Json | null;
          created_at?: string | null;
          ended_at?: string | null;
          agent_api_key_id?: string | null;
          session_started_at?: string | null;
          kind?: string;
          result?: Json | null;
          field_model?: Json | null;
          verify_flow_id?: string | null;
          identity?: string | null;
          private_token_hash?: string | null;
          guest_user_id?: string | null;
          assigned_user_id?: string | null;
          organization_id?: string | null;
          public_token?: string | null;
          access_mode?: string | null;
          guest_link?: Json;
        };
        Relationships: [];
      };
      verify_flows: {
        Row: {
          id: string;
          topic: string;
          questions: Json;
          public_token: string;
          created_at: string;
          updated_at: string;
          duration_minutes: number;
          action_catalog: number;
          name: string | null;
          owner_user_id: string;
          archived_at: string | null;
          artifacts: Json;
          exact_problem_on_canvas: boolean;
          answers_model_seed: Json | null;
          commands: Json | null;
          enforced_channels: Json | null;
          opening_canvas_scene: Json | null;
          generate_problem_on_open: boolean;
          canvas_capture: Json | null;
          organization_id: string | null;
          protocol_setting_id: string | null;
          require_study_code: boolean;
          embeddings_problem_id: string | null;
        };
        Insert: {
          id?: string;
          topic: string;
          questions?: Json;
          public_token: string;
          created_at?: string;
          updated_at?: string;
          duration_minutes?: number;
          action_catalog?: number;
          name?: string | null;
          owner_user_id: string;
          archived_at?: string | null;
          artifacts?: Json;
          exact_problem_on_canvas?: boolean;
          answers_model_seed?: Json | null;
          commands?: Json | null;
          enforced_channels?: Json | null;
          opening_canvas_scene?: Json | null;
          generate_problem_on_open?: boolean;
          canvas_capture?: Json | null;
          organization_id?: string | null;
          protocol_setting_id?: string | null;
          require_study_code?: boolean;
          embeddings_problem_id?: string | null;
        };
        Update: {
          id?: string;
          topic?: string;
          questions?: Json;
          public_token?: string;
          created_at?: string;
          updated_at?: string;
          duration_minutes?: number;
          action_catalog?: number;
          name?: string | null;
          owner_user_id?: string;
          archived_at?: string | null;
          artifacts?: Json;
          exact_problem_on_canvas?: boolean;
          answers_model_seed?: Json | null;
          commands?: Json | null;
          enforced_channels?: Json | null;
          opening_canvas_scene?: Json | null;
          generate_problem_on_open?: boolean;
          canvas_capture?: Json | null;
          organization_id?: string | null;
          protocol_setting_id?: string | null;
          require_study_code?: boolean;
          embeddings_problem_id?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      accept_organization_invite: {
        Args: { invite_token: string; accepting_user_id: string };
        Returns: Json;
      };
      acquire_region_simulation_job_lease: {
        Args: { p_job_id: string; p_lease_owner: string; p_lease_ms?: number };
        Returns: Database["public"]["Tables"]["region_simulation_jobs"]["Row"][];
      };
      is_admin_user: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type PublicTableName = keyof Database["public"]["Tables"];
export type TableRow<T extends PublicTableName> = Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends PublicTableName> = Database["public"]["Tables"][T]["Insert"];
export type TableUpdate<T extends PublicTableName> = Database["public"]["Tables"][T]["Update"];
