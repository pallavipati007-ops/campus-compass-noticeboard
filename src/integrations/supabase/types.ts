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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          admin_password_hash: string
          ai_setup_done: boolean
          gemini_key_1: string | null
          gemini_key_2: string | null
          gemini_key_3: string | null
          groq_key_1: string | null
          groq_key_2: string | null
          groq_key_3: string | null
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_password_hash: string
          ai_setup_done?: boolean
          gemini_key_1?: string | null
          gemini_key_2?: string | null
          gemini_key_3?: string | null
          groq_key_1?: string | null
          groq_key_2?: string | null
          groq_key_3?: string | null
          id?: number
          updated_at?: string
        }
        Update: {
          admin_password_hash?: string
          ai_setup_done?: boolean
          gemini_key_1?: string | null
          gemini_key_2?: string | null
          gemini_key_3?: string | null
          groq_key_1?: string | null
          groq_key_2?: string | null
          groq_key_3?: string | null
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      complaints: {
        Row: {
          created_at: string
          from_name: string
          from_phone: string
          from_role: string
          id: string
          message: string
          ref_code: string | null
          reply: string
          status: string
          student_id: string | null
          subject: string
          teacher_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_name?: string
          from_phone?: string
          from_role?: string
          id?: string
          message: string
          ref_code?: string | null
          reply?: string
          status?: string
          student_id?: string | null
          subject?: string
          teacher_id?: string | null
        }
        Update: {
          created_at?: string
          from_name?: string
          from_phone?: string
          from_role?: string
          id?: string
          message?: string
          ref_code?: string | null
          reply?: string
          status?: string
          student_id?: string | null
          subject?: string
          teacher_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_applications: {
        Row: {
          answers: NonNullable<Json>
          applicant_name: string
          approved_at: string | null
          button_id: string
          class_name: string
          created_at: string
          id: string
          payment_status: string
          phone: string
          roll_number: string
          status: string
          student_id: string | null
          submission_key: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          applicant_name: string
          approved_at?: string | null
          button_id: string
          class_name?: string
          created_at?: string
          id?: string
          payment_status?: string
          phone: string
          roll_number: string
          status?: string
          student_id?: string | null
          submission_key?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          applicant_name?: string
          approved_at?: string | null
          button_id?: string
          class_name?: string
          created_at?: string
          id?: string
          payment_status?: string
          phone?: string
          roll_number?: string
          status?: string
          student_id?: string | null
          submission_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "custom_applications_button_id_fkey"
            columns: ["button_id"]
            isOneToOne: false
            referencedRelation: "custom_buttons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_applications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_buttons: {
        Row: {
          action_type: string
          admin_upi: string
          audience: string
          created_at: string
          destination_url: string
          eligible_classes: string[]
          event_date: string | null
          fee_amount: number
          fields: NonNullable<Json>
          id: string
          is_active: boolean
          is_exam: boolean
          last_date: string | null
          next_roll: number
          roll_prefix: string
          terms: string
          title: string
          title_en: string
          title_or: string
          updated_at: string
          venue: string
        }
        ComputedFields: never
        Insert: {
          action_type?: string
          admin_upi?: string
          audience?: string
          created_at?: string
          destination_url?: string
          eligible_classes?: string[]
          event_date?: string | null
          fee_amount?: number
          fields?: NonNullable<Json>
          id?: string
          is_active?: boolean
          is_exam?: boolean
          last_date?: string | null
          next_roll?: number
          roll_prefix?: string
          terms?: string
          title: string
          title_en?: string
          title_or?: string
          updated_at?: string
          venue?: string
        }
        Update: {
          action_type?: string
          admin_upi?: string
          audience?: string
          created_at?: string
          destination_url?: string
          eligible_classes?: string[]
          event_date?: string | null
          fee_amount?: number
          fields?: NonNullable<Json>
          id?: string
          is_active?: boolean
          is_exam?: boolean
          last_date?: string | null
          next_roll?: number
          roll_prefix?: string
          terms?: string
          title?: string
          title_en?: string
          title_or?: string
          updated_at?: string
          venue?: string
        }
        Relationships: []
      }
      custom_exam_attendance: {
        Row: {
          application_id: string
          attendance_status: string
          button_id: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          attendance_status?: string
          button_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          attendance_status?: string
          button_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_exam_attendance_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "custom_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_exam_attendance_button_id_fkey"
            columns: ["button_id"]
            isOneToOne: false
            referencedRelation: "custom_buttons"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_exam_marks: {
        Row: {
          application_id: string
          id: string
          obtained: number
          subject_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          id?: string
          obtained?: number
          subject_id: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          id?: string
          obtained?: number
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_exam_marks_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "custom_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_exam_marks_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "custom_exam_subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_exam_subjects: {
        Row: {
          button_id: string
          created_at: string
          full_marks: number
          id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          button_id: string
          created_at?: string
          full_marks: number
          id?: string
          subject: string
        }
        Update: {
          button_id?: string
          created_at?: string
          full_marks?: number
          id?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "custom_exam_subjects_button_id_fkey"
            columns: ["button_id"]
            isOneToOne: false
            referencedRelation: "custom_buttons"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_students: {
        Row: {
          bus_number: string
          created_at: string
          driver_id: string
          id: string
          stop_name: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          bus_number: string
          created_at?: string
          driver_id: string
          id?: string
          stop_name?: string
          student_id: string
        }
        Update: {
          bus_number?: string
          created_at?: string
          driver_id?: string
          id?: string
          stop_name?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          answers: NonNullable<Json>
          exam_id: string
          id: string
          score: number
          snapshot_path: string | null
          started_at: string | null
          status: string
          student_id: string
          submitted_at: string
          total: number
          violation: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          exam_id: string
          id?: string
          score?: number
          snapshot_path?: string | null
          started_at?: string | null
          status?: string
          student_id: string
          submitted_at?: string
          total?: number
          violation?: string
        }
        Update: {
          answers?: NonNullable<Json>
          exam_id?: string
          id?: string
          score?: number
          snapshot_path?: string | null
          started_at?: string | null
          status?: string
          student_id?: string
          submitted_at?: string
          total?: number
          violation?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_runs: {
        Row: {
          answers: NonNullable<Json>
          exam_id: string
          id: string
          lang: string
          last_violation: string
          snapshots: NonNullable<Json>
          started_at: string
          student_id: string
          violations: number
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          exam_id: string
          id?: string
          lang?: string
          last_violation?: string
          snapshots?: NonNullable<Json>
          started_at?: string
          student_id: string
          violations?: number
        }
        Update: {
          answers?: NonNullable<Json>
          exam_id?: string
          id?: string
          lang?: string
          last_violation?: string
          snapshots?: NonNullable<Json>
          started_at?: string
          student_id?: string
          violations?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_runs_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_runs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          class_name: string
          class_names: string[]
          closes_at: string | null
          created_at: string
          duration_min: number
          id: string
          is_active: boolean
          languages: string[]
          max_ufm_alerts: number
          mode: string
          opens_at: string | null
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          class_name: string
          class_names?: string[]
          closes_at?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          is_active?: boolean
          languages?: string[]
          max_ufm_alerts?: number
          mode?: string
          opens_at?: string | null
          subject?: string
          title: string
        }
        Update: {
          class_name?: string
          class_names?: string[]
          closes_at?: string | null
          created_at?: string
          duration_min?: number
          id?: string
          is_active?: boolean
          languages?: string[]
          max_ufm_alerts?: number
          mode?: string
          opens_at?: string | null
          subject?: string
          title?: string
        }
        Relationships: []
      }
      fee_rules: {
        Row: {
          due_day: number
          id: number
          late_fee_per_month: number
          reminder_day: number
          reminders_enabled: boolean
          session_start: string
        }
        ComputedFields: never
        Insert: {
          due_day?: number
          id?: number
          late_fee_per_month?: number
          reminder_day?: number
          reminders_enabled?: boolean
          session_start?: string
        }
        Update: {
          due_day?: number
          id?: number
          late_fee_per_month?: number
          reminder_day?: number
          reminders_enabled?: boolean
          session_start?: string
        }
        Relationships: []
      }
      fee_structures: {
        Row: {
          class_name: string
          school_fee: number
          sort_order: number
          tuition_fee: number
          updated_at: string
          vehicle_fee: number
        }
        ComputedFields: never
        Insert: {
          class_name: string
          school_fee?: number
          sort_order?: number
          tuition_fee?: number
          updated_at?: string
          vehicle_fee?: number
        }
        Update: {
          class_name?: string
          school_fee?: number
          sort_order?: number
          tuition_fee?: number
          updated_at?: string
          vehicle_fee?: number
        }
        Relationships: []
      }
      gallery: {
        Row: {
          caption: string
          category: string
          created_at: string
          id: string
          image_url: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          category?: string
          created_at?: string
          id?: string
          image_url: string
        }
        Update: {
          caption?: string
          category?: string
          created_at?: string
          id?: string
          image_url?: string
        }
        Relationships: []
      }
      marks: {
        Row: {
          created_at: string
          exam_name: string
          id: string
          max_marks: number
          obtained: number
          student_id: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_name: string
          id?: string
          max_marks?: number
          obtained?: number
          student_id: string
          subject: string
        }
        Update: {
          created_at?: string
          exam_name?: string
          id?: string
          max_marks?: number
          obtained?: number
          student_id?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "marks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_attendance: {
        Row: {
          class_name: string
          days_mask: string
          month_key: string
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          class_name: string
          days_mask?: string
          month_key: string
          student_id: string
          updated_at?: string
        }
        Update: {
          class_name?: string
          days_mask?: string
          month_key?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          body: string
          created_at: string
          id: string
          is_pinned: boolean
          title_en: string
          title_or: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          title_en?: string
          title_or?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          title_en?: string
          title_or?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          audience: string
          body: string
          created_at: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body?: string
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          admin_note: string
          ai_amount: number | null
          ai_notes: string
          ai_verdict: string
          amount: number
          approved_at: string | null
          banking_name: string
          class_name: string
          created_at: string
          debited_account: string
          id: string
          month_label: string
          paid_at: string
          paid_to: string
          screenshot_path: string | null
          status: string
          student_id: string | null
          student_name: string
          submission_id: string | null
          txn_id: string
          utr: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string
          ai_amount?: number | null
          ai_notes?: string
          ai_verdict?: string
          amount?: number
          approved_at?: string | null
          banking_name?: string
          class_name?: string
          created_at?: string
          debited_account?: string
          id?: string
          month_label?: string
          paid_at?: string
          paid_to?: string
          screenshot_path?: string | null
          status?: string
          student_id?: string | null
          student_name?: string
          submission_id?: string | null
          txn_id?: string
          utr?: string
        }
        Update: {
          admin_note?: string
          ai_amount?: number | null
          ai_notes?: string
          ai_verdict?: string
          amount?: number
          approved_at?: string | null
          banking_name?: string
          class_name?: string
          created_at?: string
          debited_account?: string
          id?: string
          month_label?: string
          paid_at?: string
          paid_to?: string
          screenshot_path?: string | null
          status?: string
          student_id?: string | null
          student_name?: string
          submission_id?: string | null
          txn_id?: string
          utr?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          expires_at: string | null
          id: string
          owner_id: string
          owner_role: string
          p256dh: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          expires_at?: string | null
          id?: string
          owner_id: string
          owner_role: string
          p256dh: string
          updated_at?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          expires_at?: string | null
          id?: string
          owner_id?: string
          owner_role?: string
          p256dh?: string
          updated_at?: string
        }
        Relationships: []
      }
      questions: {
        Row: {
          class_name: string
          correct_index: number
          created_at: string
          diagram_note: string
          exam_id: string | null
          id: string
          lang: string
          options: NonNullable<Json>
          question: string
          sort_order: number
          source: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          class_name?: string
          correct_index?: number
          created_at?: string
          diagram_note?: string
          exam_id?: string | null
          id?: string
          lang?: string
          options?: NonNullable<Json>
          question: string
          sort_order?: number
          source?: string
          subject?: string
        }
        Update: {
          class_name?: string
          correct_index?: number
          created_at?: string
          diagram_note?: string
          exam_id?: string | null
          id?: string
          lang?: string
          options?: NonNullable<Json>
          question?: string
          sort_order?: number
          source?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      repository: {
        Row: {
          class_name: string
          created_at: string
          file_url: string
          id: string
          subject: string
          title: string
        }
        ComputedFields: never
        Insert: {
          class_name: string
          created_at?: string
          file_url: string
          id?: string
          subject?: string
          title: string
        }
        Update: {
          class_name?: string
          created_at?: string
          file_url?: string
          id?: string
          subject?: string
          title?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          approved: boolean
          created_at: string
          device_id: string | null
          last_seen: string
          role: string
          subject_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          device_id?: string | null
          last_seen?: string
          role: string
          subject_id?: string | null
          token: string
        }
        Update: {
          approved?: boolean
          created_at?: string
          device_id?: string | null
          last_seen?: string
          role?: string
          subject_id?: string | null
          token?: string
        }
        Relationships: []
      }
      shlokas: {
        Row: {
          created_at: string
          day: string
          english_meaning: string
          odia_meaning: string
          sanskrit: string
          source: string
          transliteration: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: string
          english_meaning?: string
          odia_meaning?: string
          sanskrit: string
          source?: string
          transliteration?: string
        }
        Update: {
          created_at?: string
          day?: string
          english_meaning?: string
          odia_meaning?: string
          sanskrit?: string
          source?: string
          transliteration?: string
        }
        Relationships: []
      }
      site_boxes: {
        Row: {
          body_en: string
          body_or: string
          created_at: string
          icon: string
          id: string
          image_url: string | null
          section: string
          sort_order: number
          title_en: string
          title_or: string
        }
        ComputedFields: never
        Insert: {
          body_en?: string
          body_or?: string
          created_at?: string
          icon?: string
          id?: string
          image_url?: string | null
          section?: string
          sort_order?: number
          title_en?: string
          title_or?: string
        }
        Update: {
          body_en?: string
          body_or?: string
          created_at?: string
          icon?: string
          id?: string
          image_url?: string | null
          section?: string
          sort_order?: number
          title_en?: string
          title_or?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          value?: string
        }
        Update: {
          key?: string
          value?: string
        }
        Relationships: []
      }
      site_stats: {
        Row: {
          icon: string
          id: string
          label_en: string
          label_or: string
          sort_order: number
          value: string
        }
        ComputedFields: never
        Insert: {
          icon?: string
          id?: string
          label_en: string
          label_or: string
          sort_order?: number
          value: string
        }
        Update: {
          icon?: string
          id?: string
          label_en?: string
          label_or?: string
          sort_order?: number
          value?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          blood_group: string
          class_name: string
          created_at: string
          dob: string | null
          father_name: string
          id: string
          monthly_increment: number
          mother_name: string
          name: string
          phone: string
          photo_url: string | null
          roll_no: string
          school_fee: number | null
          takes_tuition: boolean
          tuition_fee: number | null
          uses_vehicle: boolean
          vehicle_fee: number | null
        }
        ComputedFields: never
        Insert: {
          blood_group?: string
          class_name: string
          created_at?: string
          dob?: string | null
          father_name?: string
          id?: string
          monthly_increment?: number
          mother_name?: string
          name: string
          phone: string
          photo_url?: string | null
          roll_no?: string
          school_fee?: number | null
          takes_tuition?: boolean
          tuition_fee?: number | null
          uses_vehicle?: boolean
          vehicle_fee?: number | null
        }
        Update: {
          blood_group?: string
          class_name?: string
          created_at?: string
          dob?: string | null
          father_name?: string
          id?: string
          monthly_increment?: number
          mother_name?: string
          name?: string
          phone?: string
          photo_url?: string | null
          roll_no?: string
          school_fee?: number | null
          takes_tuition?: boolean
          tuition_fee?: number | null
          uses_vehicle?: boolean
          vehicle_fee?: number | null
        }
        Relationships: []
      }
      teachers: {
        Row: {
          assigned_classes: string[]
          class_teacher_of: string | null
          created_at: string
          designation: string
          id: string
          is_leader: boolean
          name: string
          password_hash: string | null
          phone: string
          photo_url: string | null
          sort_order: number
          subject: string
          teaching_assignments: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          assigned_classes?: string[]
          class_teacher_of?: string | null
          created_at?: string
          designation?: string
          id?: string
          is_leader?: boolean
          name: string
          password_hash?: string | null
          phone: string
          photo_url?: string | null
          sort_order?: number
          subject?: string
          teaching_assignments?: NonNullable<Json>
        }
        Update: {
          assigned_classes?: string[]
          class_teacher_of?: string | null
          created_at?: string
          designation?: string
          id?: string
          is_leader?: boolean
          name?: string
          password_hash?: string | null
          phone?: string
          photo_url?: string | null
          sort_order?: number
          subject?: string
          teaching_assignments?: NonNullable<Json>
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          student_id: string | null
          target_path: string
          teacher_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          student_id?: string | null
          target_path?: string
          teacher_id?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          student_id?: string | null
          target_path?: string
          teacher_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notifications_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_notifications_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_notes: {
        Row: {
          class_name: string
          content_md: string
          created_at: string
          id: string
          published_at: string | null
          status: string
          subject: string
          title: string
          week_label: string
        }
        ComputedFields: never
        Insert: {
          class_name: string
          content_md: string
          created_at?: string
          id?: string
          published_at?: string | null
          status?: string
          subject: string
          title: string
          week_label: string
        }
        Update: {
          class_name?: string
          content_md?: string
          created_at?: string
          id?: string
          published_at?: string | null
          status?: string
          subject?: string
          title?: string
          week_label?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_password: { Args: { _hash: string; _pw: string }; Returns: boolean }
      hash_password: { Args: { _pw: string }; Returns: string }
      public_teachers: {
        Args: Record<PropertyKey, never>
        Returns: {
          designation: string
          id: string
          is_leader: boolean
          name: string
          photo_url: string
          sort_order: number
          subject: string
        }[]
      }
      todays_birthdays: {
        Args: Record<PropertyKey, never>
        Returns: {
          class_name: string
          name: string
          photo_url: string
        }[]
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
    Enums: {},
  },
} as const
