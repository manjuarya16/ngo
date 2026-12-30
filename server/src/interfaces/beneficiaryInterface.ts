export interface BeneficiaryDetails {
  beneficiary_id?: number;
  id?: string;
  beneficiary_code: string;
  photo_url?: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  dob: string;
  gender_id?: number;
  blood_group_id?: number;
  marital_status_id?: number;
  religion?: string;
  caste_category_id?: number;
  mother_tongue?: string;
  languages_known?: string;
  nationality?: string;
  vulnerability_type_id?: number;
  id_type_id?: number;
  id_number?: string;
  mobile_no?: string;
  alternate_mobile?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  village?: string;
  taluka?: string;
  district_id?: string;
  state_id?: number;
  city_id?: number;
  pincode?: string;
  latitude?: string;
  longitude?: string;
  bpl_holder?: boolean;
  bpl_card_number?: string;
  housing_type?: string;
  water_source?: string;
  toilet_facility?: string;
  monthly_income?: number;
  education_id?: number;
  occupation_id?: number;
  status?: string;
  entity_type?: number | string | null;
  registration_no?: string | null;
  registration_date?: string | null;
  organization_type?: number | string | null;
}

export interface FamilyDetails {
  id?: string;
  beneficiary_id: string | number;
  member_name: string;
  relation: string;
  age?: number;
  occupation?: string;
  mobile?: string;
  gender?: string;
  income?: string;
  education?: string;
  health_condition?: string;
  is_dependent?: boolean;
  dependent_status?: string;
  status?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface FamilyDetailsResponse {
  success: boolean;
  message: string;
  data?: FamilyDetails | FamilyDetails[];
}

export interface EducationDetails {
  id?: number;
  beneficiary_id: string | number;
  education_status?: string;
  current_class_grade?: string;
  school_institution_name?: string;
  school_type?: string;
  distance_from_home_km?: number;
  dropout_reason?: string;
  scholarship_received?: boolean;
  scholarship_amount?: number;
  education_notes?: string;
  occupation_status?: string;
  occupation_work_type?: string;
  monthly_income?: number;
  skill_training_received?: string;
  skill_type?: string;
  land_owned_acres?: number;
  schemes_availing?: string;
  bank_account_linked?: boolean;
  bank_name?: string;
  account_number_masked?: string;
  status?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface EducationDetailsResponse {
  success: boolean;
  message: string;
  data?: EducationDetails | EducationDetails[];
}

export interface DocumentDetails {
  id?: number;
  document_uuid?: string;
  beneficiary_id: string | number;
  document_type?: string;
  document_number?: string;
  file_name?: string;
  file_url?: string;
  file_type?: string;
  file_size?: number;
  file_path?: string;
  thumbnail_url?: string;
  pf?: string;
  status?: string;
  created_at?: Date;
  updated_at?: Date;
  created_by?: number;
  updated_by?: number;
}

export interface DocumentDetailsResponse {
  success: boolean;
  message: string;
  data?: DocumentDetails | DocumentDetails[];
}

export interface BankDetails {
  id?: number;
  bank_uuid?: string;
  beneficiary_id: string | number;
  bank_name?: string;
  account_number?: string;
  ifsc_code?: string;
  branch_name?: string;
  account_type?: string;
  pf?: string;
  image_url?: string;
  image_path?: string;
  status?: string;
  created_at?: Date;
  updated_at?: Date;
  created_by?: number;
  updated_by?: number;
}

export interface BankDetailsResponse {
  success: boolean;
  message: string;
  data?: BankDetails | BankDetails[];
}
