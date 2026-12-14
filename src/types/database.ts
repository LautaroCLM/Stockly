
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
            "arca_credentials": {
                  Row: {
                    "certificate_expires_at": string | null,"certificate_pem": string | null,"certificate_subject": string | null,"company_id": string,"csr_pem": string,"environment": string,"key_secret_id": string,"last_test_at": string | null,"last_test_message": string | null,"last_test_ok": boolean | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "certificate_expires_at"?: string | null,"certificate_pem"?: string | null,"certificate_subject"?: string | null,"company_id": string,"csr_pem": string,"environment": string,"key_secret_id": string,"last_test_at"?: string | null,"last_test_message"?: string | null,"last_test_ok"?: boolean | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "certificate_expires_at"?: string | null,"certificate_pem"?: string | null,"certificate_subject"?: string | null,"company_id"?: string,"csr_pem"?: string,"environment"?: string,"key_secret_id"?: string,"last_test_at"?: string | null,"last_test_message"?: string | null,"last_test_ok"?: boolean | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "arca_credentials_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"arca_numbering_locks": {
                  Row: {
                    "company_id": string,"environment": string,"invoice_id": string,"invoice_type": number,"locked_until": string,"point_of_sale": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"environment": string,"invoice_id": string,"invoice_type": number,"locked_until": string,"point_of_sale": number
                  }
                  Update: {
                    "company_id"?: string,"environment"?: string,"invoice_id"?: string,"invoice_type"?: number,"locked_until"?: string,"point_of_sale"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "arca_numbering_locks_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"arca_settings": {
                  Row: {
                    "activity_start_date": string | null,"company_id": string,"environment": string,"gross_income_number": string | null,"point_of_sale": number | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_start_date"?: string | null,"company_id": string,"environment"?: string,"gross_income_number"?: string | null,"point_of_sale"?: number | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_start_date"?: string | null,"company_id"?: string,"environment"?: string,"gross_income_number"?: string | null,"point_of_sale"?: number | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "arca_settings_company_id_fkey"
      columns: ["company_id"]
isOneToOne: true
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"arca_tokens": {
                  Row: {
                    "company_id": string,"environment": string,"expires_at": string,"service": string,"sign": string,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"environment": string,"expires_at": string,"service": string,"sign": string,"token": string
                  }
                  Update: {
                    "company_id"?: string,"environment"?: string,"expires_at"?: string,"service"?: string,"sign"?: string,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "arca_tokens_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance_records": {
                  Row: {
                    "check_in": string,"check_out": string | null,"company_id": string,"created_at": string,"created_by": string,"employee_id": string,"id": string,"reason": string | null,"source": string,"status": string,"updated_at": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "check_in": string,"check_out"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"employee_id": string,"id"?: string,"reason"?: string | null,"source"?: string,"status"?: string,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "check_in"?: string,"check_out"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"employee_id"?: string,"id"?: string,"reason"?: string | null,"source"?: string,"status"?: string,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_records_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_attendance_employee"
      columns: ["company_id","employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_role": string | null,"company_id": string | null,"created_at": string,"id": string,"new_data": Json | null,"old_data": Json | null,"performed_by": string | null,"record_id": string,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_role"?: string | null,"company_id"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"performed_by"?: string | null,"record_id": string,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor_role"?: string | null,"company_id"?: string | null,"created_at"?: string,"id"?: string,"new_data"?: Json | null,"old_data"?: Json | null,"performed_by"?: string | null,"record_id"?: string,"table_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_log_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_log_performed_by_fkey"
      columns: ["performed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_log_performed_by_fkey"
      columns: ["performed_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"cash_movements": {
                  Row: {
                    "amount": number,"company_id": string,"created_at": string,"created_by": string,"id": string,"movement_type": string,"reason": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"movement_type": string,"reason": string,"session_id": string
                  }
                  Update: {
                    "amount"?: number,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"movement_type"?: string,"reason"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cash_movements_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cash_movements_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "cash_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"cash_sessions": {
                  Row: {
                    "cash_in_amount": number | null,"cash_out_amount": number | null,"cash_refunds_amount": number | null,"cash_sales_amount": number | null,"closed_at": string | null,"closed_by": string | null,"closing_notes": string | null,"company_id": string,"counted_amount": number | null,"difference_amount": number | null,"expected_amount": number | null,"id": string,"opened_at": string,"opened_by": string,"opening_amount": number,"opening_notes": string | null,"other_payments": Json | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cash_in_amount"?: number | null,"cash_out_amount"?: number | null,"cash_refunds_amount"?: number | null,"cash_sales_amount"?: number | null,"closed_at"?: string | null,"closed_by"?: string | null,"closing_notes"?: string | null,"company_id": string,"counted_amount"?: number | null,"difference_amount"?: number | null,"expected_amount"?: number | null,"id"?: string,"opened_at"?: string,"opened_by": string,"opening_amount": number,"opening_notes"?: string | null,"other_payments"?: Json | null,"status"?: string
                  }
                  Update: {
                    "cash_in_amount"?: number | null,"cash_out_amount"?: number | null,"cash_refunds_amount"?: number | null,"cash_sales_amount"?: number | null,"closed_at"?: string | null,"closed_by"?: string | null,"closing_notes"?: string | null,"company_id"?: string,"counted_amount"?: number | null,"difference_amount"?: number | null,"expected_amount"?: number | null,"id"?: string,"opened_at"?: string,"opened_by"?: string,"opening_amount"?: number,"opening_notes"?: string | null,"other_payments"?: Json | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cash_sessions_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "company_id": string,"created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"commission_payments": {
                  Row: {
                    "amount": number,"company_id": string,"created_at": string,"created_by": string,"employee_id": string,"expense_id": string,"id": string,"period_from": string,"period_to": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"company_id": string,"created_at"?: string,"created_by": string,"employee_id": string,"expense_id": string,"id"?: string,"period_from": string,"period_to": string
                  }
                  Update: {
                    "amount"?: number,"company_id"?: string,"created_at"?: string,"created_by"?: string,"employee_id"?: string,"expense_id"?: string,"id"?: string,"period_from"?: string,"period_to"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "commission_payments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commission_payments_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: false
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_commission_payments_employee"
      columns: ["company_id","employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"companies": {
                  Row: {
                    "allow_negative_stock": boolean,"business_type": string,"created_at": string,"created_by": string,"currency": string,"expiry_warning_days": number,"food_kitchen_enabled": boolean,"id": string,"is_active": boolean,"name": string,"owner_id": string,"tax_id": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allow_negative_stock"?: boolean,"business_type"?: string,"created_at"?: string,"created_by": string,"currency"?: string,"expiry_warning_days"?: number,"food_kitchen_enabled"?: boolean,"id"?: string,"is_active"?: boolean,"name": string,"owner_id": string,"tax_id"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "allow_negative_stock"?: boolean,"business_type"?: string,"created_at"?: string,"created_by"?: string,"currency"?: string,"expiry_warning_days"?: number,"food_kitchen_enabled"?: boolean,"id"?: string,"is_active"?: boolean,"name"?: string,"owner_id"?: string,"tax_id"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "companies_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "companies_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "companies_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "companies_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"company_counters": {
                  Row: {
                    "company_id": string,"kind": string,"last_value": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"kind": string,"last_value"?: number,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"kind"?: string,"last_value"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_counters_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"company_invitations": {
                  Row: {
                    "accepted_at": string | null,"company_id": string,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string,"role": string,"status": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"company_id": string,"created_at"?: string,"email": string,"expires_at": string,"id"?: string,"invited_by": string,"role": string,"status"?: string,"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"company_id"?: string,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string,"role"?: string,"status"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_invitations_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"company_logos": {
                  Row: {
                    "company_id": string,"image": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"image": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"image"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_logos_company_id_fkey"
      columns: ["company_id"]
isOneToOne: true
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"company_members": {
                  Row: {
                    "company_id": string,"created_at": string,"id": string,"is_active": boolean,"joined_at": string,"role": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"joined_at"?: string,"role": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"joined_at"?: string,"role"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_members_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "company_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"company_module_permissions": {
                  Row: {
                    "company_id": string,"employee_level": string,"id": string,"module": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"employee_level": string,"id"?: string,"module": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"employee_level"?: string,"id"?: string,"module"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "company_module_permissions_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"credit_purchases": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"purchase_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"purchase_id": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"purchase_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "credit_purchases_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_credit_purchases_purchase"
      columns: ["company_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"customer_payments": {
                  Row: {
                    "amount": number,"cash_movement_id": string | null,"company_id": string,"created_at": string,"created_by": string,"customer_id": string,"id": string,"idempotency_key": string,"notes": string | null,"payments": NonNullable<Json>,"status": string,"void_cash_movement_id": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"cash_movement_id"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"customer_id": string,"id"?: string,"idempotency_key": string,"notes"?: string | null,"payments": NonNullable<Json>,"status"?: string,"void_cash_movement_id"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"cash_movement_id"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"customer_id"?: string,"id"?: string,"idempotency_key"?: string,"notes"?: string | null,"payments"?: NonNullable<Json>,"status"?: string,"void_cash_movement_id"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_payments_cash_movement_id_fkey"
      columns: ["cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_payments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_payments_void_cash_movement_id_fkey"
      columns: ["void_cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_customer_payments_customer"
      columns: ["company_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "address": string | null,"company_id": string,"created_at": string,"created_by": string | null,"email": string | null,"id": string,"identification_type": string,"is_active": boolean,"is_municipality": boolean,"name": string,"notes": string | null,"phone": string | null,"price_list_id": string | null,"tax_id": string | null,"updated_at": string,"vat_condition": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"company_id": string,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"id"?: string,"identification_type"?: string,"is_active"?: boolean,"is_municipality"?: boolean,"name": string,"notes"?: string | null,"phone"?: string | null,"price_list_id"?: string | null,"tax_id"?: string | null,"updated_at"?: string,"vat_condition"?: string
                  }
                  Update: {
                    "address"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string | null,"email"?: string | null,"id"?: string,"identification_type"?: string,"is_active"?: boolean,"is_municipality"?: boolean,"name"?: string,"notes"?: string | null,"phone"?: string | null,"price_list_id"?: string | null,"tax_id"?: string | null,"updated_at"?: string,"vat_condition"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customers_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_customers_price_list"
      columns: ["company_id","price_list_id"]
isOneToOne: false
      referencedRelation: "price_lists"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"document_counters": {
                  Row: {
                    "company_id": string,"doc_type": string,"last_number": number,"point_of_sale": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"doc_type": string,"last_number"?: number,"point_of_sale": number
                  }
                  Update: {
                    "company_id"?: string,"doc_type"?: string,"last_number"?: number,"point_of_sale"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_counters_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"document_items": {
                  Row: {
                    "company_id": string,"description": string,"document_id": string,"id": string,"line_total": number,"position": number,"product_id": string | null,"quantity": number,"serial_number": string | null,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"description": string,"document_id": string,"id"?: string,"line_total": number,"position": number,"product_id"?: string | null,"quantity": number,"serial_number"?: string | null,"unit_price": number
                  }
                  Update: {
                    "company_id"?: string,"description"?: string,"document_id"?: string,"id"?: string,"line_total"?: number,"position"?: number,"product_id"?: string | null,"quantity"?: number,"serial_number"?: string | null,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_document_items_document"
      columns: ["company_id","document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_document_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"document_settings": {
                  Row: {
                    "address": string | null,"company_id": string,"email": string | null,"footer_note": string | null,"phone": string | null,"point_of_sale": number,"tax_condition": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"company_id": string,"email"?: string | null,"footer_note"?: string | null,"phone"?: string | null,"point_of_sale"?: number,"tax_condition"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"company_id"?: string,"email"?: string | null,"footer_note"?: string | null,"phone"?: string | null,"point_of_sale"?: number,"tax_condition"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_settings_company_id_fkey"
      columns: ["company_id"]
isOneToOne: true
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"customer_address": string | null,"customer_id": string | null,"customer_name": string,"customer_phone": string | null,"customer_tax_id": string | null,"discount": number,"doc_number": number,"doc_type": string,"id": string,"issue_date": string,"notes": string | null,"point_of_sale": number,"show_prices": boolean,"status": string,"subtotal": number,"total": number,"valid_until": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null,"warranty_months": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"customer_address"?: string | null,"customer_id"?: string | null,"customer_name": string,"customer_phone"?: string | null,"customer_tax_id"?: string | null,"discount"?: number,"doc_number": number,"doc_type": string,"id"?: string,"issue_date": string,"notes"?: string | null,"point_of_sale": number,"show_prices"?: boolean,"status"?: string,"subtotal": number,"total": number,"valid_until"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null,"warranty_months"?: number | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"customer_address"?: string | null,"customer_id"?: string | null,"customer_name"?: string,"customer_phone"?: string | null,"customer_tax_id"?: string | null,"discount"?: number,"doc_number"?: number,"doc_type"?: string,"id"?: string,"issue_date"?: string,"notes"?: string | null,"point_of_sale"?: number,"show_prices"?: boolean,"status"?: string,"subtotal"?: number,"total"?: number,"valid_until"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null,"warranty_months"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_documents_customer"
      columns: ["company_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"employee_schedules": {
                  Row: {
                    "company_id": string,"employee_id": string,"end_time": string,"id": string,"start_time": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"employee_id": string,"end_time": string,"id"?: string,"start_time": string,"weekday": number
                  }
                  Update: {
                    "company_id"?: string,"employee_id"?: string,"end_time"?: string,"id"?: string,"start_time"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "employee_schedules_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_schedules_employee"
      columns: ["company_id","employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"employees": {
                  Row: {
                    "commission_percent": number | null,"company_id": string,"created_at": string,"created_by": string,"document_number": string | null,"full_name": string,"hire_date": string | null,"id": string,"job_title": string | null,"notes": string | null,"phone": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "commission_percent"?: number | null,"company_id": string,"created_at"?: string,"created_by": string,"document_number"?: string | null,"full_name": string,"hire_date"?: string | null,"id"?: string,"job_title"?: string | null,"notes"?: string | null,"phone"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "commission_percent"?: number | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"document_number"?: string | null,"full_name"?: string,"hire_date"?: string | null,"id"?: string,"job_title"?: string | null,"notes"?: string | null,"phone"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "employees_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"cash_movement_id": string | null,"category": string,"company_id": string,"created_at": string,"created_by": string,"description": string,"expense_date": string,"id": string,"machine_id": string | null,"payment_method": string,"status": string,"supplier_id": string | null,"void_cash_movement_id": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"cash_movement_id"?: string | null,"category": string,"company_id": string,"created_at"?: string,"created_by": string,"description": string,"expense_date": string,"id"?: string,"machine_id"?: string | null,"payment_method": string,"status"?: string,"supplier_id"?: string | null,"void_cash_movement_id"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"cash_movement_id"?: string | null,"category"?: string,"company_id"?: string,"created_at"?: string,"created_by"?: string,"description"?: string,"expense_date"?: string,"id"?: string,"machine_id"?: string | null,"payment_method"?: string,"status"?: string,"supplier_id"?: string | null,"void_cash_movement_id"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_cash_movement_id_fkey"
      columns: ["cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_void_cash_movement_id_fkey"
      columns: ["void_cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_expenses_machine"
      columns: ["company_id","machine_id"]
isOneToOne: false
      referencedRelation: "machines"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"food_combo_items": {
                  Row: {
                    "combo_id": string,"company_id": string,"product_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "combo_id": string,"company_id": string,"product_id": string,"quantity": number
                  }
                  Update: {
                    "combo_id"?: string,"company_id"?: string,"product_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_food_combo_items_combo"
      columns: ["company_id","combo_id"]
isOneToOne: false
      referencedRelation: "food_combos"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_food_combo_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"food_combos": {
                  Row: {
                    "company_id": string,"created_at": string,"id": string,"in_kitchen": boolean,"is_active": boolean,"name": string,"price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"id"?: string,"in_kitchen"?: boolean,"is_active"?: boolean,"name": string,"price": number,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"id"?: string,"in_kitchen"?: boolean,"is_active"?: boolean,"name"?: string,"price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "food_combos_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"food_group_buttons": {
                  Row: {
                    "combo_id": string | null,"company_id": string,"group_id": string,"id": string,"position": number,"product_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "combo_id"?: string | null,"company_id": string,"group_id": string,"id"?: string,"position"?: number,"product_id"?: string | null
                  }
                  Update: {
                    "combo_id"?: string | null,"company_id"?: string,"group_id"?: string,"id"?: string,"position"?: number,"product_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_food_buttons_combo"
      columns: ["company_id","combo_id"]
isOneToOne: false
      referencedRelation: "food_combos"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_food_buttons_group"
      columns: ["company_id","group_id"]
isOneToOne: false
      referencedRelation: "food_groups"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_food_buttons_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"food_groups": {
                  Row: {
                    "company_id": string,"created_at": string,"id": string,"name": string,"position": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"id"?: string,"name": string,"position"?: number,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"id"?: string,"name"?: string,"position"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "food_groups_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"food_kitchen_products": {
                  Row: {
                    "company_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"product_id": string
                  }
                  Update: {
                    "company_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_food_kitchen_product"
      columns: ["company_id","product_id"]
isOneToOne: true
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"food_orders": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"customer_name": string | null,"id": string,"lines": NonNullable<Json>,"notes": string | null,"order_date": string,"order_number": number,"sale_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"customer_name"?: string | null,"id"?: string,"lines"?: NonNullable<Json>,"notes"?: string | null,"order_date": string,"order_number": number,"sale_id": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"customer_name"?: string | null,"id"?: string,"lines"?: NonNullable<Json>,"notes"?: string | null,"order_date"?: string,"order_number"?: number,"sale_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_food_orders_sale"
      columns: ["company_id","sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"invoice_items": {
                  Row: {
                    "company_id": string,"description": string,"id": string,"invoice_id": string,"line_total": number,"position": number,"quantity": number,"sale_item_id": string | null,"unit_price": number,"vat_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"description": string,"id"?: string,"invoice_id": string,"line_total": number,"position": number,"quantity": number,"sale_item_id"?: string | null,"unit_price": number,"vat_rate": number
                  }
                  Update: {
                    "company_id"?: string,"description"?: string,"id"?: string,"invoice_id"?: string,"line_total"?: number,"position"?: number,"quantity"?: number,"sale_item_id"?: string | null,"unit_price"?: number,"vat_rate"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_invoice_items_invoice"
      columns: ["company_id","invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_invoice_items_sale_item"
      columns: ["company_id","sale_item_id"]
isOneToOne: false
      referencedRelation: "sale_items"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"invoice_vat_lines": {
                  Row: {
                    "arca_vat_id": number,"base_amount": number,"company_id": string,"invoice_id": string,"vat_amount": number,"vat_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "arca_vat_id": number,"base_amount": number,"company_id": string,"invoice_id": string,"vat_amount": number,"vat_rate": number
                  }
                  Update: {
                    "arca_vat_id"?: number,"base_amount"?: number,"company_id"?: string,"invoice_id"?: string,"vat_amount"?: number,"vat_rate"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_invoice_vat_invoice"
      columns: ["company_id","invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "arca_message": string | null,"associated_invoice_id": string | null,"attempt_number": number | null,"authorized_at": string | null,"cae": string | null,"cae_expires_at": string | null,"company_id": string,"created_at": string,"created_by": string,"discount": number,"environment": string,"id": string,"invoice_type": number,"issue_date": string,"kind": string,"letter": string,"net_amount": number,"number": number | null,"point_of_sale": number,"receiver_address": string | null,"receiver_doc_number": string,"receiver_doc_type": number,"receiver_name": string,"receiver_vat_condition": string,"receiver_vat_condition_id": number,"sale_id": string,"sale_return_id": string | null,"status": string,"subtotal": number,"total_amount": number,"updated_at": string,"vat_amount": number
                  }
                  ComputedFields: never
                  Insert: {
                    "arca_message"?: string | null,"associated_invoice_id"?: string | null,"attempt_number"?: number | null,"authorized_at"?: string | null,"cae"?: string | null,"cae_expires_at"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"discount": number,"environment": string,"id"?: string,"invoice_type": number,"issue_date": string,"kind"?: string,"letter": string,"net_amount": number,"number"?: number | null,"point_of_sale": number,"receiver_address"?: string | null,"receiver_doc_number": string,"receiver_doc_type": number,"receiver_name": string,"receiver_vat_condition": string,"receiver_vat_condition_id": number,"sale_id": string,"sale_return_id"?: string | null,"status"?: string,"subtotal": number,"total_amount": number,"updated_at"?: string,"vat_amount": number
                  }
                  Update: {
                    "arca_message"?: string | null,"associated_invoice_id"?: string | null,"attempt_number"?: number | null,"authorized_at"?: string | null,"cae"?: string | null,"cae_expires_at"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"discount"?: number,"environment"?: string,"id"?: string,"invoice_type"?: number,"issue_date"?: string,"kind"?: string,"letter"?: string,"net_amount"?: number,"number"?: number | null,"point_of_sale"?: number,"receiver_address"?: string | null,"receiver_doc_number"?: string,"receiver_doc_type"?: number,"receiver_name"?: string,"receiver_vat_condition"?: string,"receiver_vat_condition_id"?: number,"sale_id"?: string,"sale_return_id"?: string | null,"status"?: string,"subtotal"?: number,"total_amount"?: number,"updated_at"?: string,"vat_amount"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_invoices_associated"
      columns: ["company_id","associated_invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_invoices_sale"
      columns: ["company_id","sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_invoices_sale_return"
      columns: ["company_id","sale_return_id"]
isOneToOne: false
      referencedRelation: "sale_returns"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "invoices_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"machine_expense_details": {
                  Row: {
                    "company_id": string,"created_at": string,"expense_id": string,"hour_meter": number | null,"liters": number | null,"maintenance_kind": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"expense_id": string,"hour_meter"?: number | null,"liters"?: number | null,"maintenance_kind"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"expense_id"?: string,"hour_meter"?: number | null,"liters"?: number | null,"maintenance_kind"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "machine_expense_details_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "machine_expense_details_expense_id_fkey"
      columns: ["expense_id"]
isOneToOne: true
      referencedRelation: "expenses"
      referencedColumns: ["id"]
    }
                  ]
                },"machine_jobs": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"customer_name": string | null,"end_time": string | null,"hours": number,"id": string,"job_date": string,"machine_id": string,"notes": string | null,"operator_name": string | null,"price_per_hour": number,"start_time": string | null,"status": string,"total": number | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"customer_name"?: string | null,"end_time"?: string | null,"hours": number,"id"?: string,"job_date": string,"machine_id": string,"notes"?: string | null,"operator_name"?: string | null,"price_per_hour"?: number,"start_time"?: string | null,"status"?: string,"total"?: never,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"customer_name"?: string | null,"end_time"?: string | null,"hours"?: number,"id"?: string,"job_date"?: string,"machine_id"?: string,"notes"?: string | null,"operator_name"?: string | null,"price_per_hour"?: number,"start_time"?: string | null,"status"?: string,"total"?: never,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_machine_jobs_machine"
      columns: ["company_id","machine_id"]
isOneToOne: false
      referencedRelation: "machines"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "machine_jobs_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"machines": {
                  Row: {
                    "brand": string | null,"company_id": string,"created_at": string,"created_by": string,"id": string,"identifier": string | null,"machine_type": string,"model": string | null,"model_year": number | null,"name": string,"notes": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "brand"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"identifier"?: string | null,"machine_type": string,"model"?: string | null,"model_year"?: number | null,"name": string,"notes"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "brand"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"identifier"?: string | null,"machine_type"?: string,"model"?: string | null,"model_year"?: number | null,"name"?: string,"notes"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "machines_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"movement_costs": {
                  Row: {
                    "company_id": string,"movement_id": string,"total_cost": number,"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"movement_id": string,"total_cost"?: number,"unit_cost"?: number
                  }
                  Update: {
                    "company_id"?: string,"movement_id"?: string,"total_cost"?: number,"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_movement_costs_movement"
      columns: ["company_id","movement_id"]
isOneToOne: true
      referencedRelation: "stock_movements"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "movement_costs_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"operation_idempotency": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"expires_at": string,"id": string,"idempotency_key": string,"operation_type": string,"request_hash": string,"response_payload": Json | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"expires_at"?: string,"id"?: string,"idempotency_key": string,"operation_type": string,"request_hash": string,"response_payload"?: Json | null,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"expires_at"?: string,"id"?: string,"idempotency_key"?: string,"operation_type"?: string,"request_hash"?: string,"response_payload"?: Json | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "operation_idempotency_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "operation_idempotency_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "operation_idempotency_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"platform_company_payments": {
                  Row: {
                    "amount": number | null,"company_id": string,"created_at": string,"created_by": string | null,"id": string,"notes": string | null,"paid_on": string,"period": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"company_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"paid_on": string,"period": string
                  }
                  Update: {
                    "amount"?: number | null,"company_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"notes"?: string | null,"paid_on"?: string,"period"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "platform_company_payments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_company_status": {
                  Row: {
                    "billing_mode": string,"billing_since": string,"company_id": string,"grace_days": number,"suspend_reason": string | null,"suspended_at": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_mode"?: string,"billing_since"?: string,"company_id": string,"grace_days"?: number,"suspend_reason"?: string | null,"suspended_at"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "billing_mode"?: string,"billing_since"?: string,"company_id"?: string,"grace_days"?: number,"suspend_reason"?: string | null,"suspended_at"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "platform_company_status_company_id_fkey"
      columns: ["company_id"]
isOneToOne: true
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_user_status": {
                  Row: {
                    "suspend_reason": string | null,"suspended_at": string | null,"updated_at": string,"updated_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "suspend_reason"?: string | null,"suspended_at"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "suspend_reason"?: string | null,"suspended_at"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"price_change_batches": {
                  Row: {
                    "category_ids": (string)[],"company_id": string,"created_at": string,"created_by": string,"id": string,"items_count": number,"note": string | null,"percent": number,"reverted_at": string | null,"reverted_by": string | null,"reverted_items": number | null,"rounding_step": number,"status": string,"supplier_ids": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "category_ids"?: (string)[],"company_id": string,"created_at"?: string,"created_by": string,"id": string,"items_count": number,"note"?: string | null,"percent": number,"reverted_at"?: string | null,"reverted_by"?: string | null,"reverted_items"?: number | null,"rounding_step": number,"status"?: string,"supplier_ids"?: (string)[]
                  }
                  Update: {
                    "category_ids"?: (string)[],"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"items_count"?: number,"note"?: string | null,"percent"?: number,"reverted_at"?: string | null,"reverted_by"?: string | null,"reverted_items"?: number | null,"rounding_step"?: number,"status"?: string,"supplier_ids"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "price_change_batches_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"price_change_items": {
                  Row: {
                    "batch_id": string,"company_id": string,"id": string,"new_price": number,"old_price": number,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"company_id": string,"id"?: string,"new_price": number,"old_price": number,"product_id": string
                  }
                  Update: {
                    "batch_id"?: string,"company_id"?: string,"id"?: string,"new_price"?: number,"old_price"?: number,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_price_change_items_batch"
      columns: ["company_id","batch_id"]
isOneToOne: false
      referencedRelation: "price_change_batches"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_price_change_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"price_list_items": {
                  Row: {
                    "company_id": string,"price": number,"price_list_id": string,"product_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"price": number,"price_list_id": string,"product_id": string,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"price"?: number,"price_list_id"?: string,"product_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_price_list_items_list"
      columns: ["company_id","price_list_id"]
isOneToOne: false
      referencedRelation: "price_lists"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_price_list_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"price_lists": {
                  Row: {
                    "adjustment_percent": number,"company_id": string,"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"name": string,"rounding_step": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "adjustment_percent": number,"company_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"rounding_step"?: number,"updated_at"?: string
                  }
                  Update: {
                    "adjustment_percent"?: number,"company_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"rounding_step"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "price_lists_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"product_costs": {
                  Row: {
                    "company_id": string,"cost_price": number,"product_id": string,"updated_at": string,"updated_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"cost_price"?: number,"product_id": string,"updated_at"?: string,"updated_by": string
                  }
                  Update: {
                    "company_id"?: string,"cost_price"?: number,"product_id"?: string,"updated_at"?: string,"updated_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_product_costs_product"
      columns: ["company_id","product_id"]
isOneToOne: true
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "product_costs_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_costs_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_costs_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"product_stock": {
                  Row: {
                    "company_id": string,"product_id": string,"quantity": number,"updated_at": string,"warehouse_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"product_id": string,"quantity"?: number,"updated_at"?: string,"warehouse_id": string
                  }
                  Update: {
                    "company_id"?: string,"product_id"?: string,"quantity"?: number,"updated_at"?: string,"warehouse_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_product_stock_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_product_stock_warehouse"
      columns: ["company_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"products": {
                  Row: {
                    "barcode": string | null,"category_id": string | null,"company_id": string,"created_at": string,"current_stock": number,"description": string | null,"food_only": boolean,"id": string,"is_active": boolean,"min_stock": number,"name": string,"selling_price": number,"sku": string,"supplier_id": string | null,"tracks_expiry": boolean,"tracks_stock": boolean,"unit": string,"updated_at": string,"vat_rate": number
                  }
                  ComputedFields: never
                  Insert: {
                    "barcode"?: string | null,"category_id"?: string | null,"company_id": string,"created_at"?: string,"current_stock"?: number,"description"?: string | null,"food_only"?: boolean,"id"?: string,"is_active"?: boolean,"min_stock"?: number,"name": string,"selling_price"?: number,"sku": string,"supplier_id"?: string | null,"tracks_expiry"?: boolean,"tracks_stock"?: boolean,"unit"?: string,"updated_at"?: string,"vat_rate"?: number
                  }
                  Update: {
                    "barcode"?: string | null,"category_id"?: string | null,"company_id"?: string,"created_at"?: string,"current_stock"?: number,"description"?: string | null,"food_only"?: boolean,"id"?: string,"is_active"?: boolean,"min_stock"?: number,"name"?: string,"selling_price"?: number,"sku"?: string,"supplier_id"?: string | null,"tracks_expiry"?: boolean,"tracks_stock"?: boolean,"unit"?: string,"updated_at"?: string,"vat_rate"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_products_category"
      columns: ["company_id","category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_products_supplier"
      columns: ["company_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "products_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"purchase_items": {
                  Row: {
                    "company_id": string,"created_at": string,"expires_on": string | null,"id": string,"lot_code": string | null,"product_id": string,"purchase_id": string,"quantity": number,"subtotal": number,"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"lot_code"?: string | null,"product_id": string,"purchase_id": string,"quantity": number,"subtotal": number,"unit_cost": number
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"lot_code"?: string | null,"product_id"?: string,"purchase_id"?: string,"quantity"?: number,"subtotal"?: number,"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_purchase_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_purchase_items_purchase"
      columns: ["company_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "purchase_items_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"purchases": {
                  Row: {
                    "cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"company_id": string,"created_at": string,"created_by": string,"id": string,"invoice_number": string | null,"notes": string | null,"purchase_date": string,"purchase_number": string,"status": string,"subtotal": number,"supplier_id": string,"total_amount": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"invoice_number"?: string | null,"notes"?: string | null,"purchase_date": string,"purchase_number": string,"status"?: string,"subtotal": number,"supplier_id": string,"total_amount": number
                  }
                  Update: {
                    "cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"invoice_number"?: string | null,"notes"?: string | null,"purchase_date"?: string,"purchase_number"?: string,"status"?: string,"subtotal"?: number,"supplier_id"?: string,"total_amount"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_purchases_supplier"
      columns: ["company_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "purchases_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchases_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"sale_items": {
                  Row: {
                    "combo_id": string | null,"company_id": string,"created_at": string,"description": string | null,"id": string,"product_id": string | null,"quantity": number,"sale_id": string,"subtotal": number,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "combo_id"?: string | null,"company_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"product_id"?: string | null,"quantity": number,"sale_id": string,"subtotal": number,"unit_price": number
                  }
                  Update: {
                    "combo_id"?: string | null,"company_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"product_id"?: string | null,"quantity"?: number,"sale_id"?: string,"subtotal"?: number,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_sale_items_combo"
      columns: ["company_id","combo_id"]
isOneToOne: false
      referencedRelation: "food_combos"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_sale_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_sale_items_sale"
      columns: ["company_id","sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "sale_items_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"sale_return_items": {
                  Row: {
                    "amount": number,"company_id": string,"id": string,"product_id": string | null,"quantity": number,"return_id": string,"sale_item_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"company_id": string,"id"?: string,"product_id"?: string | null,"quantity": number,"return_id": string,"sale_item_id": string
                  }
                  Update: {
                    "amount"?: number,"company_id"?: string,"id"?: string,"product_id"?: string | null,"quantity"?: number,"return_id"?: string,"sale_item_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_sale_return_items_return"
      columns: ["company_id","return_id"]
isOneToOne: false
      referencedRelation: "sale_returns"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_sale_return_items_sale_item"
      columns: ["company_id","sale_item_id"]
isOneToOne: false
      referencedRelation: "sale_items"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "sale_return_items_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"sale_returns": {
                  Row: {
                    "cash_session_id": string,"company_id": string,"created_at": string,"created_by": string,"id": string,"idempotency_key": string,"reason": string,"refund_amount": number,"return_number": string,"sale_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cash_session_id": string,"company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"idempotency_key": string,"reason": string,"refund_amount": number,"return_number": string,"sale_id": string
                  }
                  Update: {
                    "cash_session_id"?: string,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"idempotency_key"?: string,"reason"?: string,"refund_amount"?: number,"return_number"?: string,"sale_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_sale_returns_sale"
      columns: ["company_id","sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "sale_returns_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"sales": {
                  Row: {
                    "cancel_reason": string | null,"cancelled_at": string | null,"cancelled_by": string | null,"company_id": string,"created_at": string,"created_by": string,"customer_id": string | null,"discount": number,"id": string,"notes": string | null,"payments": NonNullable<Json>,"price_list_id": string | null,"sale_number": string,"seller_commission_percent": number | null,"seller_employee_id": string | null,"status": string,"subtotal": number,"total_amount": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"customer_id"?: string | null,"discount"?: number,"id"?: string,"notes"?: string | null,"payments"?: NonNullable<Json>,"price_list_id"?: string | null,"sale_number": string,"seller_commission_percent"?: number | null,"seller_employee_id"?: string | null,"status"?: string,"subtotal": number,"total_amount": number
                  }
                  Update: {
                    "cancel_reason"?: string | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"customer_id"?: string | null,"discount"?: number,"id"?: string,"notes"?: string | null,"payments"?: NonNullable<Json>,"price_list_id"?: string | null,"sale_number"?: string,"seller_commission_percent"?: number | null,"seller_employee_id"?: string | null,"status"?: string,"subtotal"?: number,"total_amount"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_sales_customer"
      columns: ["company_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_sales_price_list"
      columns: ["company_id","price_list_id"]
isOneToOne: false
      referencedRelation: "price_lists"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_sales_seller"
      columns: ["company_id","seller_employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "sales_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"service_order_payments": {
                  Row: {
                    "amount": number,"cash_movement_id": string | null,"company_id": string,"created_at": string,"created_by": string,"id": string,"kind": string,"notes": string | null,"order_id": string,"payment_date": string,"payment_method": string,"status": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"cash_movement_id"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"kind": string,"notes"?: string | null,"order_id": string,"payment_date": string,"payment_method": string,"status"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"cash_movement_id"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: string,"notes"?: string | null,"order_id"?: string,"payment_date"?: string,"payment_method"?: string,"status"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_service_payments_order"
      columns: ["company_id","order_id"]
isOneToOne: false
      referencedRelation: "service_orders"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "service_order_payments_cash_movement_id_fkey"
      columns: ["cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "service_order_payments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"service_orders": {
                  Row: {
                    "address": string | null,"client_name": string | null,"client_phone": string | null,"company_id": string,"created_at": string,"created_by": string,"description": string | null,"due_date": string | null,"expedient_number": string | null,"id": string,"kind": string,"notes": string | null,"order_date": string,"order_number": number,"paid_total": number,"purchase_order": string | null,"status": string,"total": number,"updated_at": string,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"client_name"?: string | null,"client_phone"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"description"?: string | null,"due_date"?: string | null,"expedient_number"?: string | null,"id"?: string,"kind": string,"notes"?: string | null,"order_date": string,"order_number": number,"paid_total"?: number,"purchase_order"?: string | null,"status"?: string,"total": number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"client_name"?: string | null,"client_phone"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"description"?: string | null,"due_date"?: string | null,"expedient_number"?: string | null,"id"?: string,"kind"?: string,"notes"?: string | null,"order_date"?: string,"order_number"?: number,"paid_total"?: number,"purchase_order"?: string | null,"status"?: string,"total"?: number,"updated_at"?: string,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_orders_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_lot_allocations": {
                  Row: {
                    "company_id": string,"created_at": string,"direction": string,"id": string,"lot_id": string,"movement_id": string,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"direction": string,"id"?: string,"lot_id": string,"movement_id": string,"quantity": number
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"direction"?: string,"id"?: string,"lot_id"?: string,"movement_id"?: string,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_lot_alloc_lot"
      columns: ["company_id","lot_id"]
isOneToOne: false
      referencedRelation: "stock_lots"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_lot_alloc_movement"
      columns: ["company_id","movement_id"]
isOneToOne: false
      referencedRelation: "stock_movements"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"stock_lots": {
                  Row: {
                    "company_id": string,"created_at": string,"expires_on": string | null,"id": string,"initial_quantity": number,"lot_code": string | null,"product_id": string,"purchase_id": string | null,"remaining_quantity": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"initial_quantity"?: number,"lot_code"?: string | null,"product_id": string,"purchase_id"?: string | null,"remaining_quantity"?: number,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"expires_on"?: string | null,"id"?: string,"initial_quantity"?: number,"lot_code"?: string | null,"product_id"?: string,"purchase_id"?: string | null,"remaining_quantity"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_stock_lots_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_stock_lots_purchase"
      columns: ["company_id","purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "stock_lots_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"direction": string,"expires_on": string | null,"id": string,"lot_code": string | null,"new_stock": number,"notes": string | null,"previous_stock": number,"product_id": string,"quantity": number,"reason": string,"reference_doc": string | null,"reference_purchase_id": string | null,"reference_sale_id": string | null,"warehouse_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"direction": string,"expires_on"?: string | null,"id"?: string,"lot_code"?: string | null,"new_stock": number,"notes"?: string | null,"previous_stock": number,"product_id": string,"quantity": number,"reason": string,"reference_doc"?: string | null,"reference_purchase_id"?: string | null,"reference_sale_id"?: string | null,"warehouse_id": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"direction"?: string,"expires_on"?: string | null,"id"?: string,"lot_code"?: string | null,"new_stock"?: number,"notes"?: string | null,"previous_stock"?: number,"product_id"?: string,"quantity"?: number,"reason"?: string,"reference_doc"?: string | null,"reference_purchase_id"?: string | null,"reference_sale_id"?: string | null,"warehouse_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_stock_movements_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_stock_movements_purchase"
      columns: ["company_id","reference_purchase_id"]
isOneToOne: false
      referencedRelation: "purchases"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_stock_movements_sale"
      columns: ["company_id","reference_sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_stock_movements_warehouse"
      columns: ["company_id","warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "stock_movements_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_transfer_items": {
                  Row: {
                    "company_id": string,"id": string,"product_id": string,"quantity": number,"transfer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"id"?: string,"product_id": string,"quantity": number,"transfer_id": string
                  }
                  Update: {
                    "company_id"?: string,"id"?: string,"product_id"?: string,"quantity"?: number,"transfer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_transfer_items_product"
      columns: ["company_id","product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_transfer_items_transfer"
      columns: ["company_id","transfer_id"]
isOneToOne: false
      referencedRelation: "stock_transfers"
      referencedColumns: ["company_id","id"]
    }
                  ]
                },"stock_transfers": {
                  Row: {
                    "company_id": string,"created_at": string,"created_by": string,"from_warehouse_id": string,"id": string,"idempotency_key": string,"notes": string | null,"to_warehouse_id": string,"transfer_number": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"created_by": string,"from_warehouse_id": string,"id"?: string,"idempotency_key": string,"notes"?: string | null,"to_warehouse_id": string,"transfer_number": string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"created_by"?: string,"from_warehouse_id"?: string,"id"?: string,"idempotency_key"?: string,"notes"?: string | null,"to_warehouse_id"?: string,"transfer_number"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_stock_transfers_from"
      columns: ["company_id","from_warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "fk_stock_transfers_to"
      columns: ["company_id","to_warehouse_id"]
isOneToOne: false
      referencedRelation: "warehouses"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "stock_transfers_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"supplier_payments": {
                  Row: {
                    "amount": number,"cash_movement_id": string | null,"company_id": string,"created_at": string,"created_by": string,"id": string,"idempotency_key": string,"notes": string | null,"payments": NonNullable<Json>,"status": string,"supplier_id": string,"void_cash_movement_id": string | null,"void_reason": string | null,"voided_at": string | null,"voided_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"cash_movement_id"?: string | null,"company_id": string,"created_at"?: string,"created_by": string,"id"?: string,"idempotency_key": string,"notes"?: string | null,"payments": NonNullable<Json>,"status"?: string,"supplier_id": string,"void_cash_movement_id"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"cash_movement_id"?: string | null,"company_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"idempotency_key"?: string,"notes"?: string | null,"payments"?: NonNullable<Json>,"status"?: string,"supplier_id"?: string,"void_cash_movement_id"?: string | null,"void_reason"?: string | null,"voided_at"?: string | null,"voided_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_supplier_payments_supplier"
      columns: ["company_id","supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["company_id","id"]
    },{
      foreignKeyName: "supplier_payments_cash_movement_id_fkey"
      columns: ["cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_payments_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_payments_void_cash_movement_id_fkey"
      columns: ["void_cash_movement_id"]
isOneToOne: false
      referencedRelation: "cash_movements"
      referencedColumns: ["id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "address": string | null,"company_id": string,"contact_name": string | null,"created_at": string,"email": string | null,"id": string,"is_active": boolean,"name": string,"phone": string | null,"tax_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"company_id": string,"contact_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"phone"?: string | null,"tax_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"company_id"?: string,"contact_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"phone"?: string | null,"tax_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppliers_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"user_preferences": {
                  Row: {
                    "created_at": string,"hidden_routes": (string)[],"menu_order": (string)[],"shortcuts": (string)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hidden_routes"?: (string)[],"menu_order"?: (string)[],"shortcuts"?: (string)[],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"hidden_routes"?: (string)[],"menu_order"?: (string)[],"shortcuts"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles_public"
      referencedColumns: ["id"]
    }
                  ]
                },"warehouses": {
                  Row: {
                    "company_id": string,"created_at": string,"id": string,"is_active": boolean,"is_default": boolean,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "company_id"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "warehouses_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "profiles_public": {
                  Row: {
                    "full_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                           "full_name"?: string | null,"id"?: string | null
                         }
                        Update: {
                           "full_name"?: string | null,"id"?: string | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "accept_company_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"apply_price_change":
{ Args: { "p_batch_id": string,"p_category_ids"?: (string)[],"p_company_id": string,"p_excluded_ids"?: (string)[],"p_note"?: string,"p_percent": number,"p_step": number,"p_supplier_ids"?: (string)[] }; Returns: Json
                           },
"arca_admin_context":
{ Args: { "p_company_id": string }; Returns: Json
                           },
"arca_get_credentials":
{ Args: { "p_company_id": string,"p_environment": string }; Returns: Json
                           },
"arca_get_invoice":
{ Args: { "p_invoice_id": string }; Returns: Json
                           },
"arca_get_token":
{ Args: { "p_company_id": string,"p_environment": string,"p_service": string }; Returns: Json
                           },
"arca_invoice_context":
{ Args: { "p_company_id": string,"p_invoice_id": string }; Returns: Json
                           },
"arca_lock_numbering":
{ Args: { "p_invoice_id": string,"p_seconds": number }; Returns: boolean
                           },
"arca_set_invoice_attempt":
{ Args: { "p_invoice_id": string,"p_number": number }; Returns: undefined
                           },
"arca_store_certificate":
{ Args: { "p_certificate_pem": string,"p_company_id": string,"p_environment": string,"p_expires_at": string,"p_subject": string,"p_user_id": string }; Returns: undefined
                           },
"arca_store_csr":
{ Args: { "p_company_id": string,"p_csr_pem": string,"p_environment": string,"p_private_key_pem": string,"p_user_id": string }; Returns: undefined
                           },
"arca_store_invoice_result":
{ Args: { "p_cae": string,"p_cae_expires_at": string,"p_invoice_id": string,"p_message": string,"p_number": number,"p_status": string }; Returns: undefined
                           },
"arca_store_test_result":
{ Args: { "p_company_id": string,"p_environment": string,"p_message": string,"p_ok": boolean }; Returns: undefined
                           },
"arca_store_token":
{ Args: { "p_company_id": string,"p_environment": string,"p_expires_at": string,"p_service": string,"p_sign": string,"p_token": string }; Returns: undefined
                           },
"arca_unlock_numbering":
{ Args: { "p_invoice_id": string }; Returns: undefined
                           },
"attendance_report":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "days_worked": number,"employee_id": string,"employee_name": string,"late_count": number,"open_count": number,"scheduled_minutes": number,"worked_minutes": number
            }[]
                           },
"bulk_update_prices":
{ Args: { "p_category_id"?: string,"p_company_id": string,"p_fixed_delta"?: number,"p_percentage"?: number,"p_product_ids"?: (string)[] }; Returns: number
                           },
"cancel_purchase":
{ Args: { "p_company_id": string,"p_purchase_id": string,"p_reason": string }; Returns: Json
                           },
"cancel_sale":
{ Args: { "p_company_id": string,"p_reason": string,"p_sale_id": string }; Returns: Json
                           },
"cash_session_summary":
{ Args: { "p_company_id": string,"p_session_id": string }; Returns: Json
                           },
"clear_inventory":
{ Args: { "p_company_id": string,"p_confirm_name": string,"p_limit"?: number,"p_mode": string }; Returns: Json
                           },
"clock_in":
{ Args: { "p_company_id": string,"p_employee_id": string }; Returns: string
                           },
"clock_out":
{ Args: { "p_company_id": string,"p_employee_id": string }; Returns: string
                           },
"clock_roster":
{ Args: { "p_company_id": string,"p_since": string,"p_weekday": number }; Returns: {
              "employee_id": string,"full_name": string,"job_title": string,"records": Json,"schedule": Json
            }[]
                           },
"close_cash_session":
{ Args: { "p_company_id": string,"p_counted_amount": number,"p_notes"?: string,"p_session_id": string }; Returns: Json
                           },
"commission_report":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "base_amount": number,"commission": number,"commission_percent": number,"document_number": string,"employee_id": string,"employee_name": string,"entry_date": string,"is_paid": boolean,"kind": string,"sale_id": string,"sale_number": string
            }[]
                           },
"create_company":
{ Args: { "p_currency"?: string,"p_name": string,"p_tax_id": string,"p_timezone"?: string }; Returns: string
                           },
"create_document":
{ Args: { "p_company_id": string,"p_data": Json,"p_idempotency_key": string }; Returns: Json
                           },
"create_expense":
{ Args: { "p_amount": number,"p_category": string,"p_company_id": string,"p_description": string,"p_expense_date": string,"p_machine_id"?: string,"p_pay_from_cash": boolean,"p_payment_method": string,"p_supplier_id": string }; Returns: Json
                           },
"create_food_product":
{ Args: { "p_company_id": string,"p_in_kitchen"?: boolean,"p_name": string,"p_price": number }; Returns: string
                           },
"create_machine_job":
{ Args: { "p_company_id": string,"p_customer_name": string,"p_end_time": string,"p_hours": number,"p_job_date": string,"p_machine_id": string,"p_notes": string,"p_operator_name": string,"p_price_per_hour": number,"p_start_time": string }; Returns: string
                           },
"create_product":
{ Args: { "p_barcode"?: string,"p_category_id"?: string,"p_company_id": string,"p_cost_price"?: number,"p_description"?: string,"p_min_stock"?: number,"p_name": string,"p_selling_price"?: number,"p_sku": string,"p_supplier_id"?: string,"p_unit"?: string }; Returns: string
                           },
"create_stock_transfer":
{ Args: { "p_company_id": string,"p_from": string,"p_idempotency_key": string,"p_items": Json,"p_notes"?: string,"p_to": string }; Returns: Json
                           },
"customer_balances":
{ Args: { "p_company_id": string }; Returns: {
              "balance": number,"charged_total": number,"collected_total": number,"customer_id": string,"customer_name": string,"last_activity": string,"oldest_open_since": string
            }[]
                           },
"customer_statement":
{ Args: { "p_company_id": string,"p_customer_id": string }; Returns: {
              "amount": number,"document": string,"kind": string,"occurred_at": string,"reference_id": string
            }[]
                           },
"dashboard_daily_sales":
{ Args: { "p_company_id": string,"p_days": number }; Returns: {
              "cost_total": number,"day": string,"sales_count": number,"sales_total": number
            }[]
                           },
"deactivate_company":
{ Args: { "p_company_id": string }; Returns: undefined
                           },
"deactivate_member":
{ Args: { "p_company_id": string,"p_reason": string,"p_user_id": string }; Returns: undefined
                           },
"financial_summary":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: Json
                           },
"get_arca_status":
{ Args: { "p_company_id": string }; Returns: Json
                           },
"get_module_permissions":
{ Args: { "p_company_id": string }; Returns: {
              "employee_level": string,"module": string
            }[]
                           },
"get_my_platform_access":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"import_initial_stock":
{ Args: { "p_company_id": string,"p_idempotency_key": string,"p_items": Json }; Returns: Json
                           },
"import_inventory":
{ Args: { "p_company_id": string,"p_idempotency_key": string,"p_options": Json,"p_rows": Json }; Returns: Json
                           },
"import_products":
{ Args: { "p_company_id": string,"p_on_duplicate"?: string,"p_products": Json }; Returns: number
                           },
"invite_user_to_company":
{ Args: { "p_company_id": string,"p_email": string,"p_role": string }; Returns: string
                           },
"is_platform_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"list_machine_expenses":
{ Args: { "p_company_id": string,"p_from": string,"p_kind": string,"p_to": string }; Returns: {
              "amount": number,"category": string,"created_at": string,"description": string,"expense_date": string,"expense_id": string,"hour_meter": number,"liters": number,"machine_id": string,"machine_name": string,"maintenance_kind": string,"payment_method": string
            }[]
                           },
"local_today":
{ Args: { "p_company_id": string }; Returns: string
                           },
"log_backup_download":
{ Args: { "p_company_id": string,"p_period": string,"p_sheets": (string)[] }; Returns: undefined
                           },
"machine_costs":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "expenses_count": number,"fuel_total": number,"machine_id": string,"machine_name": string,"machine_type": string,"maintenance_total": number,"other_total": number,"status": string,"total": number
            }[]
                           },
"machine_stats":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "expenses_total": number,"fuel_liters": number,"fuel_total": number,"hours_total": number,"income_total": number,"jobs_count": number,"machine_id": string,"machine_name": string,"machine_type": string,"maintenance_total": number,"other_total": number,"status": string
            }[]
                           },
"open_cash_session":
{ Args: { "p_company_id": string,"p_notes"?: string,"p_opening_amount": number }; Returns: Json
                           },
"pay_commission":
{ Args: { "p_company_id": string,"p_employee_id": string,"p_from": string,"p_pay_from_cash": boolean,"p_payment_method": string,"p_to": string }; Returns: Json
                           },
"pending_credit_notes":
{ Args: { "p_company_id": string,"p_sale_ids": (string)[] }; Returns: {
              "amount": number,"return_number": string,"sale_id": string,"sale_return_id": string
            }[]
                           },
"platform_delete_payment":
{ Args: { "p_payment_id": string }; Returns: undefined
                           },
"platform_list_companies":
{ Args: Record<PropertyKey, never>; Returns: {
              "access_state": string,"access_until": string,"billing_mode": string,"billing_since": string,"company_id": string,"created_at": string,"grace_days": number,"is_active": boolean,"last_paid_on": string,"last_paid_period": string,"member_count": number,"name": string,"owner_email": string,"suspend_reason": string,"suspended_at": string,"tax_id": string
            }[]
                           },
"platform_list_members":
{ Args: Record<PropertyKey, never>; Returns: {
              "company_id": string,"is_active": boolean,"joined_at": string,"role": string,"user_id": string
            }[]
                           },
"platform_list_payments":
{ Args: { "p_company_id": string }; Returns: {
              "amount": number,"created_at": string,"id": string,"notes": string,"paid_on": string,"period": string
            }[]
                           },
"platform_list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"email": string,"full_name": string,"is_platform_admin": boolean,"last_sign_in_at": string,"suspend_reason": string,"suspended_at": string,"user_id": string
            }[]
                           },
"platform_record_payment":
{ Args: { "p_amount"?: number,"p_company_id": string,"p_notes"?: string,"p_paid_on": string,"p_period": string }; Returns: string
                           },
"platform_set_billing":
{ Args: { "p_billing_mode": string,"p_company_id": string,"p_grace_days": number }; Returns: undefined
                           },
"platform_set_company_suspended":
{ Args: { "p_company_id": string,"p_reason"?: string,"p_suspended": boolean }; Returns: undefined
                           },
"platform_set_user_suspended":
{ Args: { "p_reason"?: string,"p_suspended": boolean,"p_user_id": string }; Returns: undefined
                           },
"prepare_credit_note":
{ Args: { "p_company_id": string,"p_sale_id": string,"p_sale_return_id": string }; Returns: string
                           },
"prepare_invoice":
{ Args: { "p_company_id": string,"p_sale_id": string }; Returns: string
                           },
"preview_price_change":
{ Args: { "p_category_ids"?: (string)[],"p_company_id": string,"p_percent": number,"p_step": number,"p_supplier_ids"?: (string)[] }; Returns: Json
                           },
"price_list_prices":
{ Args: { "p_company_id": string,"p_price_list_id": string }; Returns: {
              "is_fixed": boolean,"price": number,"product_id": string
            }[]
                           },
"process_credit_purchase":
{ Args: { "p_company_id": string,"p_idempotency_key": string,"p_invoice_number"?: string,"p_items": Json,"p_notes"?: string,"p_purchase_date"?: string,"p_supplier_id": string }; Returns: Json
                           },
"process_food_sale":
{ Args: { "p_company_id": string,"p_customer_id"?: string,"p_customer_name"?: string,"p_idempotency_key": string,"p_items": Json,"p_lines"?: Json,"p_notes"?: string,"p_payments": Json,"p_seller_employee_id"?: string }; Returns: Json
                           },
"process_purchase":
{ Args: { "p_company_id": string,"p_idempotency_key": string,"p_invoice_number"?: string,"p_items": Json,"p_notes"?: string,"p_purchase_date"?: string,"p_supplier_id": string }; Returns: Json
                           },
"process_sale":
{ Args: { "p_company_id": string,"p_customer_id"?: string,"p_discount"?: number,"p_idempotency_key": string,"p_items": Json,"p_notes"?: string,"p_override_price_list"?: boolean,"p_payments"?: Json,"p_price_list_id"?: string,"p_seller_employee_id"?: string }; Returns: Json
                           },
"process_sale_return":
{ Args: { "p_company_id": string,"p_idempotency_key": string,"p_items": Json,"p_reason": string,"p_sale_id": string }; Returns: Json
                           },
"products_with_movements":
{ Args: { "p_company_id": string,"p_product_ids": (string)[] }; Returns: {
              "product_id": string
            }[]
                           },
"purchases_summary":
{ Args: { "p_company_id": string }; Returns: {
              "completed_count": number,"completed_total": number
            }[]
                           },
"reactivate_member":
{ Args: { "p_company_id": string,"p_new_role": string,"p_reason": string,"p_user_id": string }; Returns: undefined
                           },
"register_cash_movement":
{ Args: { "p_amount": number,"p_company_id": string,"p_movement_type": string,"p_reason": string,"p_session_id": string }; Returns: Json
                           },
"register_customer_payment":
{ Args: { "p_company_id": string,"p_customer_id": string,"p_idempotency_key": string,"p_into_cash": boolean,"p_notes": string,"p_payments": Json }; Returns: Json
                           },
"register_machine_expense":
{ Args: { "p_amount": number,"p_company_id": string,"p_description": string,"p_expense_date": string,"p_hour_meter": number,"p_kind": string,"p_liters": number,"p_machine_id": string,"p_maintenance_kind": string,"p_pay_from_cash": boolean,"p_payment_method": string }; Returns: string
                           },
"register_physical_count":
{ Args: { "p_company_id": string,"p_counted_quantity": number,"p_idempotency_key": string,"p_notes"?: string,"p_product_id": string,"p_reference_doc"?: string }; Returns: Json
                           },
"register_service_payment":
{ Args: { "p_amount": number,"p_company_id": string,"p_notes": string,"p_order_id": string,"p_payment_date": string,"p_payment_method": string }; Returns: Json
                           },
"register_stock_adjustment":
{ Args: { "p_company_id": string,"p_direction": string,"p_idempotency_key": string,"p_notes"?: string,"p_product_id": string,"p_quantity": number,"p_reason": string,"p_reference_doc"?: string }; Returns: Json
                           },
"register_supplier_payment":
{ Args: { "p_company_id": string,"p_from_cash": boolean,"p_idempotency_key": string,"p_notes": string,"p_payments": Json,"p_supplier_id": string }; Returns: Json
                           },
"remove_company_logo":
{ Args: { "p_company_id": string }; Returns: undefined
                           },
"report_expenses":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "category": string,"expenses_count": number,"total": number
            }[]
                           },
"report_inventory_valuation":
{ Args: { "p_company_id": string }; Returns: {
              "cost_price": number,"current_stock": number,"product_id": string,"product_name": string,"selling_price": number,"sku": string,"stock_value": number
            }[]
                           },
"report_sales_by_day":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "credit_total": number,"discount_total": number,"sale_date": string,"sales_count": number,"total": number
            }[]
                           },
"report_top_products":
{ Args: { "p_company_id": string,"p_from": string,"p_limit": number,"p_to": string }; Returns: {
              "cost": number,"product_id": string,"product_name": string,"quantity": number,"revenue": number,"sku": string
            }[]
                           },
"revert_price_change":
{ Args: { "p_batch_id": string,"p_company_id": string }; Returns: Json
                           },
"revoke_company_invitation":
{ Args: { "p_company_id": string,"p_invitation_id": string }; Returns: undefined
                           },
"sale_sellers":
{ Args: { "p_company_id": string }; Returns: {
              "can_sell": boolean,"commission_percent": number,"employee_id": string,"full_name": string
            }[]
                           },
"save_arca_settings":
{ Args: { "p_activity_start_date": string,"p_company_id": string,"p_gross_income_number": string,"p_point_of_sale": number }; Returns: undefined
                           },
"save_attendance":
{ Args: { "p_check_in": string,"p_check_out": string,"p_company_id": string,"p_employee_id": string,"p_reason": string,"p_record_id": string }; Returns: string
                           },
"save_document_settings":
{ Args: { "p_address": string,"p_company_id": string,"p_email": string,"p_footer_note": string,"p_phone": string,"p_point_of_sale": number,"p_tax_condition": string }; Returns: undefined
                           },
"save_price_list":
{ Args: { "p_adjustment_percent": number,"p_company_id": string,"p_is_active": boolean,"p_name": string,"p_price_list_id": string,"p_rounding_step": number }; Returns: string
                           },
"save_warehouse":
{ Args: { "p_company_id": string,"p_is_active": boolean,"p_name": string,"p_warehouse_id": string }; Returns: string
                           },
"set_company_business_type":
{ Args: { "p_business_type": string,"p_company_id": string }; Returns: undefined
                           },
"set_company_food_kitchen":
{ Args: { "p_company_id": string,"p_enabled": boolean }; Returns: undefined
                           },
"set_company_logo":
{ Args: { "p_company_id": string,"p_image": string }; Returns: undefined
                           },
"set_company_negative_stock_policy":
{ Args: { "p_allow_negative_stock": boolean,"p_company_id": string,"p_reason": string }; Returns: undefined
                           },
"set_customer_municipality":
{ Args: { "p_company_id": string,"p_customer_id": string,"p_is_municipality": boolean }; Returns: undefined
                           },
"set_customer_price_list":
{ Args: { "p_company_id": string,"p_customer_id": string,"p_price_list_id": string }; Returns: undefined
                           },
"set_customer_vat_condition":
{ Args: { "p_company_id": string,"p_customer_id": string,"p_vat_condition": string }; Returns: undefined
                           },
"set_default_warehouse":
{ Args: { "p_company_id": string,"p_warehouse_id": string }; Returns: undefined
                           },
"set_employee_commission":
{ Args: { "p_company_id": string,"p_employee_id": string,"p_percent": number }; Returns: undefined
                           },
"set_employee_schedule":
{ Args: { "p_blocks": Json,"p_company_id": string,"p_employee_id": string }; Returns: number
                           },
"set_expiry_warning_days":
{ Args: { "p_company_id": string,"p_days": number }; Returns: undefined
                           },
"set_module_permissions":
{ Args: { "p_company_id": string,"p_levels": Json }; Returns: number
                           },
"set_price_list_item":
{ Args: { "p_company_id": string,"p_price": number,"p_price_list_id": string,"p_product_id": string }; Returns: undefined
                           },
"set_product_tracks_expiry":
{ Args: { "p_company_id": string,"p_enabled": boolean,"p_product_id": string }; Returns: undefined
                           },
"set_product_vat_rate":
{ Args: { "p_company_id": string,"p_product_id": string,"p_vat_rate": number }; Returns: undefined
                           },
"set_sale_seller":
{ Args: { "p_company_id": string,"p_employee_id": string,"p_sale_id": string }; Returns: undefined
                           },
"split_stock_lot":
{ Args: { "p_company_id": string,"p_expires_on": string,"p_lot_code": string,"p_lot_id": string,"p_quantity": number }; Returns: string
                           },
"stock_lots_list":
{ Args: { "p_company_id": string }; Returns: {
              "days_left": number,"expires_on": string,"initial_quantity": number,"lot_code": string,"lot_id": string,"product_id": string,"product_name": string,"purchase_number": string,"remaining_quantity": number,"sku": string,"unit": string
            }[]
                           },
"supplier_balances":
{ Args: { "p_company_id": string }; Returns: {
              "balance": number,"charged_total": number,"last_activity": string,"oldest_open_since": string,"paid_total": number,"supplier_id": string,"supplier_name": string
            }[]
                           },
"supplier_statement":
{ Args: { "p_company_id": string,"p_supplier_id": string }; Returns: {
              "amount": number,"document": string,"kind": string,"occurred_at": string,"reference_id": string
            }[]
                           },
"transfer_company_ownership":
{ Args: { "p_company_id": string,"p_new_owner_id": string }; Returns: undefined
                           },
"update_food_product":
{ Args: { "p_company_id": string,"p_is_active": boolean,"p_name": string,"p_price": number,"p_product_id": string }; Returns: undefined
                           },
"update_product":
{ Args: { "p_barcode"?: string,"p_category_id"?: string,"p_company_id": string,"p_description"?: string,"p_is_active"?: boolean,"p_min_stock": number,"p_name": string,"p_product_id": string,"p_selling_price": number,"p_sku": string,"p_supplier_id"?: string,"p_unit": string }; Returns: undefined
                           },
"update_product_cost":
{ Args: { "p_company_id": string,"p_cost_price": number,"p_product_id": string }; Returns: undefined
                           },
"update_stock_lot":
{ Args: { "p_company_id": string,"p_expires_on": string,"p_lot_code": string,"p_lot_id": string }; Returns: undefined
                           },
"upsert_category":
{ Args: { "p_category_id"?: string,"p_company_id": string,"p_description"?: string,"p_is_active"?: boolean,"p_name": string }; Returns: string
                           },
"upsert_customer":
{ Args: { "p_address"?: string,"p_company_id": string,"p_customer_id"?: string,"p_email"?: string,"p_identification_type"?: string,"p_is_active"?: boolean,"p_name": string,"p_notes"?: string,"p_phone"?: string,"p_tax_id"?: string }; Returns: string
                           },
"upsert_employee":
{ Args: { "p_company_id": string,"p_document_number": string,"p_employee_id": string,"p_full_name": string,"p_hire_date": string,"p_job_title": string,"p_notes": string,"p_phone": string,"p_status": string }; Returns: string
                           },
"upsert_machine":
{ Args: { "p_brand": string,"p_company_id": string,"p_identifier": string,"p_machine_id": string,"p_machine_type": string,"p_model": string,"p_model_year": number,"p_name": string,"p_notes": string,"p_status": string }; Returns: string
                           },
"upsert_service_order":
{ Args: { "p_address": string,"p_client_name": string,"p_client_phone": string,"p_company_id": string,"p_description": string,"p_due_date": string,"p_expedient_number": string,"p_kind": string,"p_notes": string,"p_order_date": string,"p_order_id": string,"p_purchase_order": string,"p_total": number }; Returns: string
                           },
"upsert_supplier":
{ Args: { "p_address"?: string,"p_company_id": string,"p_contact_name"?: string,"p_email"?: string,"p_is_active"?: boolean,"p_name": string,"p_phone"?: string,"p_supplier_id"?: string,"p_tax_id"?: string }; Returns: string
                           },
"validate_cuit":
{ Args: { "p_cuit": string }; Returns: boolean
                           },
"vat_sales_book":
{ Args: { "p_company_id": string,"p_from": string,"p_to": string }; Returns: {
              "cae": string,"environment": string,"invoice_id": string,"invoice_type": number,"issue_date": string,"kind": string,"letter": string,"net_amount": number,"number": number,"point_of_sale": number,"receiver_doc_number": string,"receiver_doc_type": number,"receiver_name": string,"receiver_vat_condition": string,"total_amount": number,"vat_10_5": number,"vat_21": number,"vat_27": number,"vat_other": number
            }[]
                           },
"void_attendance":
{ Args: { "p_company_id": string,"p_reason": string,"p_record_id": string }; Returns: string
                           },
"void_customer_payment":
{ Args: { "p_company_id": string,"p_payment_id": string,"p_reason": string }; Returns: Json
                           },
"void_document":
{ Args: { "p_company_id": string,"p_document_id": string,"p_reason": string }; Returns: undefined
                           },
"void_expense":
{ Args: { "p_company_id": string,"p_expense_id": string,"p_reason": string }; Returns: Json
                           },
"void_machine_job":
{ Args: { "p_company_id": string,"p_job_id": string,"p_reason": string }; Returns: undefined
                           },
"void_service_order":
{ Args: { "p_company_id": string,"p_order_id": string,"p_reason": string }; Returns: undefined
                           },
"void_service_payment":
{ Args: { "p_company_id": string,"p_payment_id": string,"p_reason": string }; Returns: undefined
                           },
"void_supplier_payment":
{ Args: { "p_company_id": string,"p_payment_id": string,"p_reason": string }; Returns: Json
                           },
"write_off_stock_lot":
{ Args: { "p_company_id": string,"p_idempotency_key": string,"p_lot_id": string }; Returns: Json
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
