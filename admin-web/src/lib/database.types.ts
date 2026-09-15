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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          created_at: string
          description: string
          icon: string
          id: string
          kind: Database["public"]["Enums"]["achievement_kind"]
          title: string
        }
        Insert: {
          created_at?: string
          description: string
          icon: string
          id?: string
          kind: Database["public"]["Enums"]["achievement_kind"]
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          icon?: string
          id?: string
          kind?: Database["public"]["Enums"]["achievement_kind"]
          title?: string
        }
        Relationships: []
      }
      answer_choices: {
        Row: {
          created_at: string
          id: string
          is_correct: boolean
          question_id: string
          sort_order: number
          text: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id: string
          sort_order?: number
          text: string
        }
        Update: {
          created_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          sort_order?: number
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "answer_choices_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answer_choices_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
        ]
      }
      app_notifications: {
        Row: {
          body: string
          created_at: string
          deep_link: string | null
          id: string
          is_read: boolean
          kind: Database["public"]["Enums"]["notification_kind"]
          title: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          deep_link?: string | null
          id?: string
          is_read?: boolean
          kind: Database["public"]["Enums"]["notification_kind"]
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          deep_link?: string | null
          id?: string
          is_read?: boolean
          kind?: Database["public"]["Enums"]["notification_kind"]
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      bookmarks: {
        Row: {
          course_id: string | null
          created_at: string
          id: string
          target_id: string
          target_type: Database["public"]["Enums"]["bookmark_target_type"]
          user_id: string
        }
        Insert: {
          course_id?: string | null
          created_at?: string
          id?: string
          target_id: string
          target_type: Database["public"]["Enums"]["bookmark_target_type"]
          user_id: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          id?: string
          target_id?: string
          target_type?: Database["public"]["Enums"]["bookmark_target_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_courses: {
        Row: {
          bundle_id: string
          course_id: string
        }
        Insert: {
          bundle_id: string
          course_id: string
        }
        Update: {
          bundle_id?: string
          course_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_courses_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "course_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_eligible_courses: {
        Row: {
          bundle_id: string
          course_id: string
        }
        Insert: {
          bundle_id: string
          course_id: string
        }
        Update: {
          bundle_id?: string
          course_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_eligible_courses_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "course_bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_eligible_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_purchase_courses: {
        Row: {
          bundle_purchase_id: string
          course_id: string
        }
        Insert: {
          bundle_purchase_id: string
          course_id: string
        }
        Update: {
          bundle_purchase_id?: string
          course_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_purchase_courses_bundle_purchase_id_fkey"
            columns: ["bundle_purchase_id"]
            isOneToOne: false
            referencedRelation: "bundle_purchases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_purchase_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_purchases: {
        Row: {
          bundle_id: string
          id: string
          purchased_at: string
          status: Database["public"]["Enums"]["purchase_status"]
          total_price_paid_etb: number
          total_price_paid_usd: number
          user_id: string
        }
        Insert: {
          bundle_id: string
          id?: string
          purchased_at?: string
          status?: Database["public"]["Enums"]["purchase_status"]
          total_price_paid_etb: number
          total_price_paid_usd: number
          user_id: string
        }
        Update: {
          bundle_id?: string
          id?: string
          purchased_at?: string
          status?: Database["public"]["Enums"]["purchase_status"]
          total_price_paid_etb?: number
          total_price_paid_usd?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_purchases_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "course_bundles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      certificates: {
        Row: {
          certificate_number: string
          course_id: string
          id: string
          instructor_id: string
          issued_at: string
          user_id: string
          verification_url: string
        }
        Insert: {
          certificate_number: string
          course_id: string
          id?: string
          instructor_id: string
          issued_at?: string
          user_id: string
          verification_url: string
        }
        Update: {
          certificate_number?: string
          course_id?: string
          id?: string
          instructor_id?: string
          issued_at?: string
          user_id?: string
          verification_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters: {
        Row: {
          course_id: string | null
          created_at: string
          id: string
          sort_order: number
          status: Database["public"]["Enums"]["chapter_status"]
          subject_id: string
          title: string
          updated_at: string
        }
        Insert: {
          course_id?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["chapter_status"]
          subject_id: string
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["chapter_status"]
          subject_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapters_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapters_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      course_bundles: {
        Row: {
          bundle_price_etb: number
          bundle_price_usd: number
          course_count: number
          created_at: string
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          mode: Database["public"]["Enums"]["bundle_mode"]
          starts_at: string
          title: string
        }
        Insert: {
          bundle_price_etb: number
          bundle_price_usd: number
          course_count: number
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          mode: Database["public"]["Enums"]["bundle_mode"]
          starts_at?: string
          title: string
        }
        Update: {
          bundle_price_etb?: number
          bundle_price_usd?: number
          course_count?: number
          created_at?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          mode?: Database["public"]["Enums"]["bundle_mode"]
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      course_exam_categories: {
        Row: {
          course_id: string
          exam_category_id: string
        }
        Insert: {
          course_id: string
          exam_category_id: string
        }
        Update: {
          course_id?: string
          exam_category_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_exam_categories_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_exam_categories_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          active_discount_id: string | null
          category_id: string
          created_at: string
          description: string
          id: string
          instructor_id: string
          language: Database["public"]["Enums"]["course_language"]
          learning_outcomes: string[]
          lesson_count: number
          level: Database["public"]["Enums"]["course_level"]
          price_etb: number
          price_usd: number
          rating: number
          rating_count: number
          requirements: string[]
          status: Database["public"]["Enums"]["course_status"]
          student_count: number
          subcategory_id: string | null
          subtitle: string
          tags: string[]
          thumbnail_url: string
          title: string
          total_duration_minutes: number
          updated_at: string
        }
        Insert: {
          active_discount_id?: string | null
          category_id: string
          created_at?: string
          description?: string
          id?: string
          instructor_id: string
          language?: Database["public"]["Enums"]["course_language"]
          learning_outcomes?: string[]
          lesson_count?: number
          level?: Database["public"]["Enums"]["course_level"]
          price_etb?: number
          price_usd?: number
          rating?: number
          rating_count?: number
          requirements?: string[]
          status?: Database["public"]["Enums"]["course_status"]
          student_count?: number
          subcategory_id?: string | null
          subtitle?: string
          tags?: string[]
          thumbnail_url?: string
          title: string
          total_duration_minutes?: number
          updated_at?: string
        }
        Update: {
          active_discount_id?: string | null
          category_id?: string
          created_at?: string
          description?: string
          id?: string
          instructor_id?: string
          language?: Database["public"]["Enums"]["course_language"]
          learning_outcomes?: string[]
          lesson_count?: number
          level?: Database["public"]["Enums"]["course_level"]
          price_etb?: number
          price_usd?: number
          rating?: number
          rating_count?: number
          requirements?: string[]
          status?: Database["public"]["Enums"]["course_status"]
          student_count?: number
          subcategory_id?: string | null
          subtitle?: string
          tags?: string[]
          thumbnail_url?: string
          title?: string
          total_duration_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_active_discount_id_fkey"
            columns: ["active_discount_id"]
            isOneToOne: false
            referencedRelation: "discounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_module_attempt_questions: {
        Row: {
          answered_choice_id: string | null
          custom_module_attempt_id: string
          is_correct: boolean | null
          question_id: string
          sort_order: number
        }
        Insert: {
          answered_choice_id?: string | null
          custom_module_attempt_id: string
          is_correct?: boolean | null
          question_id: string
          sort_order?: number
        }
        Update: {
          answered_choice_id?: string | null
          custom_module_attempt_id?: string
          is_correct?: boolean | null
          question_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_module_attempt_questions_answered_choice_id_fkey"
            columns: ["answered_choice_id"]
            isOneToOne: false
            referencedRelation: "answer_choices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_module_attempt_questions_custom_module_attempt_id_fkey"
            columns: ["custom_module_attempt_id"]
            isOneToOne: false
            referencedRelation: "custom_module_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_module_attempt_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_module_attempt_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_module_attempts: {
        Row: {
          completed_at: string | null
          correct_count: number
          created_at: string
          custom_module_id: string
          id: string
          score_percent: number
          started_at: string
          total_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          correct_count?: number
          created_at?: string
          custom_module_id: string
          id?: string
          score_percent?: number
          started_at?: string
          total_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          correct_count?: number
          created_at?: string
          custom_module_id?: string
          id?: string
          score_percent?: number
          started_at?: string
          total_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_module_attempts_custom_module_id_fkey"
            columns: ["custom_module_id"]
            isOneToOne: false
            referencedRelation: "custom_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_module_questions: {
        Row: {
          custom_module_id: string
          question_id: string
          sort_order: number
        }
        Insert: {
          custom_module_id: string
          question_id: string
          sort_order?: number
        }
        Update: {
          custom_module_id?: string
          question_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_module_questions_custom_module_id_fkey"
            columns: ["custom_module_id"]
            isOneToOne: false
            referencedRelation: "custom_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_module_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_module_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_modules: {
        Row: {
          created_at: string
          description: string | null
          filters: Json | null
          id: string
          last_attempted_at: string | null
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          filters?: Json | null
          id?: string
          last_attempted_at?: string | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          filters?: Json | null
          id?: string
          last_attempted_at?: string | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      discount_courses: {
        Row: {
          course_id: string
          discount_id: string
        }
        Insert: {
          course_id: string
          discount_id: string
        }
        Update: {
          course_id?: string
          discount_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discount_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_courses_discount_id_fkey"
            columns: ["discount_id"]
            isOneToOne: false
            referencedRelation: "discounts"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_tests: {
        Row: {
          discount_id: string
          test_id: string
        }
        Insert: {
          discount_id: string
          test_id: string
        }
        Update: {
          discount_id?: string
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discount_tests_discount_id_fkey"
            columns: ["discount_id"]
            isOneToOne: false
            referencedRelation: "discounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_tests_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      discounts: {
        Row: {
          created_at: string
          end_date: string
          fixed_value_etb: number | null
          fixed_value_usd: number | null
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["discount_kind"]
          percent_value: number | null
          start_date: string
          usage_count: number
          usage_limit: number | null
        }
        Insert: {
          created_at?: string
          end_date: string
          fixed_value_etb?: number | null
          fixed_value_usd?: number | null
          id?: string
          is_active?: boolean
          kind: Database["public"]["Enums"]["discount_kind"]
          percent_value?: number | null
          start_date: string
          usage_count?: number
          usage_limit?: number | null
        }
        Update: {
          created_at?: string
          end_date?: string
          fixed_value_etb?: number | null
          fixed_value_usd?: number | null
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["discount_kind"]
          percent_value?: number | null
          start_date?: string
          usage_count?: number
          usage_limit?: number | null
        }
        Relationships: []
      }
      download_records: {
        Row: {
          bytes_downloaded: number
          completed_at: string | null
          course_id: string
          failure_reason: string | null
          id: string
          queued_at: string
          status: Database["public"]["Enums"]["download_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["download_target_type"]
          total_bytes: number
          updated_at: string
          user_id: string
        }
        Insert: {
          bytes_downloaded?: number
          completed_at?: string | null
          course_id: string
          failure_reason?: string | null
          id?: string
          queued_at?: string
          status?: Database["public"]["Enums"]["download_status"]
          target_id: string
          target_type: Database["public"]["Enums"]["download_target_type"]
          total_bytes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bytes_downloaded?: number
          completed_at?: string | null
          course_id?: string
          failure_reason?: string | null
          id?: string
          queued_at?: string
          status?: Database["public"]["Enums"]["download_status"]
          target_id?: string
          target_type?: Database["public"]["Enums"]["download_target_type"]
          total_bytes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_records_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          course_id: string
          enrolled_at: string
          expires_at: string | null
          id: string
          purchase_id: string | null
          source: Database["public"]["Enums"]["enrollment_source"]
          status: Database["public"]["Enums"]["enrollment_status"]
          user_id: string
        }
        Insert: {
          course_id: string
          enrolled_at?: string
          expires_at?: string | null
          id?: string
          purchase_id?: string | null
          source?: Database["public"]["Enums"]["enrollment_source"]
          status?: Database["public"]["Enums"]["enrollment_status"]
          user_id: string
        }
        Update: {
          course_id?: string
          enrolled_at?: string
          expires_at?: string | null
          id?: string
          purchase_id?: string | null
          source?: Database["public"]["Enums"]["enrollment_source"]
          status?: Database["public"]["Enums"]["enrollment_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          institution: string | null
          name: string
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["exam_category_status"]
          updated_at: string
          year: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          institution?: string | null
          name: string
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["exam_category_status"]
          updated_at?: string
          year?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          institution?: string | null
          name?: string
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["exam_category_status"]
          updated_at?: string
          year?: number | null
        }
        Relationships: []
      }
      home_promotions: {
        Row: {
          discount_id: string | null
          end_date: string
          id: string
          image_url: string
          is_active: boolean
          priority: number
          start_date: string
          subtitle: string
          target_id: string | null
          target_type: Database["public"]["Enums"]["promotion_target_type"]
          title: string
          type: Database["public"]["Enums"]["home_promotion_type"]
        }
        Insert: {
          discount_id?: string | null
          end_date: string
          id?: string
          image_url: string
          is_active?: boolean
          priority?: number
          start_date: string
          subtitle?: string
          target_id?: string | null
          target_type?: Database["public"]["Enums"]["promotion_target_type"]
          title: string
          type: Database["public"]["Enums"]["home_promotion_type"]
        }
        Update: {
          discount_id?: string | null
          end_date?: string
          id?: string
          image_url?: string
          is_active?: boolean
          priority?: number
          start_date?: string
          subtitle?: string
          target_id?: string | null
          target_type?: Database["public"]["Enums"]["promotion_target_type"]
          title?: string
          type?: Database["public"]["Enums"]["home_promotion_type"]
        }
        Relationships: [
          {
            foreignKeyName: "home_promotions_discount_id_fkey"
            columns: ["discount_id"]
            isOneToOne: false
            referencedRelation: "discounts"
            referencedColumns: ["id"]
          },
        ]
      }
      home_questions_of_day: {
        Row: {
          ends_at: string
          id: string
          is_active: boolean
          question_id: string
          sort_order: number
          starts_at: string
        }
        Insert: {
          ends_at: string
          id?: string
          is_active?: boolean
          question_id: string
          sort_order?: number
          starts_at: string
        }
        Update: {
          ends_at?: string
          id?: string
          is_active?: boolean
          question_id?: string
          sort_order?: number
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_questions_of_day_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "home_questions_of_day_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
        ]
      }
      instructor_profiles: {
        Row: {
          bio: string
          created_at: string
          expertise: string[]
          id: string
          qualifications: string[]
          rating: number
          social_links: Json | null
          status: Database["public"]["Enums"]["instructor_status"]
          student_count: number
          updated_at: string
        }
        Insert: {
          bio?: string
          created_at?: string
          expertise?: string[]
          id: string
          qualifications?: string[]
          rating?: number
          social_links?: Json | null
          status?: Database["public"]["Enums"]["instructor_status"]
          student_count?: number
          updated_at?: string
        }
        Update: {
          bio?: string
          created_at?: string
          expertise?: string[]
          id?: string
          qualifications?: string[]
          rating?: number
          social_links?: Json | null
          status?: Database["public"]["Enums"]["instructor_status"]
          student_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "instructor_profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          course_id: string
          id: string
          last_position_seconds: number
          lesson_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          completed_at?: string | null
          course_id: string
          id?: string
          last_position_seconds?: number
          lesson_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          course_id?: string
          id?: string
          last_position_seconds?: number
          lesson_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          article_body: string | null
          course_id: string
          created_at: string
          duration_seconds: number
          id: string
          is_preview: boolean
          kind: Database["public"]["Enums"]["lesson_kind"]
          module_id: string
          quiz_id: string | null
          sort_order: number
          title: string
          updated_at: string
          video_source_id: string | null
        }
        Insert: {
          article_body?: string | null
          course_id: string
          created_at?: string
          duration_seconds?: number
          id?: string
          is_preview?: boolean
          kind?: Database["public"]["Enums"]["lesson_kind"]
          module_id: string
          quiz_id?: string | null
          sort_order?: number
          title: string
          updated_at?: string
          video_source_id?: string | null
        }
        Update: {
          article_body?: string | null
          course_id?: string
          created_at?: string
          duration_seconds?: number
          id?: string
          is_preview?: boolean
          kind?: Database["public"]["Enums"]["lesson_kind"]
          module_id?: string
          quiz_id?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          video_source_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_video_source_id_fkey"
            columns: ["video_source_id"]
            isOneToOne: false
            referencedRelation: "video_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      modules: {
        Row: {
          course_id: string
          created_at: string
          id: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          body: string
          course_id: string
          created_at: string
          id: string
          lesson_id: string
          module_id: string
          timestamp_seconds: number
          updated_at: string
          user_id: string
        }
        Insert: {
          body: string
          course_id: string
          created_at?: string
          id?: string
          lesson_id: string
          module_id: string
          timestamp_seconds?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          course_id?: string
          created_at?: string
          id?: string
          lesson_id?: string
          module_id?: string
          timestamp_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          languages: string[] | null
          level: number
          onboarding_completed_at: string | null
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          streak_days: number
          updated_at: string
          xp: number
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          languages?: string[] | null
          level?: number
          onboarding_completed_at?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          streak_days?: number
          updated_at?: string
          xp?: number
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          languages?: string[] | null
          level?: number
          onboarding_completed_at?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          streak_days?: number
          updated_at?: string
          xp?: number
        }
        Relationships: []
      }
      purchases: {
        Row: {
          id: string
          item_id: string
          item_type: Database["public"]["Enums"]["purchasable_item_type"]
          price_etb_at_purchase: number
          price_usd_at_purchase: number
          purchased_at: string
          source: string
          status: Database["public"]["Enums"]["purchase_status"]
          user_id: string
        }
        Insert: {
          id?: string
          item_id: string
          item_type: Database["public"]["Enums"]["purchasable_item_type"]
          price_etb_at_purchase: number
          price_usd_at_purchase: number
          purchased_at?: string
          source?: string
          status?: Database["public"]["Enums"]["purchase_status"]
          user_id: string
        }
        Update: {
          id?: string
          item_id?: string
          item_type?: Database["public"]["Enums"]["purchasable_item_type"]
          price_etb_at_purchase?: number
          price_usd_at_purchase?: number
          purchased_at?: string
          source?: string
          status?: Database["public"]["Enums"]["purchase_status"]
          user_id?: string
        }
        Relationships: []
      }
      qbank_attempt_questions: {
        Row: {
          answered_choice_id: string | null
          is_correct: boolean | null
          qbank_attempt_id: string
          question_id: string
          sort_order: number
        }
        Insert: {
          answered_choice_id?: string | null
          is_correct?: boolean | null
          qbank_attempt_id: string
          question_id: string
          sort_order?: number
        }
        Update: {
          answered_choice_id?: string | null
          is_correct?: boolean | null
          qbank_attempt_id?: string
          question_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "qbank_attempt_questions_answered_choice_id_fkey"
            columns: ["answered_choice_id"]
            isOneToOne: false
            referencedRelation: "answer_choices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbank_attempt_questions_qbank_attempt_id_fkey"
            columns: ["qbank_attempt_id"]
            isOneToOne: false
            referencedRelation: "qbank_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbank_attempt_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qbank_attempt_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
        ]
      }
      qbank_attempts: {
        Row: {
          completed_at: string | null
          correct_count: number
          created_at: string
          id: string
          score_percent: number
          started_at: string
          total_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          correct_count?: number
          created_at?: string
          id?: string
          score_percent?: number
          started_at?: string
          total_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          correct_count?: number
          created_at?: string
          id?: string
          score_percent?: number
          started_at?: string
          total_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      qbank_product_purchases: {
        Row: {
          id: string
          price_etb_at_purchase: number
          price_usd_at_purchase: number
          purchased_at: string
          qbank_product_id: string
          status: Database["public"]["Enums"]["purchase_status"]
          user_id: string
        }
        Insert: {
          id?: string
          price_etb_at_purchase: number
          price_usd_at_purchase: number
          purchased_at?: string
          qbank_product_id: string
          status?: Database["public"]["Enums"]["purchase_status"]
          user_id: string
        }
        Update: {
          id?: string
          price_etb_at_purchase?: number
          price_usd_at_purchase?: number
          purchased_at?: string
          qbank_product_id?: string
          status?: Database["public"]["Enums"]["purchase_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "qbank_product_purchases_qbank_product_id_fkey"
            columns: ["qbank_product_id"]
            isOneToOne: false
            referencedRelation: "qbank_products"
            referencedColumns: ["id"]
          },
        ]
      }
      qbank_products: {
        Row: {
          chapter_ids: string[]
          created_at: string
          description: string | null
          difficulty: Database["public"]["Enums"]["question_difficulty"] | null
          exam_category_id: string | null
          id: string
          is_active: boolean
          price_etb: number
          price_usd: number
          session_question_count: number
          subject_ids: string[]
          title: string
          topic_ids: string[]
          updated_at: string
        }
        Insert: {
          chapter_ids?: string[]
          created_at?: string
          description?: string | null
          difficulty?: Database["public"]["Enums"]["question_difficulty"] | null
          exam_category_id?: string | null
          id?: string
          is_active?: boolean
          price_etb?: number
          price_usd?: number
          session_question_count?: number
          subject_ids?: string[]
          title: string
          topic_ids?: string[]
          updated_at?: string
        }
        Update: {
          chapter_ids?: string[]
          created_at?: string
          description?: string | null
          difficulty?: Database["public"]["Enums"]["question_difficulty"] | null
          exam_category_id?: string | null
          id?: string
          is_active?: boolean
          price_etb?: number
          price_usd?: number
          session_question_count?: number
          subject_ids?: string[]
          title?: string
          topic_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qbank_products_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      question_exam_categories: {
        Row: {
          exam_category_id: string
          question_id: string
        }
        Insert: {
          exam_category_id: string
          question_id: string
        }
        Update: {
          exam_category_id?: string
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_exam_categories_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_exam_categories_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_exam_categories_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
        ]
      }
      question_of_day_attempts: {
        Row: {
          answered_at: string
          id: string
          is_correct: boolean
          question_id: string
          question_of_day_id: string
          selected_choice_id: string
          user_id: string
        }
        Insert: {
          answered_at?: string
          id?: string
          is_correct: boolean
          question_id: string
          question_of_day_id: string
          selected_choice_id: string
          user_id: string
        }
        Update: {
          answered_at?: string
          id?: string
          is_correct?: boolean
          question_id?: string
          question_of_day_id?: string
          selected_choice_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_of_day_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_of_day_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_of_day_attempts_question_of_day_id_fkey"
            columns: ["question_of_day_id"]
            isOneToOne: false
            referencedRelation: "home_questions_of_day"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_of_day_attempts_selected_choice_id_fkey"
            columns: ["selected_choice_id"]
            isOneToOne: false
            referencedRelation: "answer_choices"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          chapter_id: string | null
          correct_answer_id: string | null
          course_id: string | null
          created_at: string
          difficulty: Database["public"]["Enums"]["question_difficulty"] | null
          explanation: string
          id: string
          image_url: string | null
          prompt: string
          question_type: Database["public"]["Enums"]["question_type"] | null
          quiz_id: string | null
          sort_order: number | null
          source: string | null
          subject_id: string | null
          tags: string[]
          topic_id: string | null
          updated_at: string
        }
        Insert: {
          chapter_id?: string | null
          correct_answer_id?: string | null
          course_id?: string | null
          created_at?: string
          difficulty?: Database["public"]["Enums"]["question_difficulty"] | null
          explanation?: string
          id?: string
          image_url?: string | null
          prompt: string
          question_type?: Database["public"]["Enums"]["question_type"] | null
          quiz_id?: string | null
          sort_order?: number | null
          source?: string | null
          subject_id?: string | null
          tags?: string[]
          topic_id?: string | null
          updated_at?: string
        }
        Update: {
          chapter_id?: string | null
          correct_answer_id?: string | null
          course_id?: string | null
          created_at?: string
          difficulty?: Database["public"]["Enums"]["question_difficulty"] | null
          explanation?: string
          id?: string
          image_url?: string | null
          prompt?: string
          question_type?: Database["public"]["Enums"]["question_type"] | null
          quiz_id?: string | null
          sort_order?: number | null
          source?: string | null
          subject_id?: string | null
          tags?: string[]
          topic_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answered: Json
          completed_at: string | null
          correct_count: number
          id: string
          quiz_id: string
          score_percent: number
          started_at: string
          total_count: number
          user_id: string
        }
        Insert: {
          answered?: Json
          completed_at?: string | null
          correct_count?: number
          id?: string
          quiz_id: string
          score_percent?: number
          started_at?: string
          total_count?: number
          user_id: string
        }
        Update: {
          answered?: Json
          completed_at?: string | null
          correct_count?: number
          id?: string
          quiz_id?: string
          score_percent?: number
          started_at?: string
          total_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          question_id: string
          quiz_id: string
          sort_order: number
        }
        Insert: {
          question_id: string
          quiz_id: string
          sort_order?: number
        }
        Update: {
          question_id?: string
          quiz_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          course_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["quiz_kind"]
          lesson_id: string | null
          module_id: string | null
          passing_score_percent: number
          scope: Database["public"]["Enums"]["quiz_scope"]
          time_limit_seconds: number | null
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["quiz_kind"]
          lesson_id?: string | null
          module_id?: string | null
          passing_score_percent?: number
          scope: Database["public"]["Enums"]["quiz_scope"]
          time_limit_seconds?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["quiz_kind"]
          lesson_id?: string | null
          module_id?: string | null
          passing_score_percent?: number
          scope?: Database["public"]["Enums"]["quiz_scope"]
          time_limit_seconds?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quizzes_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quizzes_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "modules"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          created_at: string
          file_size_bytes: number | null
          id: string
          kind: Database["public"]["Enums"]["resource_kind"]
          lesson_id: string
          sort_order: number
          title: string
          updated_at: string
          uri: string
        }
        Insert: {
          created_at?: string
          file_size_bytes?: number | null
          id?: string
          kind: Database["public"]["Enums"]["resource_kind"]
          lesson_id: string
          sort_order?: number
          title: string
          updated_at?: string
          uri: string
        }
        Update: {
          created_at?: string
          file_size_bytes?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["resource_kind"]
          lesson_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
          uri?: string
        }
        Relationships: [
          {
            foreignKeyName: "resources_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          body: string
          course_id: string
          created_at: string
          id: string
          is_verified_enrollment: boolean
          rating: number
          user_id: string
        }
        Insert: {
          body?: string
          course_id: string
          created_at?: string
          id?: string
          is_verified_enrollment?: boolean
          rating: number
          user_id: string
        }
        Update: {
          body?: string
          course_id?: string
          created_at?: string
          id?: string
          is_verified_enrollment?: boolean
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      subcategories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          active_discount_id: string | null
          category_id: string
          course_id: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
          price_etb: number
          price_usd: number
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["subject_status"]
          topic_count: number
          updated_at: string
        }
        Insert: {
          active_discount_id?: string | null
          category_id: string
          course_id?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
          price_etb?: number
          price_usd?: number
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["subject_status"]
          topic_count?: number
          updated_at?: string
        }
        Update: {
          active_discount_id?: string | null
          category_id?: string
          course_id?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
          price_etb?: number
          price_usd?: number
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["subject_status"]
          topic_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_active_discount_id_fkey"
            columns: ["active_discount_id"]
            isOneToOne: false
            referencedRelation: "discounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      test_attempts: {
        Row: {
          answered: Json
          completed_at: string | null
          correct_count: number
          created_at: string
          duration_seconds: number | null
          exam_category_id: string
          id: string
          score_percent: number
          started_at: string
          status: Database["public"]["Enums"]["test_attempt_status"]
          test_id: string
          total_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          answered?: Json
          completed_at?: string | null
          correct_count?: number
          created_at?: string
          duration_seconds?: number | null
          exam_category_id: string
          id?: string
          score_percent?: number
          started_at?: string
          status?: Database["public"]["Enums"]["test_attempt_status"]
          test_id: string
          total_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          answered?: Json
          completed_at?: string | null
          correct_count?: number
          created_at?: string
          duration_seconds?: number | null
          exam_category_id?: string
          id?: string
          score_percent?: number
          started_at?: string
          status?: Database["public"]["Enums"]["test_attempt_status"]
          test_id?: string
          total_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_attempts_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_attempts_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      test_questions: {
        Row: {
          question_id: string
          sort_order: number
          test_id: string
        }
        Insert: {
          question_id: string
          sort_order?: number
          test_id: string
        }
        Update: {
          question_id?: string
          sort_order?: number
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_questions_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      tests: {
        Row: {
          active_discount_id: string | null
          created_at: string
          description: string | null
          duration_seconds: number
          exam_category_id: string
          id: string
          institution: string | null
          passing_score_percent: number | null
          price_etb: number
          price_usd: number
          scheduled_end_at: string | null
          scheduled_start_at: string | null
          status: Database["public"]["Enums"]["test_status"]
          title: string
          type: Database["public"]["Enums"]["test_type"]
          updated_at: string
          year: number | null
        }
        Insert: {
          active_discount_id?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number
          exam_category_id: string
          id?: string
          institution?: string | null
          passing_score_percent?: number | null
          price_etb?: number
          price_usd?: number
          scheduled_end_at?: string | null
          scheduled_start_at?: string | null
          status?: Database["public"]["Enums"]["test_status"]
          title: string
          type?: Database["public"]["Enums"]["test_type"]
          updated_at?: string
          year?: number | null
        }
        Update: {
          active_discount_id?: string | null
          created_at?: string
          description?: string | null
          duration_seconds?: number
          exam_category_id?: string
          id?: string
          institution?: string | null
          passing_score_percent?: number | null
          price_etb?: number
          price_usd?: number
          scheduled_end_at?: string | null
          scheduled_start_at?: string | null
          status?: Database["public"]["Enums"]["test_status"]
          title?: string
          type?: Database["public"]["Enums"]["test_type"]
          updated_at?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tests_active_discount_id_fkey"
            columns: ["active_discount_id"]
            isOneToOne: false
            referencedRelation: "discounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tests_exam_category_id_fkey"
            columns: ["exam_category_id"]
            isOneToOne: false
            referencedRelation: "exam_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          id: string
          last_position_seconds: number
          topic_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          completed_at?: string | null
          id?: string
          last_position_seconds?: number
          topic_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          id?: string
          last_position_seconds?: number
          topic_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_progress_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_questions: {
        Row: {
          question_id: string
          sort_order: number
          topic_id: string
        }
        Insert: {
          question_id: string
          sort_order?: number
          topic_id: string
        }
        Update: {
          question_id?: string
          sort_order?: number
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions_with_bookmark"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_resources: {
        Row: {
          resource_id: string
          sort_order: number
          topic_id: string
        }
        Insert: {
          resource_id: string
          sort_order?: number
          topic_id: string
        }
        Update: {
          resource_id?: string
          sort_order?: number
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_resources_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_resources_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topics: {
        Row: {
          article_body: string | null
          chapter_id: string
          course_id: string | null
          created_at: string
          duration_seconds: number
          id: string
          is_preview: boolean
          kind: Database["public"]["Enums"]["topic_kind"]
          lesson_id: string | null
          sort_order: number
          subject_id: string
          title: string
          updated_at: string
          video_source_id: string | null
        }
        Insert: {
          article_body?: string | null
          chapter_id: string
          course_id?: string | null
          created_at?: string
          duration_seconds?: number
          id?: string
          is_preview?: boolean
          kind?: Database["public"]["Enums"]["topic_kind"]
          lesson_id?: string | null
          sort_order?: number
          subject_id: string
          title: string
          updated_at?: string
          video_source_id?: string | null
        }
        Update: {
          article_body?: string | null
          chapter_id?: string
          course_id?: string | null
          created_at?: string
          duration_seconds?: number
          id?: string
          is_preview?: boolean
          kind?: Database["public"]["Enums"]["topic_kind"]
          lesson_id?: string | null
          sort_order?: number
          subject_id?: string
          title?: string
          updated_at?: string
          video_source_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "topics_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_video_source_id_fkey"
            columns: ["video_source_id"]
            isOneToOne: false
            referencedRelation: "video_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          earned_at: string
          id: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      video_sources: {
        Row: {
          captions_available: boolean
          created_at: string
          duration_seconds: number
          id: string
          poster_url: string | null
          provider: Database["public"]["Enums"]["video_provider"]
          provider_ref: string
          updated_at: string
        }
        Insert: {
          captions_available?: boolean
          created_at?: string
          duration_seconds?: number
          id?: string
          poster_url?: string | null
          provider?: Database["public"]["Enums"]["video_provider"]
          provider_ref: string
          updated_at?: string
        }
        Update: {
          captions_available?: boolean
          created_at?: string
          duration_seconds?: number
          id?: string
          poster_url?: string | null
          provider?: Database["public"]["Enums"]["video_provider"]
          provider_ref?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      course_progress_summary: {
        Row: {
          completed_lesson_count: number | null
          course_id: string | null
          estimated_remaining_minutes: number | null
          last_lesson_id: string | null
          percent_complete: number | null
          total_lesson_count: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["last_lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      download_storage_usage_by_course: {
        Row: {
          course_id: string | null
          used_bytes: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "download_records_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      download_storage_usage_totals: {
        Row: {
          completed_count: number | null
          used_bytes: number | null
          user_id: string | null
        }
        Relationships: []
      }
      questions_with_bookmark: {
        Row: {
          chapter_id: string | null
          correct_answer_id: string | null
          course_id: string | null
          created_at: string | null
          difficulty: Database["public"]["Enums"]["question_difficulty"] | null
          explanation: string | null
          id: string | null
          image_url: string | null
          is_bookmarked: boolean | null
          prompt: string | null
          question_type: Database["public"]["Enums"]["question_type"] | null
          quiz_id: string | null
          sort_order: number | null
          source: string | null
          subject_id: string | null
          tags: string[] | null
          topic_id: string | null
          updated_at: string | null
        }
        Insert: {
          chapter_id?: string | null
          correct_answer_id?: string | null
          course_id?: string | null
          created_at?: string | null
          difficulty?: Database["public"]["Enums"]["question_difficulty"] | null
          explanation?: string | null
          id?: string | null
          image_url?: string | null
          is_bookmarked?: never
          prompt?: string | null
          question_type?: Database["public"]["Enums"]["question_type"] | null
          quiz_id?: string | null
          sort_order?: number | null
          source?: string | null
          subject_id?: string | null
          tags?: string[] | null
          topic_id?: string | null
          updated_at?: string | null
        }
        Update: {
          chapter_id?: string | null
          correct_answer_id?: string | null
          course_id?: string | null
          created_at?: string | null
          difficulty?: Database["public"]["Enums"]["question_difficulty"] | null
          explanation?: string | null
          id?: string | null
          image_url?: string | null
          is_bookmarked?: never
          prompt?: string | null
          question_type?: Database["public"]["Enums"]["question_type"] | null
          quiz_id?: string | null
          sort_order?: number | null
          source?: string | null
          subject_id?: string | null
          tags?: string[] | null
          topic_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activity_dates: {
        Row: {
          activity_at: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      enroll_free_course: {
        Args: { target_course_id: string }
        Returns: {
          course_id: string
          enrolled_at: string
          expires_at: string | null
          id: string
          purchase_id: string | null
          source: Database["public"]["Enums"]["enrollment_source"]
          status: Database["public"]["Enums"]["enrollment_status"]
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "enrollments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_qbank_session_questions: {
        Args: { session_size?: number; target_product_id: string }
        Returns: {
          chapter_id: string | null
          correct_answer_id: string | null
          course_id: string | null
          created_at: string
          difficulty: Database["public"]["Enums"]["question_difficulty"] | null
          explanation: string
          id: string
          image_url: string | null
          prompt: string
          question_type: Database["public"]["Enums"]["question_type"] | null
          quiz_id: string | null
          sort_order: number | null
          source: string | null
          subject_id: string | null
          tags: string[]
          topic_id: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "questions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_weekly_learning_summary: {
        Args: { range_end: string; range_start: string }
        Returns: {
          accuracy_percent: number
          lessons_completed: number
          questions_answered: number
        }[]
      }
      has_course_access: {
        Args: { target_course_id: string }
        Returns: boolean
      }
      has_qbank_product_access: {
        Args: { target_product_id: string }
        Returns: boolean
      }
      has_subject_access: {
        Args: { target_subject_id: string }
        Returns: boolean
      }
      has_test_access: { Args: { target_test_id: string }; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      is_instructor: { Args: never; Returns: boolean }
      is_instructor_of_course: {
        Args: { target_course_id: string }
        Returns: boolean
      }
      is_super_admin: { Args: never; Returns: boolean }
      question_is_visible: {
        Args: { target_question_id: string }
        Returns: boolean
      }
      recalc_course_lesson_stats: {
        Args: { target_course_id: string }
        Returns: undefined
      }
      recalc_course_rating: {
        Args: { target_course_id: string }
        Returns: undefined
      }
      recalc_course_student_count: {
        Args: { target_course_id: string }
        Returns: undefined
      }
      recalc_instructor_stats: {
        Args: { target_instructor_id: string }
        Returns: undefined
      }
      recalc_subject_topic_count: {
        Args: { target_subject_id: string }
        Returns: undefined
      }
      test_question_count: { Args: { target_test_id: string }; Returns: number }
    }
    Enums: {
      achievement_kind:
        | "streak_milestone"
        | "course_completion"
        | "quiz_mastery"
        | "weekly_goal"
        | "first_course"
        | "note_taker"
      bookmark_target_type: "lesson" | "resource" | "question" | "course"
      bundle_mode: "specific" | "any_count"
      chapter_status: "draft" | "published"
      course_language: "en" | "so" | "am"
      course_level: "beginner" | "intermediate" | "advanced" | "all_levels"
      course_status: "draft" | "published" | "archived"
      discount_kind: "percentage" | "fixed"
      download_status:
        | "queued"
        | "downloading"
        | "paused"
        | "completed"
        | "failed"
        | "cancelled"
      download_target_type: "lesson_video" | "resource"
      enrollment_source: "mock_free_enroll" | "mock_purchase"
      enrollment_status: "active" | "expired" | "refunded"
      exam_category_status: "active" | "archived"
      home_promotion_type:
        | "featured_course"
        | "promotional_banner"
        | "discount_campaign"
        | "new_course_announcement"
        | "featured_instructor"
        | "learning_recommendation"
        | "announcement"
        | "special_offer"
      instructor_status: "active" | "suspended" | "pending"
      lesson_kind: "video" | "article" | "assignment"
      notification_kind:
        | "course_update"
        | "promotion"
        | "streak_reminder"
        | "achievement"
        | "certificate_ready"
        | "quiz_reminder"
      promotion_target_type:
        | "course"
        | "subject"
        | "quiz"
        | "test"
        | "instructor"
        | "bundle"
        | "none"
      purchasable_item_type: "course" | "subject" | "quiz" | "test"
      purchase_status: "active" | "refunded"
      question_difficulty: "easy" | "medium" | "hard"
      question_type: "mcq" | "maq" | "truefalse"
      quiz_kind: "lesson_check" | "practice_test"
      quiz_scope: "lesson" | "module" | "course"
      resource_kind: "pdf" | "slides" | "worksheet" | "link" | "doc"
      subject_status: "draft" | "published" | "archived"
      test_attempt_status: "in_progress" | "submitted" | "reviewed"
      test_status: "draft" | "published" | "archived"
      test_type: "video_based" | "predictive" | "practice" | "mock" | "live"
      topic_kind: "video" | "article" | "interactive"
      user_role: "student" | "instructor" | "admin" | "super_admin"
      video_provider: "mock_local" | "mock_remote" | "cloudflare_stream"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      achievement_kind: [
        "streak_milestone",
        "course_completion",
        "quiz_mastery",
        "weekly_goal",
        "first_course",
        "note_taker",
      ],
      bookmark_target_type: ["lesson", "resource", "question", "course"],
      bundle_mode: ["specific", "any_count"],
      chapter_status: ["draft", "published"],
      course_language: ["en", "so", "am"],
      course_level: ["beginner", "intermediate", "advanced", "all_levels"],
      course_status: ["draft", "published", "archived"],
      discount_kind: ["percentage", "fixed"],
      download_status: [
        "queued",
        "downloading",
        "paused",
        "completed",
        "failed",
        "cancelled",
      ],
      download_target_type: ["lesson_video", "resource"],
      enrollment_source: ["mock_free_enroll", "mock_purchase"],
      enrollment_status: ["active", "expired", "refunded"],
      exam_category_status: ["active", "archived"],
      home_promotion_type: [
        "featured_course",
        "promotional_banner",
        "discount_campaign",
        "new_course_announcement",
        "featured_instructor",
        "learning_recommendation",
        "announcement",
        "special_offer",
      ],
      instructor_status: ["active", "suspended", "pending"],
      lesson_kind: ["video", "article", "assignment"],
      notification_kind: [
        "course_update",
        "promotion",
        "streak_reminder",
        "achievement",
        "certificate_ready",
        "quiz_reminder",
      ],
      promotion_target_type: [
        "course",
        "subject",
        "quiz",
        "test",
        "instructor",
        "bundle",
        "none",
      ],
      purchasable_item_type: ["course", "subject", "quiz", "test"],
      purchase_status: ["active", "refunded"],
      question_difficulty: ["easy", "medium", "hard"],
      question_type: ["mcq", "maq", "truefalse"],
      quiz_kind: ["lesson_check", "practice_test"],
      quiz_scope: ["lesson", "module", "course"],
      resource_kind: ["pdf", "slides", "worksheet", "link", "doc"],
      subject_status: ["draft", "published", "archived"],
      test_attempt_status: ["in_progress", "submitted", "reviewed"],
      test_status: ["draft", "published", "archived"],
      test_type: ["video_based", "predictive", "practice", "mock", "live"],
      topic_kind: ["video", "article", "interactive"],
      user_role: ["student", "instructor", "admin", "super_admin"],
      video_provider: ["mock_local", "mock_remote", "cloudflare_stream"],
    },
  },
} as const
