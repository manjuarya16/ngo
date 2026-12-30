export interface DocumentFileUploaderProps {
  onFileChange: (
    base64: string,
    fileName: string,
    fileType: string,
    fileSize: number,
  ) => void;
  currentFile?: string;
  currentFileName?: string;
}

export interface PhotoUploaderProps {
  onPhotoChange: (base64: string) => void;
  currentPhoto?: string;
  preview?: string;
}
export interface BankDetailsTabProps {
  items: BankDetail[];
  onAddBankDetail: (data: BankDetail) => void;
  onUpdateBankDetail: (index: number, data: BankDetail) => void;
  onDeleteBankDetail: (index: number) => void;
}
export interface PersonalInfo {
  beneficiary_code?: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  gender: number | null;
  date_of_birth?: string;
  marital_status: number | null;
  religion?: string | null;
  caste_category: number | null;
  mother_tongue?: string | null;
  nationality?: string | null;
  blood_group: number | null;
  vulnerability_type: number | null;
  mobile_no?: string;
  email?: string;
  village?: string;
  taluka?: string;
  state_id?: number | null;
  city_id?: number | null;
  address_line1?: string;
  address_line2?: string;
  pincode?: string;
  languages_known?: string;
  id_type?: number | null;
  id_number?: string;
  // Removed fields: bpl, housing, water, toilet, monthly income (managed elsewhere)
  photo_url?: string;
  status?: string;
  entity_type?: number | string | null;
  registration_no?: string | null;
  registration_date?: string | null;
  organization_type?: number | string | null;
  occupation_id?: number | null;
}

export interface FamilyMember {
  id?: string;
  beneficiary_id?: number;
  member_name?: string;
  name?: string; // fallback for form
  relation?: number | null;
  relation_type?: number | null; // fallback
  age?: number;
  occupation?: string;
  mobile?: string;
  gender?: number | null;
  income?: number | null;
  education?: number | null;
  health_condition?: string;
  is_dependent?: boolean | null;
  dependent_status?: string;
  status?: string;
}

export interface Document {
  id?: string;
  beneficiary_id?: number;
  document_type?: number | null;
  document_number?: string;
  file_name?: string;
  file_url?: string;
  file_type?: string;
  file_size?: number | null;
  file_path?: string;
  thumbnail_url?: string;
  pf?: boolean;
  status?: string;
  file?: File; // for upload
}

export interface EducationDetails {
  id?: string;
  beneficiary_id?: number;
  education_status?: number | null;
  current_class_grade?: string;
  school_institution_name?: string;
  school_type?: number | null;
  distance_from_home_km?: number | null;
  dropout_reason?: string;
  scholarship_received?: boolean;
  scholarship_amount?: number | null;
  occupation_status?: number | null;
  occupation_work_type?: number | null;
  skill_training?: number | null;
  status?: string;
}

export interface BankDetail {
  id?: string;
  beneficiary_id?: number;
  account_type?: number | null;
  account_number?: string;
  bank_name?: string;
  branch_name?: string;
  ifsc_code?: string;
  status?: string;
}

export interface BankDetails {
  account_type?: number | null;
  account_number?: string;
  bank_name?: string;
  branch_name?: string;
  ifsc_code?: string;
}

export interface BeneficiaryData {
  personalInfo: PersonalInfo;
  familyMembers: FamilyMember[];
  documents: Document[];
  educationDetails: EducationDetails[];
  programEnrollments?: ProgramEnrollment[];
  bankDetails: BankDetail[];
}

export interface ProgramEnrollment {
  id?: number | string;
  project_id?: number | string;
  beneficiary_id?: number | string;
  program_id?: number | string;
  program_activity?: string | null;
  enrollment_date?: string | null;
  assigned_worker?: number | string | null;
  village_group?: string | null;
  batch_cohort?: string | null;
  status?: string | null;
  created_at?: string;
  updated_at?: string;
}
export interface DocumentTabProps {
  documents: Document[];
  onAddDocument: (doc: Document) => void;
  onUpdateDocument: (index: number, doc: Document) => void;
  onDeleteDocument: (index: number) => void;
}
export interface EducationTabProps {
  items: EducationDetails[];
  onAddEducation: (data: EducationDetails) => void;
  onUpdateEducation: (index: number, data: EducationDetails) => void;
  onDeleteEducation: (index: number) => void;
}

export interface FamilyDetailsTabProps {
  members: FamilyMember[];
  onAddMember: (member: FamilyMember) => void;
  onUpdateMember: (index: number, member: FamilyMember) => void;
  onDeleteMember: (index: number) => void;
}
export interface PersonalInfoTabProps {
  data: PersonalInfo;
  onUpdate: (data: Partial<PersonalInfo>) => void;
  errors?: Record<string, string>;
  onClearError?: (field: string) => void;
}
export interface Beneficiary {
  id: string;
  beneficiary_id: number;
  beneficiary_code?: string;
  photo_url?: string;
  first_name: string;
  middle_name?: string;
  last_name: string;
  dob?: string;
  gender_id?: number;
  gender_name?: string;
  blood_group_id?: number;
  blood_group_name?: string;
  marital_status_id?: number;
  marital_status_name?: string;
  religion?: string;
  religion_name?: string;
  caste_category_id?: number;
  caste_category_name?: string;
  mother_tongue?: string;
  mother_tongue_name?: string;
  nationality?: string;
  nationality_name?: string;
  vulnerability_type_id?: number;
  vulnerability_type_name?: string;
  id_type_id?: number;
  id_type_name?: string;
  id_number?: string;
  languages_known?: string;
  taluka?: string;
  state_name?: string;
  city_name?: string;
  longitude?: string | number;
  bpl_holder?: string | boolean;
  bpl_card_number?: string;
  housing_type?: string;
  water_source?: string;
  toilet_facility?: string;
  monthly_income?: number | string;
  education_id?: number;
  occupation_id?: number;
  mobile_no?: string;
  alternate_mobile?: string;
  email?: string;
  address_line1?: string;
  address_line2?: string;
  village?: string;
  state_id?: number;
  city_id?: number;
  pincode?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  gender?: string;
  entity_type?: number | string | null;
  entity_type_name?: string;
  registration_no?: string | null;
  registration_date?: string | null;
  organization_type?: number | string | null;
  organization_type_name?: string;
  age?: number;
  district?: string;
  caste_category?: string;
}
export interface DropdownOption {
  id: number | string;
  label: string;
  value?: string;
}
export interface DropdownCache {
  [category: string]: DropdownOption[];
}
