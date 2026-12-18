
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
            "appointments": {
                  Row: {
                    "address": string | null,"appointment_type": Database["public"]['Enums']["appointment_type"],"assigned_to": string | null,"business_id": string,"created_at": string,"created_by": string | null,"customer_id": string | null,"ends_at": string | null,"enquiry_id": string | null,"id": string,"lat": number | null,"lng": number | null,"notes": string | null,"project_id": string | null,"reminder_minutes": number,"reminder_sent_at": string | null,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"],"title": string,"updated_at": string
                  }
                  Insert: {
                    "address"?: string | null,"appointment_type"?: Database["public"]['Enums']["appointment_type"],"assigned_to"?: string | null,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"ends_at"?: string | null,"enquiry_id"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"notes"?: string | null,"project_id"?: string | null,"reminder_minutes"?: number,"reminder_sent_at"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"appointment_type"?: Database["public"]['Enums']["appointment_type"],"assigned_to"?: string | null,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"ends_at"?: string | null,"enquiry_id"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"notes"?: string | null,"project_id"?: string | null,"reminder_minutes"?: number,"reminder_sent_at"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "enquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance": {
                  Row: {
                    "business_id": string,"check_in": string | null,"check_out": string | null,"created_at": string,"id": string,"notes": string | null,"project_id": string | null,"recorded_by": string | null,"status": Database["public"]['Enums']["attendance_status"],"updated_at": string,"work_date": string,"worker_id": string
                  }
                  Insert: {
                    "business_id"?: string,"check_in"?: string | null,"check_out"?: string | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"project_id"?: string | null,"recorded_by"?: string | null,"status": Database["public"]['Enums']["attendance_status"],"updated_at"?: string,"work_date": string,"worker_id": string
                  }
                  Update: {
                    "business_id"?: string,"check_in"?: string | null,"check_out"?: string | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"project_id"?: string | null,"recorded_by"?: string | null,"status"?: Database["public"]['Enums']["attendance_status"],"updated_at"?: string,"work_date"?: string,"worker_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "workers"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"business_id": string | null,"created_at": string,"id": number,"new_data": Json | null,"old_data": Json | null,"record_id": string | null,"table_name": string
                  }
                  Insert: {
                    "action": string,"actor_id"?: string | null,"business_id"?: string | null,"created_at"?: string,"id"?: never,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"business_id"?: string | null,"created_at"?: string,"id"?: never,"new_data"?: Json | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"business_settings": {
                  Row: {
                    "attendance_enabled": boolean,"bank_details": string | null,"business_id": string,"currency": string,"default_length_unit": Database["public"]['Enums']["length_unit"],"default_tax_rate": number,"invoice_due_days": number,"invoice_terms": string | null,"quotation_terms": string | null,"quotation_validity_days": number,"tax_label": string,"updated_at": string,"upi_id": string | null
                  }
                  Insert: {
                    "attendance_enabled"?: boolean,"bank_details"?: string | null,"business_id": string,"currency"?: string,"default_length_unit"?: Database["public"]['Enums']["length_unit"],"default_tax_rate"?: number,"invoice_due_days"?: number,"invoice_terms"?: string | null,"quotation_terms"?: string | null,"quotation_validity_days"?: number,"tax_label"?: string,"updated_at"?: string,"upi_id"?: string | null
                  }
                  Update: {
                    "attendance_enabled"?: boolean,"bank_details"?: string | null,"business_id"?: string,"currency"?: string,"default_length_unit"?: Database["public"]['Enums']["length_unit"],"default_tax_rate"?: number,"invoice_due_days"?: number,"invoice_terms"?: string | null,"quotation_terms"?: string | null,"quotation_validity_days"?: number,"tax_label"?: string,"updated_at"?: string,"upi_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_settings_business_id_fkey"
      columns: ["business_id"]
isOneToOne: true
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"businesses": {
                  Row: {
                    "address_line": string | null,"city": string | null,"created_at": string,"email": string | null,"gstin": string | null,"id": string,"legal_name": string | null,"logo_path": string | null,"name": string,"phone": string | null,"postal_code": string | null,"state": string | null,"tagline": string | null,"updated_at": string,"whatsapp": string | null
                  }
                  Insert: {
                    "address_line"?: string | null,"city"?: string | null,"created_at"?: string,"email"?: string | null,"gstin"?: string | null,"id"?: string,"legal_name"?: string | null,"logo_path"?: string | null,"name": string,"phone"?: string | null,"postal_code"?: string | null,"state"?: string | null,"tagline"?: string | null,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Update: {
                    "address_line"?: string | null,"city"?: string | null,"created_at"?: string,"email"?: string | null,"gstin"?: string | null,"id"?: string,"legal_name"?: string | null,"logo_path"?: string | null,"name"?: string,"phone"?: string | null,"postal_code"?: string | null,"state"?: string | null,"tagline"?: string | null,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"customer_addresses": {
                  Row: {
                    "address_line": string,"business_id": string,"city": string | null,"created_at": string,"customer_id": string,"id": string,"is_primary": boolean,"label": string,"lat": number | null,"lng": number | null,"postal_code": string | null,"state": string | null,"updated_at": string
                  }
                  Insert: {
                    "address_line": string,"business_id"?: string,"city"?: string | null,"created_at"?: string,"customer_id": string,"id"?: string,"is_primary"?: boolean,"label"?: string,"lat"?: number | null,"lng"?: number | null,"postal_code"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string,"business_id"?: string,"city"?: string | null,"created_at"?: string,"customer_id"?: string,"id"?: string,"is_primary"?: boolean,"label"?: string,"lat"?: number | null,"lng"?: number | null,"postal_code"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_addresses_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_addresses_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "address_line": string | null,"alt_phone": string | null,"business_id": string,"city": string | null,"created_at": string,"created_by": string | null,"customer_code": string,"deleted_at": string | null,"email": string | null,"full_name": string,"id": string,"notes": string | null,"phone": string | null,"postal_code": string | null,"profile_id": string | null,"site_lat": number | null,"site_lng": number | null,"site_location": string | null,"state": string | null,"updated_at": string
                  }
                  Insert: {
                    "address_line"?: string | null,"alt_phone"?: string | null,"business_id"?: string,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_code"?: string,"deleted_at"?: string | null,"email"?: string | null,"full_name": string,"id"?: string,"notes"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"profile_id"?: string | null,"site_lat"?: number | null,"site_lng"?: number | null,"site_location"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address_line"?: string | null,"alt_phone"?: string | null,"business_id"?: string,"city"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_code"?: string,"deleted_at"?: string | null,"email"?: string | null,"full_name"?: string,"id"?: string,"notes"?: string | null,"phone"?: string | null,"postal_code"?: string | null,"profile_id"?: string | null,"site_lat"?: number | null,"site_lng"?: number | null,"site_location"?: string | null,"state"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customers_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"design_categories": {
                  Row: {
                    "business_id": string,"created_at": string,"id": string,"name_en": string,"name_ta": string,"slug": string,"sort_order": number
                  }
                  Insert: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"name_en": string,"name_ta": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"id"?: string,"name_en"?: string,"name_ta"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "design_categories_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"design_customizations": {
                  Row: {
                    "business_id": string,"design_id": string,"id": string,"name": string,"option_type": string,"price_delta": number,"sort_order": number,"value": string | null
                  }
                  Insert: {
                    "business_id"?: string,"design_id": string,"id"?: string,"name": string,"option_type": string,"price_delta"?: number,"sort_order"?: number,"value"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"design_id"?: string,"id"?: string,"name"?: string,"option_type"?: string,"price_delta"?: number,"sort_order"?: number,"value"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "design_customizations_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "design_customizations_design_id_fkey"
      columns: ["design_id"]
isOneToOne: false
      referencedRelation: "designs"
      referencedColumns: ["id"]
    }
                  ]
                },"designs": {
                  Row: {
                    "business_id": string,"category_id": string,"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string | null,"description_ta": string | null,"dimensions": string | null,"id": string,"image_paths": (string)[],"is_demo": boolean,"is_published": boolean,"material_info": string | null,"price_estimate_max": number | null,"price_estimate_min": number | null,"title": string,"title_ta": string | null,"updated_at": string
                  }
                  Insert: {
                    "business_id"?: string,"category_id": string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"description_ta"?: string | null,"dimensions"?: string | null,"id"?: string,"image_paths"?: (string)[],"is_demo"?: boolean,"is_published"?: boolean,"material_info"?: string | null,"price_estimate_max"?: number | null,"price_estimate_min"?: number | null,"title": string,"title_ta"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"category_id"?: string,"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string | null,"description_ta"?: string | null,"dimensions"?: string | null,"id"?: string,"image_paths"?: (string)[],"is_demo"?: boolean,"is_published"?: boolean,"material_info"?: string | null,"price_estimate_max"?: number | null,"price_estimate_min"?: number | null,"title"?: string,"title_ta"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "designs_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "designs_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "design_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "designs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"device_push_tokens": {
                  Row: {
                    "created_at": string,"device_name": string | null,"id": string,"last_seen_at": string,"platform": Database["public"]['Enums']["push_platform"],"profile_id": string,"revoked_at": string | null,"token": string
                  }
                  Insert: {
                    "created_at"?: string,"device_name"?: string | null,"id"?: string,"last_seen_at"?: string,"platform": Database["public"]['Enums']["push_platform"],"profile_id": string,"revoked_at"?: string | null,"token": string
                  }
                  Update: {
                    "created_at"?: string,"device_name"?: string | null,"id"?: string,"last_seen_at"?: string,"platform"?: Database["public"]['Enums']["push_platform"],"profile_id"?: string,"revoked_at"?: string | null,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "device_push_tokens_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"document_sequences": {
                  Row: {
                    "business_id": string,"doc_type": string,"last_value": number,"period": string
                  }
                  Insert: {
                    "business_id": string,"doc_type": string,"last_value"?: number,"period": string
                  }
                  Update: {
                    "business_id"?: string,"doc_type"?: string,"last_value"?: number,"period"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_sequences_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"enquiries": {
                  Row: {
                    "assigned_to": string | null,"budget": number | null,"business_id": string,"converted_project_id": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"deleted_at": string | null,"description": string,"design_id": string | null,"enquiry_number": string,"id": string,"preferred_date": string | null,"project_type": Database["public"]['Enums']["project_type"],"site_address": string | null,"source": string,"status": Database["public"]['Enums']["enquiry_status"],"updated_at": string
                  }
                  Insert: {
                    "assigned_to"?: string | null,"budget"?: number | null,"business_id"?: string,"converted_project_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"deleted_at"?: string | null,"description": string,"design_id"?: string | null,"enquiry_number"?: string,"id"?: string,"preferred_date"?: string | null,"project_type": Database["public"]['Enums']["project_type"],"site_address"?: string | null,"source"?: string,"status"?: Database["public"]['Enums']["enquiry_status"],"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"budget"?: number | null,"business_id"?: string,"converted_project_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"deleted_at"?: string | null,"description"?: string,"design_id"?: string | null,"enquiry_number"?: string,"id"?: string,"preferred_date"?: string | null,"project_type"?: Database["public"]['Enums']["project_type"],"site_address"?: string | null,"source"?: string,"status"?: Database["public"]['Enums']["enquiry_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiries_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_converted_project_fk"
      columns: ["converted_project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiries_design_id_fkey"
      columns: ["design_id"]
isOneToOne: false
      referencedRelation: "designs"
      referencedColumns: ["id"]
    }
                  ]
                },"enquiry_files": {
                  Row: {
                    "business_id": string,"created_at": string,"enquiry_id": string,"file_name": string,"id": string,"mime_type": string | null,"size_bytes": number | null,"storage_path": string,"uploaded_by": string | null
                  }
                  Insert: {
                    "business_id"?: string,"created_at"?: string,"enquiry_id": string,"file_name": string,"id"?: string,"mime_type"?: string | null,"size_bytes"?: number | null,"storage_path": string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"enquiry_id"?: string,"file_name"?: string,"id"?: string,"mime_type"?: string | null,"size_bytes"?: number | null,"storage_path"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiry_files_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_files_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "enquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_files_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"business_id": string,"category": Database["public"]['Enums']["expense_category"],"created_at": string,"created_by": string | null,"deleted_at": string | null,"description": string,"expense_date": string,"expense_number": string,"id": string,"payment_method": Database["public"]['Enums']["payment_method"],"project_id": string | null,"purchase_id": string | null,"receipt_path": string | null,"supplier_id": string | null,"updated_at": string
                  }
                  Insert: {
                    "amount": number,"business_id"?: string,"category": Database["public"]['Enums']["expense_category"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description": string,"expense_date"?: string,"expense_number"?: string,"id"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"project_id"?: string | null,"purchase_id"?: string | null,"receipt_path"?: string | null,"supplier_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"category"?: Database["public"]['Enums']["expense_category"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"description"?: string,"expense_date"?: string,"expense_number"?: string,"id"?: string,"payment_method"?: Database["public"]['Enums']["payment_method"],"project_id"?: string | null,"purchase_id"?: string | null,"receipt_path"?: string | null,"supplier_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_purchase_id_fkey"
      columns: ["purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    }
                  ]
                },"favourites": {
                  Row: {
                    "created_at": string,"design_id": string,"profile_id": string
                  }
                  Insert: {
                    "created_at"?: string,"design_id": string,"profile_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"design_id"?: string,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favourites_design_id_fkey"
      columns: ["design_id"]
isOneToOne: false
      referencedRelation: "designs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "favourites_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"inventory": {
                  Row: {
                    "business_id": string,"current_stock": number,"material_id": string,"updated_at": string
                  }
                  Insert: {
                    "business_id": string,"current_stock"?: number,"material_id": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"current_stock"?: number,"material_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inventory_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inventory_material_id_fkey"
      columns: ["material_id"]
isOneToOne: true
      referencedRelation: "materials"
      referencedColumns: ["id"]
    }
                  ]
                },"invoice_items": {
                  Row: {
                    "amount": number,"business_id": string,"description": string | null,"id": string,"invoice_id": string,"item_name": string,"quantity": number,"rate": number,"sort_order": number,"unit": string
                  }
                  Insert: {
                    "amount": number,"business_id": string,"description"?: string | null,"id"?: string,"invoice_id": string,"item_name": string,"quantity": number,"rate": number,"sort_order"?: number,"unit"?: string
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"description"?: string | null,"id"?: string,"invoice_id"?: string,"item_name"?: string,"quantity"?: number,"rate"?: number,"sort_order"?: number,"unit"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoice_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoice_items_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "additional_charges": number,"business_id": string,"created_at": string,"created_by": string | null,"customer_id": string,"discount_amount": number,"due_date": string,"grand_total": number,"id": string,"invoice_date": string,"invoice_number": string,"items_subtotal": number,"labour_charges": number,"notes": string | null,"outstanding_amount": number | null,"paid_amount": number,"project_id": string | null,"quotation_id": string | null,"status": Database["public"]['Enums']["invoice_status"],"subtotal": number,"tax_amount": number,"tax_rate": number,"taxable_amount": number,"terms": string | null,"transport_charges": number,"updated_at": string
                  }
                  Insert: {
                    "additional_charges"?: number,"business_id": string,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"discount_amount"?: number,"due_date": string,"grand_total": number,"id"?: string,"invoice_date"?: string,"invoice_number"?: string,"items_subtotal"?: number,"labour_charges"?: number,"notes"?: string | null,"outstanding_amount"?: never,"paid_amount"?: number,"project_id"?: string | null,"quotation_id"?: string | null,"status"?: Database["public"]['Enums']["invoice_status"],"subtotal"?: number,"tax_amount"?: number,"tax_rate"?: number,"taxable_amount"?: number,"terms"?: string | null,"transport_charges"?: number,"updated_at"?: string
                  }
                  Update: {
                    "additional_charges"?: number,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"discount_amount"?: number,"due_date"?: string,"grand_total"?: number,"id"?: string,"invoice_date"?: string,"invoice_number"?: string,"items_subtotal"?: number,"labour_charges"?: number,"notes"?: string | null,"outstanding_amount"?: never,"paid_amount"?: number,"project_id"?: string | null,"quotation_id"?: string | null,"status"?: Database["public"]['Enums']["invoice_status"],"subtotal"?: number,"tax_amount"?: number,"tax_rate"?: number,"taxable_amount"?: number,"terms"?: string | null,"transport_charges"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_quotation_id_fkey"
      columns: ["quotation_id"]
isOneToOne: false
      referencedRelation: "quotations"
      referencedColumns: ["id"]
    }
                  ]
                },"material_requests": {
                  Row: {
                    "business_id": string,"client_op_id": string | null,"created_at": string,"id": string,"item_name": string,"material_id": string | null,"notes": string | null,"project_id": string,"quantity": number,"requested_by": string,"responded_at": string | null,"responded_by": string | null,"response_note": string | null,"status": Database["public"]['Enums']["material_request_status"],"unit": string,"updated_at": string
                  }
                  Insert: {
                    "business_id"?: string,"client_op_id"?: string | null,"created_at"?: string,"id"?: string,"item_name": string,"material_id"?: string | null,"notes"?: string | null,"project_id": string,"quantity": number,"requested_by"?: string,"responded_at"?: string | null,"responded_by"?: string | null,"response_note"?: string | null,"status"?: Database["public"]['Enums']["material_request_status"],"unit"?: string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"client_op_id"?: string | null,"created_at"?: string,"id"?: string,"item_name"?: string,"material_id"?: string | null,"notes"?: string | null,"project_id"?: string,"quantity"?: number,"requested_by"?: string,"responded_at"?: string | null,"responded_by"?: string | null,"response_note"?: string | null,"status"?: Database["public"]['Enums']["material_request_status"],"unit"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "material_requests_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "material_requests_material_id_fkey"
      columns: ["material_id"]
isOneToOne: false
      referencedRelation: "materials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "material_requests_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "material_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "material_requests_responded_by_fkey"
      columns: ["responded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"materials": {
                  Row: {
                    "brand": string | null,"business_id": string,"category": Database["public"]['Enums']["material_category"],"created_at": string,"deleted_at": string | null,"id": string,"is_active": boolean,"material_code": string,"minimum_stock": number,"name": string,"notes": string | null,"purchase_price": number,"selling_price": number,"size": string | null,"supplier_id": string | null,"thickness": string | null,"unit": string,"updated_at": string
                  }
                  Insert: {
                    "brand"?: string | null,"business_id"?: string,"category": Database["public"]['Enums']["material_category"],"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"material_code"?: string,"minimum_stock"?: number,"name": string,"notes"?: string | null,"purchase_price"?: number,"selling_price"?: number,"size"?: string | null,"supplier_id"?: string | null,"thickness"?: string | null,"unit"?: string,"updated_at"?: string
                  }
                  Update: {
                    "brand"?: string | null,"business_id"?: string,"category"?: Database["public"]['Enums']["material_category"],"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"material_code"?: string,"minimum_stock"?: number,"name"?: string,"notes"?: string | null,"purchase_price"?: number,"selling_price"?: number,"size"?: string | null,"supplier_id"?: string | null,"thickness"?: string | null,"unit"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "materials_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "materials_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    }
                  ]
                },"measurement_items": {
                  Row: {
                    "area_sqm": number | null,"business_id": string,"category": Database["public"]['Enums']["measurement_category"],"client_op_id": string | null,"created_at": string,"created_by": string | null,"depth_mm": number | null,"height_mm": number,"id": string,"input_unit": Database["public"]['Enums']["length_unit"],"item_name": string,"measurement_id": string,"notes": string | null,"photo_paths": (string)[],"quantity": number,"room": string | null,"thickness_mm": number | null,"updated_at": string,"width_mm": number
                  }
                  Insert: {
                    "area_sqm"?: never,"business_id"?: string,"category": Database["public"]['Enums']["measurement_category"],"client_op_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"depth_mm"?: number | null,"height_mm": number,"id"?: string,"input_unit"?: Database["public"]['Enums']["length_unit"],"item_name": string,"measurement_id": string,"notes"?: string | null,"photo_paths"?: (string)[],"quantity"?: number,"room"?: string | null,"thickness_mm"?: number | null,"updated_at"?: string,"width_mm": number
                  }
                  Update: {
                    "area_sqm"?: never,"business_id"?: string,"category"?: Database["public"]['Enums']["measurement_category"],"client_op_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"depth_mm"?: number | null,"height_mm"?: number,"id"?: string,"input_unit"?: Database["public"]['Enums']["length_unit"],"item_name"?: string,"measurement_id"?: string,"notes"?: string | null,"photo_paths"?: (string)[],"quantity"?: number,"room"?: string | null,"thickness_mm"?: number | null,"updated_at"?: string,"width_mm"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "measurement_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "measurement_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "measurement_items_measurement_id_fkey"
      columns: ["measurement_id"]
isOneToOne: false
      referencedRelation: "measurements"
      referencedColumns: ["id"]
    }
                  ]
                },"measurements": {
                  Row: {
                    "business_id": string,"client_op_id": string | null,"created_at": string,"created_by": string | null,"id": string,"notes": string | null,"project_id": string,"taken_on": string,"title": string,"updated_at": string
                  }
                  Insert: {
                    "business_id"?: string,"client_op_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"project_id": string,"taken_on"?: string,"title"?: string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"client_op_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"project_id"?: string,"taken_on"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "measurements_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "measurements_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "measurements_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"business_id": string,"created_at": string,"data": NonNullable<Json>,"id": string,"pushed_at": string | null,"read_at": string | null,"recipient_id": string,"title": string,"type": string
                  }
                  Insert: {
                    "body"?: string | null,"business_id": string,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"pushed_at"?: string | null,"read_at"?: string | null,"recipient_id": string,"title": string,"type": string
                  }
                  Update: {
                    "body"?: string | null,"business_id"?: string,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"pushed_at"?: string | null,"read_at"?: string | null,"recipient_id"?: string,"title"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_adjustments": {
                  Row: {
                    "adjustment_type": Database["public"]['Enums']["payment_adjustment_type"],"amount": number,"business_id": string,"created_at": string,"id": string,"payment_id": string,"reason": string,"recorded_by": string | null
                  }
                  Insert: {
                    "adjustment_type": Database["public"]['Enums']["payment_adjustment_type"],"amount": number,"business_id": string,"created_at"?: string,"id"?: string,"payment_id": string,"reason": string,"recorded_by"?: string | null
                  }
                  Update: {
                    "adjustment_type"?: Database["public"]['Enums']["payment_adjustment_type"],"amount"?: number,"business_id"?: string,"created_at"?: string,"id"?: string,"payment_id"?: string,"reason"?: string,"recorded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_adjustments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_adjustments_payment_id_fkey"
      columns: ["payment_id"]
isOneToOne: false
      referencedRelation: "payments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_adjustments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"business_id": string,"created_at": string,"customer_id": string,"id": string,"invoice_id": string,"method": Database["public"]['Enums']["payment_method"],"notes": string | null,"payment_date": string,"receipt_number": string,"recorded_by": string | null,"transaction_reference": string | null
                  }
                  Insert: {
                    "amount": number,"business_id": string,"created_at"?: string,"customer_id": string,"id"?: string,"invoice_id": string,"method": Database["public"]['Enums']["payment_method"],"notes"?: string | null,"payment_date"?: string,"receipt_number"?: string,"recorded_by"?: string | null,"transaction_reference"?: string | null
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"created_at"?: string,"customer_id"?: string,"id"?: string,"invoice_id"?: string,"method"?: Database["public"]['Enums']["payment_method"],"notes"?: string | null,"payment_date"?: string,"receipt_number"?: string,"recorded_by"?: string | null,"transaction_reference"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"business_id": string,"created_at": string,"email": string | null,"full_name": string,"id": string,"is_active": boolean,"language": Database["public"]['Enums']["app_language"],"phone": string | null,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  Insert: {
                    "avatar_path"?: string | null,"business_id": string,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id": string,"is_active"?: boolean,"language"?: Database["public"]['Enums']["app_language"],"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"business_id"?: string,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"is_active"?: boolean,"language"?: Database["public"]['Enums']["app_language"],"phone"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"project_files": {
                  Row: {
                    "business_id": string,"caption": string | null,"client_op_id": string | null,"created_at": string,"deleted_at": string | null,"file_name": string,"id": string,"is_customer_visible": boolean,"kind": Database["public"]['Enums']["file_kind"],"mime_type": string | null,"project_id": string,"size_bytes": number | null,"stage": Database["public"]['Enums']["file_stage"],"storage_path": string,"uploaded_by": string | null
                  }
                  Insert: {
                    "business_id"?: string,"caption"?: string | null,"client_op_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"file_name": string,"id"?: string,"is_customer_visible"?: boolean,"kind"?: Database["public"]['Enums']["file_kind"],"mime_type"?: string | null,"project_id": string,"size_bytes"?: number | null,"stage"?: Database["public"]['Enums']["file_stage"],"storage_path": string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "business_id"?: string,"caption"?: string | null,"client_op_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"file_name"?: string,"id"?: string,"is_customer_visible"?: boolean,"kind"?: Database["public"]['Enums']["file_kind"],"mime_type"?: string | null,"project_id"?: string,"size_bytes"?: number | null,"stage"?: Database["public"]['Enums']["file_stage"],"storage_path"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_files_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_files_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_files_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"project_milestones": {
                  Row: {
                    "business_id": string,"completed_at": string | null,"created_at": string,"created_by": string | null,"description": string | null,"due_date": string | null,"id": string,"project_id": string,"sort_order": number,"status": Database["public"]['Enums']["milestone_status"],"title": string,"updated_at": string
                  }
                  Insert: {
                    "business_id"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"project_id": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["milestone_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"project_id"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["milestone_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_milestones_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_milestones_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_milestones_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"project_tasks": {
                  Row: {
                    "assigned_to": string | null,"business_id": string,"completed_at": string | null,"created_at": string,"created_by": string | null,"description": string | null,"due_date": string | null,"id": string,"milestone_id": string | null,"priority": Database["public"]['Enums']["task_priority"],"project_id": string,"status": Database["public"]['Enums']["task_status"],"title": string,"updated_at": string
                  }
                  Insert: {
                    "assigned_to"?: string | null,"business_id"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"milestone_id"?: string | null,"priority"?: Database["public"]['Enums']["task_priority"],"project_id": string,"status"?: Database["public"]['Enums']["task_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"business_id"?: string,"completed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"milestone_id"?: string | null,"priority"?: Database["public"]['Enums']["task_priority"],"project_id"?: string,"status"?: Database["public"]['Enums']["task_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_tasks_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_tasks_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_tasks_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_tasks_milestone_id_fkey"
      columns: ["milestone_id"]
isOneToOne: false
      referencedRelation: "project_milestones"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_tasks_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"project_updates": {
                  Row: {
                    "author_id": string,"business_id": string,"client_op_id": string | null,"created_at": string,"id": string,"is_customer_visible": boolean,"message": string,"new_status": Database["public"]['Enums']["project_status"] | null,"old_status": Database["public"]['Enums']["project_status"] | null,"progress_percent": number | null,"project_id": string,"update_type": Database["public"]['Enums']["project_update_type"]
                  }
                  Insert: {
                    "author_id"?: string,"business_id"?: string,"client_op_id"?: string | null,"created_at"?: string,"id"?: string,"is_customer_visible"?: boolean,"message": string,"new_status"?: Database["public"]['Enums']["project_status"] | null,"old_status"?: Database["public"]['Enums']["project_status"] | null,"progress_percent"?: number | null,"project_id": string,"update_type"?: Database["public"]['Enums']["project_update_type"]
                  }
                  Update: {
                    "author_id"?: string,"business_id"?: string,"client_op_id"?: string | null,"created_at"?: string,"id"?: string,"is_customer_visible"?: boolean,"message"?: string,"new_status"?: Database["public"]['Enums']["project_status"] | null,"old_status"?: Database["public"]['Enums']["project_status"] | null,"progress_percent"?: number | null,"project_id"?: string,"update_type"?: Database["public"]['Enums']["project_update_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_updates_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_updates_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_updates_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "actual_completion_date": string | null,"budget": number | null,"business_id": string,"cover_photo_path": string | null,"created_at": string,"created_by": string | null,"customer_id": string,"deleted_at": string | null,"description": string | null,"enquiry_id": string | null,"expected_completion_date": string | null,"id": string,"progress_percent": number,"project_number": string,"project_type": Database["public"]['Enums']["project_type"],"site_address": string | null,"site_lat": number | null,"site_lng": number | null,"start_date": string | null,"status": Database["public"]['Enums']["project_status"],"title": string,"updated_at": string
                  }
                  Insert: {
                    "actual_completion_date"?: string | null,"budget"?: number | null,"business_id"?: string,"cover_photo_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"deleted_at"?: string | null,"description"?: string | null,"enquiry_id"?: string | null,"expected_completion_date"?: string | null,"id"?: string,"progress_percent"?: number,"project_number"?: string,"project_type": Database["public"]['Enums']["project_type"],"site_address"?: string | null,"site_lat"?: number | null,"site_lng"?: number | null,"start_date"?: string | null,"status"?: Database["public"]['Enums']["project_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "actual_completion_date"?: string | null,"budget"?: number | null,"business_id"?: string,"cover_photo_path"?: string | null,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"deleted_at"?: string | null,"description"?: string | null,"enquiry_id"?: string | null,"expected_completion_date"?: string | null,"id"?: string,"progress_percent"?: number,"project_number"?: string,"project_type"?: Database["public"]['Enums']["project_type"],"site_address"?: string | null,"site_lat"?: number | null,"site_lng"?: number | null,"start_date"?: string | null,"status"?: Database["public"]['Enums']["project_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "projects_enquiry_id_fkey"
      columns: ["enquiry_id"]
isOneToOne: false
      referencedRelation: "enquiries"
      referencedColumns: ["id"]
    }
                  ]
                },"purchase_items": {
                  Row: {
                    "amount": number,"business_id": string,"id": string,"material_id": string,"purchase_id": string,"quantity": number,"unit_cost": number
                  }
                  Insert: {
                    "amount": number,"business_id": string,"id"?: string,"material_id": string,"purchase_id": string,"quantity": number,"unit_cost": number
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"id"?: string,"material_id"?: string,"purchase_id"?: string,"quantity"?: number,"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_items_material_id_fkey"
      columns: ["material_id"]
isOneToOne: false
      referencedRelation: "materials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_items_purchase_id_fkey"
      columns: ["purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["id"]
    }
                  ]
                },"purchases": {
                  Row: {
                    "business_id": string,"created_at": string,"created_by": string | null,"id": string,"invoice_reference": string | null,"notes": string | null,"purchase_date": string,"purchase_number": string,"supplier_id": string | null,"total_amount": number
                  }
                  Insert: {
                    "business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"invoice_reference"?: string | null,"notes"?: string | null,"purchase_date"?: string,"purchase_number"?: string,"supplier_id"?: string | null,"total_amount": number
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"invoice_reference"?: string | null,"notes"?: string | null,"purchase_date"?: string,"purchase_number"?: string,"supplier_id"?: string | null,"total_amount"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchases_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    }
                  ]
                },"quotation_items": {
                  Row: {
                    "amount": number,"business_id": string,"description": string | null,"id": string,"item_name": string,"material_id": string | null,"quantity": number,"quotation_id": string,"rate": number,"sort_order": number,"unit": string
                  }
                  Insert: {
                    "amount": number,"business_id": string,"description"?: string | null,"id"?: string,"item_name": string,"material_id"?: string | null,"quantity": number,"quotation_id": string,"rate": number,"sort_order"?: number,"unit"?: string
                  }
                  Update: {
                    "amount"?: number,"business_id"?: string,"description"?: string | null,"id"?: string,"item_name"?: string,"material_id"?: string | null,"quantity"?: number,"quotation_id"?: string,"rate"?: number,"sort_order"?: number,"unit"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotation_items_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotation_items_material_id_fkey"
      columns: ["material_id"]
isOneToOne: false
      referencedRelation: "materials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotation_items_quotation_id_fkey"
      columns: ["quotation_id"]
isOneToOne: false
      referencedRelation: "quotations"
      referencedColumns: ["id"]
    }
                  ]
                },"quotation_revisions": {
                  Row: {
                    "action": string,"actor_id": string | null,"business_id": string,"created_at": string,"customer_id": string | null,"id": string,"note": string | null,"quotation_id": string,"snapshot": NonNullable<Json>,"version": number
                  }
                  Insert: {
                    "action": string,"actor_id"?: string | null,"business_id": string,"created_at"?: string,"customer_id"?: string | null,"id"?: string,"note"?: string | null,"quotation_id": string,"snapshot": NonNullable<Json>,"version": number
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"business_id"?: string,"created_at"?: string,"customer_id"?: string | null,"id"?: string,"note"?: string | null,"quotation_id"?: string,"snapshot"?: NonNullable<Json>,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotation_revisions_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotation_revisions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotation_revisions_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotation_revisions_quotation_id_fkey"
      columns: ["quotation_id"]
isOneToOne: false
      referencedRelation: "quotations"
      referencedColumns: ["id"]
    }
                  ]
                },"quotations": {
                  Row: {
                    "additional_charges": number,"business_id": string,"created_at": string,"created_by": string | null,"customer_id": string,"deleted_at": string | null,"discount_amount": number,"expiry_date": string,"grand_total": number,"id": string,"items_subtotal": number,"labour_charges": number,"notes": string | null,"project_id": string | null,"quotation_date": string,"quotation_number": string,"responded_at": string | null,"responded_by": string | null,"response_note": string | null,"sent_at": string | null,"status": Database["public"]['Enums']["quotation_status"],"subtotal": number,"tax_amount": number,"tax_rate": number,"taxable_amount": number,"terms": string | null,"transport_charges": number,"updated_at": string,"version": number
                  }
                  Insert: {
                    "additional_charges"?: number,"business_id": string,"created_at"?: string,"created_by"?: string | null,"customer_id": string,"deleted_at"?: string | null,"discount_amount"?: number,"expiry_date": string,"grand_total"?: number,"id"?: string,"items_subtotal"?: number,"labour_charges"?: number,"notes"?: string | null,"project_id"?: string | null,"quotation_date"?: string,"quotation_number"?: string,"responded_at"?: string | null,"responded_by"?: string | null,"response_note"?: string | null,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["quotation_status"],"subtotal"?: number,"tax_amount"?: number,"tax_rate"?: number,"taxable_amount"?: number,"terms"?: string | null,"transport_charges"?: number,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "additional_charges"?: number,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"customer_id"?: string,"deleted_at"?: string | null,"discount_amount"?: number,"expiry_date"?: string,"grand_total"?: number,"id"?: string,"items_subtotal"?: number,"labour_charges"?: number,"notes"?: string | null,"project_id"?: string | null,"quotation_date"?: string,"quotation_number"?: string,"responded_at"?: string | null,"responded_by"?: string | null,"response_note"?: string | null,"sent_at"?: string | null,"status"?: Database["public"]['Enums']["quotation_status"],"subtotal"?: number,"tax_amount"?: number,"tax_rate"?: number,"taxable_amount"?: number,"terms"?: string | null,"transport_charges"?: number,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotations_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotations_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotations_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotations_responded_by_fkey"
      columns: ["responded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_permissions": {
                  Row: {
                    "business_id": string,"created_at": string,"granted_by": string | null,"id": string,"permission": string,"profile_id": string
                  }
                  Insert: {
                    "business_id"?: string,"created_at"?: string,"granted_by"?: string | null,"id"?: string,"permission": string,"profile_id": string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"granted_by"?: string | null,"id"?: string,"permission"?: string,"profile_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_permissions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_permissions_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_permissions_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_transactions": {
                  Row: {
                    "balance_after": number,"business_id": string,"created_at": string,"created_by": string | null,"id": string,"material_id": string,"project_id": string | null,"purchase_id": string | null,"quantity_change": number,"reason": string,"txn_type": Database["public"]['Enums']["stock_txn_type"],"unit_cost": number | null
                  }
                  Insert: {
                    "balance_after": number,"business_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"material_id": string,"project_id"?: string | null,"purchase_id"?: string | null,"quantity_change": number,"reason": string,"txn_type": Database["public"]['Enums']["stock_txn_type"],"unit_cost"?: number | null
                  }
                  Update: {
                    "balance_after"?: number,"business_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"material_id"?: string,"project_id"?: string | null,"purchase_id"?: string | null,"quantity_change"?: number,"reason"?: string,"txn_type"?: Database["public"]['Enums']["stock_txn_type"],"unit_cost"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_transactions_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_transactions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_transactions_material_id_fkey"
      columns: ["material_id"]
isOneToOne: false
      referencedRelation: "materials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_transactions_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_transactions_purchase_id_fkey"
      columns: ["purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "address": string | null,"business_id": string,"contact_person": string | null,"created_at": string,"deleted_at": string | null,"email": string | null,"gstin": string | null,"id": string,"name": string,"notes": string | null,"phone": string | null,"updated_at": string
                  }
                  Insert: {
                    "address"?: string | null,"business_id"?: string,"contact_person"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"gstin"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"business_id"?: string,"contact_person"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"gstin"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppliers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    }
                  ]
                },"worker_assignments": {
                  Row: {
                    "assigned_at": string,"assigned_by": string | null,"business_id": string,"id": string,"project_id": string,"role_on_project": string | null,"unassigned_at": string | null,"worker_id": string
                  }
                  Insert: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"business_id"?: string,"id"?: string,"project_id": string,"role_on_project"?: string | null,"unassigned_at"?: string | null,"worker_id": string
                  }
                  Update: {
                    "assigned_at"?: string,"assigned_by"?: string | null,"business_id"?: string,"id"?: string,"project_id"?: string,"role_on_project"?: string | null,"unassigned_at"?: string | null,"worker_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "worker_assignments_assigned_by_fkey"
      columns: ["assigned_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "worker_assignments_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "worker_assignments_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "worker_assignments_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "workers"
      referencedColumns: ["id"]
    }
                  ]
                },"workers": {
                  Row: {
                    "business_id": string,"created_at": string,"daily_wage": number | null,"deleted_at": string | null,"full_name": string,"id": string,"is_active": boolean,"joined_on": string | null,"notes": string | null,"phone": string | null,"profile_id": string | null,"trade": Database["public"]['Enums']["worker_trade"],"updated_at": string
                  }
                  Insert: {
                    "business_id"?: string,"created_at"?: string,"daily_wage"?: number | null,"deleted_at"?: string | null,"full_name": string,"id"?: string,"is_active"?: boolean,"joined_on"?: string | null,"notes"?: string | null,"phone"?: string | null,"profile_id"?: string | null,"trade"?: Database["public"]['Enums']["worker_trade"],"updated_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"created_at"?: string,"daily_wage"?: number | null,"deleted_at"?: string | null,"full_name"?: string,"id"?: string,"is_active"?: boolean,"joined_on"?: string | null,"notes"?: string | null,"phone"?: string | null,"profile_id"?: string | null,"trade"?: Database["public"]['Enums']["worker_trade"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workers_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "businesses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workers_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "cancel_invoice":
{ Args: { "p_invoice_id": string,"p_reason": string }; Returns: undefined
                           },
"convert_enquiry_to_project":
{ Args: { "p_budget"?: number,"p_enquiry_id": string,"p_expected_completion_date"?: string,"p_start_date"?: string,"p_title": string }; Returns: string
                           },
"create_invoice":
{ Args: { "p_additional_charges": number,"p_customer_id": string,"p_discount_amount": number,"p_due_date": string,"p_invoice_date": string,"p_items": Json,"p_labour_charges": number,"p_notes": string,"p_project_id": string,"p_quotation_id"?: string,"p_tax_rate": number,"p_terms": string,"p_transport_charges": number }; Returns: string
                           },
"create_invoice_from_quotation":
{ Args: { "p_due_date"?: string,"p_invoice_date"?: string,"p_quotation_id": string }; Returns: string
                           },
"delete_draft_quotation":
{ Args: { "p_quotation_id": string }; Returns: undefined
                           },
"expire_overdue_quotations":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"link_customer_profile":
{ Args: { "p_customer_id": string,"p_profile_id": string }; Returns: undefined
                           },
"mark_all_notifications_read":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"monthly_financials":
{ Args: { "p_months"?: number }; Returns: {
              "expenses": number,"month": string,"revenue": number
            }[]
                           },
"owner_dashboard_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"record_payment":
{ Args: { "p_amount": number,"p_invoice_id": string,"p_method": Database["public"]['Enums']["payment_method"],"p_notes"?: string,"p_payment_date": string,"p_transaction_reference"?: string }; Returns: string
                           },
"record_payment_adjustment":
{ Args: { "p_adjustment_type": Database["public"]['Enums']["payment_adjustment_type"],"p_amount": number,"p_payment_id": string,"p_reason": string }; Returns: string
                           },
"record_purchase":
{ Args: { "p_invoice_reference": string,"p_items": Json,"p_notes": string,"p_payment_method"?: Database["public"]['Enums']["payment_method"],"p_purchase_date": string,"p_record_expense"?: boolean,"p_supplier_id": string }; Returns: string
                           },
"record_stock_transaction":
{ Args: { "p_material_id": string,"p_project_id"?: string,"p_quantity": number,"p_reason": string,"p_txn_type": Database["public"]['Enums']["stock_txn_type"],"p_unit_cost"?: number }; Returns: string
                           },
"register_push_token":
{ Args: { "p_device_name"?: string,"p_platform": Database["public"]['Enums']["push_platform"],"p_token": string }; Returns: undefined
                           },
"respond_to_quotation":
{ Args: { "p_approve": boolean,"p_note"?: string,"p_quotation_id": string,"p_version": number }; Returns: undefined
                           },
"revise_quotation":
{ Args: { "p_note"?: string,"p_quotation_id": string }; Returns: number
                           },
"save_quotation":
{ Args: { "p_additional_charges": number,"p_customer_id": string,"p_discount_amount": number,"p_expiry_date": string,"p_items": Json,"p_labour_charges": number,"p_notes": string,"p_project_id": string,"p_quotation_date": string,"p_quotation_id": string,"p_tax_rate": number,"p_terms": string,"p_transport_charges": number }; Returns: string
                           },
"send_quotation":
{ Args: { "p_quotation_id": string }; Returns: undefined
                           },
"set_project_site_location":
{ Args: { "p_lat": number,"p_lng": number,"p_project_id": string }; Returns: undefined
                           },
"set_user_active":
{ Args: { "p_active": boolean,"p_profile_id": string }; Returns: undefined
                           },
"set_user_role":
{ Args: { "p_profile_id": string,"p_role": Database["public"]['Enums']["user_role"] }; Returns: undefined
                           },
"update_project_status":
{ Args: { "p_client_op_id"?: string,"p_customer_visible"?: boolean,"p_message"?: string,"p_progress"?: number,"p_project_id": string,"p_status"?: Database["public"]['Enums']["project_status"] }; Returns: string
                           }
          }
          Enums: {
            "app_language": "en"|"ta","appointment_status": "SCHEDULED"|"CONFIRMED"|"COMPLETED"|"CANCELLED","appointment_type": "SITE_VISIT"|"CUSTOMER_MEETING"|"INSTALLATION"|"OTHER","attendance_status": "PRESENT"|"ABSENT"|"HALF_DAY"|"LEAVE","enquiry_status": "NEW"|"CONTACTED"|"SITE_VISIT_SCHEDULED"|"QUOTATION_PENDING"|"CONVERTED"|"REJECTED","expense_category": "MATERIAL_PURCHASE"|"LABOUR"|"TRANSPORT"|"TOOLS"|"ELECTRICITY"|"WORKSHOP"|"RENT"|"MAINTENANCE"|"OTHER","file_kind": "PHOTO"|"DOCUMENT"|"VOICE_NOTE"|"DRAWING","file_stage": "REFERENCE"|"PROGRESS"|"COMPLETION","invoice_status": "ISSUED"|"PARTIALLY_PAID"|"PAID"|"CANCELLED","length_unit": "ft"|"in"|"mm"|"cm"|"m","material_category": "PLYWOOD"|"MDF"|"PARTICLE_BOARD"|"SOLID_WOOD"|"LAMINATE"|"VENEER"|"HARDWARE"|"HINGES"|"HANDLES"|"SCREWS"|"ADHESIVES"|"PAINTS"|"POLISH"|"GLASS"|"ACCESSORIES","material_request_status": "PENDING"|"APPROVED"|"REJECTED"|"FULFILLED","measurement_category": "DOOR"|"WINDOW"|"CUPBOARD"|"WARDROBE"|"KITCHEN_CABINET"|"TV_SHOWCASE"|"SHELF"|"TABLE"|"CUSTOM_FURNITURE","milestone_status": "PENDING"|"IN_PROGRESS"|"DONE","payment_adjustment_type": "REFUND"|"CORRECTION"|"REVERSAL","payment_method": "CASH"|"UPI"|"BANK_TRANSFER"|"CARD"|"OTHER","project_status": "ENQUIRY"|"PLANNING"|"MEASUREMENT"|"QUOTATION"|"APPROVED"|"MATERIAL_PROCUREMENT"|"IN_PROGRESS"|"INSTALLATION"|"COMPLETED"|"CANCELLED","project_type": "WOODEN_DOORS"|"WOODEN_WINDOWS"|"WARDROBES"|"CUPBOARDS"|"KITCHEN_INTERIORS"|"TV_SHOWCASES"|"BEDROOM_INTERIORS"|"PLYWOOD_FURNITURE"|"CUSTOM_FURNITURE"|"FULL_HOME_INTERIORS"|"OTHER","project_update_type": "NOTE"|"STATUS_CHANGE"|"PROGRESS"|"PHOTO"|"VOICE_NOTE"|"MILESTONE"|"TASK","push_platform": "ios"|"android"|"web","quotation_status": "DRAFT"|"SENT"|"APPROVED"|"REJECTED"|"EXPIRED","stock_txn_type": "OPENING"|"PURCHASE"|"CONSUMPTION"|"RETURN"|"ADJUSTMENT","task_priority": "LOW"|"MEDIUM"|"HIGH","task_status": "TODO"|"IN_PROGRESS"|"BLOCKED"|"DONE","user_role": "OWNER"|"STAFF"|"CUSTOMER","worker_trade": "CARPENTER"|"HELPER"|"POLISHER"|"INSTALLER"|"SUPERVISOR"|"DESIGNER"|"OTHER"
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
            "app_language": ["en", "ta"],"appointment_status": ["SCHEDULED", "CONFIRMED", "COMPLETED", "CANCELLED"],"appointment_type": ["SITE_VISIT", "CUSTOMER_MEETING", "INSTALLATION", "OTHER"],"attendance_status": ["PRESENT", "ABSENT", "HALF_DAY", "LEAVE"],"enquiry_status": ["NEW", "CONTACTED", "SITE_VISIT_SCHEDULED", "QUOTATION_PENDING", "CONVERTED", "REJECTED"],"expense_category": ["MATERIAL_PURCHASE", "LABOUR", "TRANSPORT", "TOOLS", "ELECTRICITY", "WORKSHOP", "RENT", "MAINTENANCE", "OTHER"],"file_kind": ["PHOTO", "DOCUMENT", "VOICE_NOTE", "DRAWING"],"file_stage": ["REFERENCE", "PROGRESS", "COMPLETION"],"invoice_status": ["ISSUED", "PARTIALLY_PAID", "PAID", "CANCELLED"],"length_unit": ["ft", "in", "mm", "cm", "m"],"material_category": ["PLYWOOD", "MDF", "PARTICLE_BOARD", "SOLID_WOOD", "LAMINATE", "VENEER", "HARDWARE", "HINGES", "HANDLES", "SCREWS", "ADHESIVES", "PAINTS", "POLISH", "GLASS", "ACCESSORIES"],"material_request_status": ["PENDING", "APPROVED", "REJECTED", "FULFILLED"],"measurement_category": ["DOOR", "WINDOW", "CUPBOARD", "WARDROBE", "KITCHEN_CABINET", "TV_SHOWCASE", "SHELF", "TABLE", "CUSTOM_FURNITURE"],"milestone_status": ["PENDING", "IN_PROGRESS", "DONE"],"payment_adjustment_type": ["REFUND", "CORRECTION", "REVERSAL"],"payment_method": ["CASH", "UPI", "BANK_TRANSFER", "CARD", "OTHER"],"project_status": ["ENQUIRY", "PLANNING", "MEASUREMENT", "QUOTATION", "APPROVED", "MATERIAL_PROCUREMENT", "IN_PROGRESS", "INSTALLATION", "COMPLETED", "CANCELLED"],"project_type": ["WOODEN_DOORS", "WOODEN_WINDOWS", "WARDROBES", "CUPBOARDS", "KITCHEN_INTERIORS", "TV_SHOWCASES", "BEDROOM_INTERIORS", "PLYWOOD_FURNITURE", "CUSTOM_FURNITURE", "FULL_HOME_INTERIORS", "OTHER"],"project_update_type": ["NOTE", "STATUS_CHANGE", "PROGRESS", "PHOTO", "VOICE_NOTE", "MILESTONE", "TASK"],"push_platform": ["ios", "android", "web"],"quotation_status": ["DRAFT", "SENT", "APPROVED", "REJECTED", "EXPIRED"],"stock_txn_type": ["OPENING", "PURCHASE", "CONSUMPTION", "RETURN", "ADJUSTMENT"],"task_priority": ["LOW", "MEDIUM", "HIGH"],"task_status": ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"],"user_role": ["OWNER", "STAFF", "CUSTOMER"],"worker_trade": ["CARPENTER", "HELPER", "POLISHER", "INSTALLER", "SUPERVISOR", "DESIGNER", "OTHER"]
          }
        }
} as const

