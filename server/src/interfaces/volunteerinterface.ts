export interface Volunteer {
  id?: number;
  volunteer_code?: string;
  user_id: number;

  // Read-only / joined fields (returned by GET, not accepted on write)
  user_name?: string;
  user_email?: string;
  profile_img?: string | null;
  branch_id?: number;
  branch_name?: string;
  department_id?: number;
  department_name?: string;
  coordinator_name?: string;

  // Basic identity
  volunteer_type?: string;
  referral_source?: string;

  // Personal details
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  gender?: string;
  blood_group?: string;
  languages_known?: string;

  // Contact & address
  mobile: string;
  email?: string;
  whatsapp_number?: string;
  address_id?: number;
  address?: string;
  address_line1?: string;
  address_line2?: string;
  street?: string;
  state_id?: number;
  city_id?: number;
  state?: string;
  city?: string;
  country?: string;
  address_type?: string;
  postal_code?: string;
  full_address?: string;
  district?: string;
  pincode?: string;
  travel_radius_km?: number;

  // Professional background
  occupation?: string;
  organisation_institution?: string;
  highest_qualification?: string;

  // Emergency contact
  emergency_contact_name?: string;
  emergency_contact_relation?: string;
  emergency_contact_phone?: string;

  // Agreements & compliance
  agreement_signed?: string;
  agreement_date?: string;
  police_verification?: string;
  photo_media_consent?: string;
  pocso_training?: string;

  // Enrolment & status
  joining_date?: string;
  coordinator_user_id?: number;
  status?: string;
  exit_reason?: string;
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
  max_hours_per_week?: number;
  willing_to_travel_outstation?: string;
  available_for_emergencies?: string;
  can_work_remotely?: string;
  unavailable_periods?: string;

  // Preferences
  preferred_work_type?: string;
  preferred_cause_area?: string;
  preferred_project_id?: number;
  motivation?: string;

  // newly added fields
  id_proof_type?: string;
  id_number?: string;
  id_proof_file?: string;
  nationality?: string;
  mother_tongue?: string;
  religion?: string;
  designation_year_of_study?: string;
  has_own_vehicle?: string;
  years_of_experience?: number;
  professional_licence_no?: string;
  agreement_document?: string;
  police_verification_file?: string;
  police_verification_date?: string;
  nda_confidentiality_signed?: string;
  exit_date?: string;
  software_digital_tools?: string;
  any_professional_registration?: string;

  created_by?: number;
  updated_by?: number;
  created_at?: string;
  updated_at?: string;
}
