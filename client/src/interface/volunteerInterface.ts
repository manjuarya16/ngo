export interface Volunteer {
  id?: number;
  volunteer_code?: string;
  user_id: number;

  // Read-only / joined fields (returned by GET, not sent on write)
  user_name?: string;
  user_email?: string;
  profile_img?: string | null;
  branch_id?: number | null;
  branch_name?: string;
  department_id?: number | null;
  department_name?: string;
  coordinator_name?: string;

  // Basic identity
  volunteer_type?: string;
  referral_source?: string;

  // Personal details
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  age?: number; // auto-calculated from date_of_birth
  gender?: string;
  blood_group?: string;
  languages_known?: string;
  password?: string;
  id_proof_type?: string;
  id_number?: string;
  id_proof_file?: string | null;
  nationality?: string;
  mother_tongue?: string;
  religion?: string;

  // Contact & address
  mobile: string;
  email?: string;
  whatsapp_number?: string;
  full_address?: string;
  district?: string;
  pincode?: string;
  travel_radius_km?: number | null;

  address?: string;
  city?: string;
  state?: string;
  // store ids for dependent selects
  state_id?: number | null;
  city_id?: number | null;
  postal_code?: string;
  country?: string;
  address_type?: string;

  // Professional background
  occupation?: string;
  organisation_institution?: string;
  highest_qualification?: string;
  designation_year_of_study?: string;
  years_of_experience?: number | null;
  professional_licence_no?: string;
  any_professional_registration?: string;
  software_digital_tools?: string;
  has_own_vehicle?: boolean;

  // Emergency contact
  emergency_contact_name?: string;
  emergency_contact_relation?: string;
  emergency_contact_phone?: string;

  // Agreements & compliance
  agreement_signed?: string;
  agreement_date?: string;
  agreement_document?: string | null; // file upload path
  police_verification?: string;
  police_verification_date?: string;
  police_verification_file?: string | null; // file upload path
  photo_media_consent?: string;
  pocso_training?: string;
  nda_confidentiality_signed?: boolean;

  // Enrolment & status
  joining_date?: string;
  coordinator_user_id?: number | null;
  status?: "active" | "inactive" | "on_hold" | "exited";
  exit_reason?: string;
  exit_date?: string;
  coordinator_notes?: string;

  // Skills & expertise
  primary_skill_area?: string;
  specific_skills?: string;
  proficiency_level?: string;
  can_train_others?: boolean;
  first_aid_certified?: string;
  driving_licence?: string;

  // Availability
  available_days?: string;
  preferred_shift?: string;
  max_hours_per_week?: number | null;
  willing_to_travel_outstation?: string;
  available_for_emergencies?: string;
  can_work_remotely?: string;
  unavailable_periods?: string;

  // Preferences
  preferred_work_type?: string;
  preferred_cause_area?: string;
  preferred_project_id?: number | null;
  motivation?: string;

  created_by?: number;
  updated_by?: number;
  created_at?: string;
  updated_at?: string;
}

export interface VolunteerTask {
  id: number;
  user_id?: number;
  user_name?: string;
  volunteer_id?: number;
  task_title?: string;
  task_description?: string;
  task_start_date?: string;
  due_date?: string;
  completion_date?: string;
  status?: string;
  priority?: string;
  created_by?: number;
  updated_by?: number;
  created_at?: string;
  updated_at?: string;
}

export interface VolunteerStore {
  volunteers: Volunteer[];
  selectedVolunteer: Volunteer | null;
  loading: boolean;
  error: string | null;

  fetchVolunteers: (filters?: VolunteerFilters) => Promise<void>;
  fetchVolunteerById: (id: number) => Promise<void>;
  addVolunteer: (data: Omit<Volunteer, "id">) => Promise<Volunteer | undefined>;
  updateVolunteer: (id: number, data: Partial<Volunteer>) => Promise<void>;
  deleteVolunteer: (id: number, updatedBy?: number) => Promise<void>;
  fetchNextCode: () => Promise<string | undefined>;
  clearSelected: () => void;
}

export interface VolunteerFilters {
  status?: string;
  branch_id?: number | null;
  department_id?: number | null;
}
