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
      estatisticas_partida: {
        Row: {
          assistencias: number
          created_at: string
          defesas_dificeis: number
          faltas: number
          gols: number
          gols_sofridos: number
          id: string
          jogador_id: string
          km_percorridos: number
          partida_id: string
        }
        ComputedFields: never
        Insert: {
          assistencias?: number
          created_at?: string
          defesas_dificeis?: number
          faltas?: number
          gols?: number
          gols_sofridos?: number
          id?: string
          jogador_id: string
          km_percorridos?: number
          partida_id: string
        }
        Update: {
          assistencias?: number
          created_at?: string
          defesas_dificeis?: number
          faltas?: number
          gols?: number
          gols_sofridos?: number
          id?: string
          jogador_id?: string
          km_percorridos?: number
          partida_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "estatisticas_partida_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estatisticas_partida_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "totais_jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estatisticas_partida_partida_id_fkey"
            columns: ["partida_id"]
            isOneToOne: false
            referencedRelation: "partidas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estatisticas_partida_partida_id_fkey"
            columns: ["partida_id"]
            isOneToOne: false
            referencedRelation: "resumo_partidas"
            referencedColumns: ["id"]
          },
        ]
      }
      jogadores: {
        Row: {
          apelido: string | null
          ativo: boolean
          created_at: string
          foto_path: string | null
          foto_url: string | null
          id: string
          nome: string
          numero_camisa: number | null
          pe_preferido: string | null
          posicao: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          apelido?: string | null
          ativo?: boolean
          created_at?: string
          foto_path?: string | null
          foto_url?: string | null
          id?: string
          nome: string
          numero_camisa?: number | null
          pe_preferido?: string | null
          posicao: string
          user_id?: string | null
        }
        Update: {
          apelido?: string | null
          ativo?: boolean
          created_at?: string
          foto_path?: string | null
          foto_url?: string | null
          id?: string
          nome?: string
          numero_camisa?: number | null
          pe_preferido?: string | null
          posicao?: string
          user_id?: string | null
        }
        Relationships: []
      }
      jogadores_contatos: {
        Row: {
          created_at: string
          jogador_id: string
          telefone_whatsapp: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          jogador_id: string
          telefone_whatsapp: string
        }
        Update: {
          created_at?: string
          jogador_id?: string
          telefone_whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "jogadores_contatos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: true
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogadores_contatos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: true
            referencedRelation: "totais_jogadores"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          ano_referencia: number
          atualizado_por: string | null
          created_at: string
          data_pagamento: string | null
          id: string
          jogador_id: string
          numero_parcela: number
          status_pagamento: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano_referencia: number
          atualizado_por?: string | null
          created_at?: string
          data_pagamento?: string | null
          id?: string
          jogador_id: string
          numero_parcela: number
          status_pagamento?: string
          updated_at?: string
        }
        Update: {
          ano_referencia?: number
          atualizado_por?: string | null
          created_at?: string
          data_pagamento?: string | null
          id?: string
          jogador_id?: string
          numero_parcela?: number
          status_pagamento?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "totais_jogadores"
            referencedColumns: ["id"]
          },
        ]
      }
      partidas: {
        Row: {
          created_at: string
          data_partida: string
          descricao: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_partida: string
          descricao?: string | null
          id?: string
        }
        Update: {
          created_at?: string
          data_partida?: string
          descricao?: string | null
          id?: string
        }
        Relationships: []
      }
      perfis: {
        Row: {
          created_at: string
          id: string
          nivel_acesso: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nivel_acesso?: string
          nome?: string
        }
        Update: {
          created_at?: string
          id?: string
          nivel_acesso?: string
          nome?: string
        }
        Relationships: []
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
    }
    Views: {
      resumo_partidas: {
        Row: {
          assistencias: number | null
          created_at: string | null
          data_partida: string | null
          descricao: string | null
          gols: number | null
          id: string | null
          jogadores: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      totais_jogadores: {
        Row: {
          apelido: string | null
          assistencias: number | null
          ativo: boolean | null
          created_at: string | null
          defesas_dificeis: number | null
          faltas: number | null
          foto_path: string | null
          foto_url: string | null
          gols: number | null
          gols_sofridos: number | null
          id: string | null
          km_percorridos: number | null
          nome: string | null
          numero_camisa: number | null
          partidas: number | null
          pe_preferido: string | null
          posicao: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      abrir_periodo_financeiro: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      registrar_acesso: { Args: Record<PropertyKey, never>; Returns: boolean }
      salvar_partida: {
        Args: {
          _data_partida: string
          _descricao: string
          _estatisticas: Json
          _partida_id: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "visitante"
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
      app_role: ["admin", "visitante"],
    },
  },
} as const