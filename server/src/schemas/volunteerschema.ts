import { z } from "zod";

const optionalPositiveInt = z.preprocess((val) => {
  if (
    val === "" ||
    val === null ||
    val === undefined ||
    val === 0 ||
    val === "0" ||
    (typeof val === "number" && isNaN(val))
  ) {
    return null;
  }
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : null;
}, z.number().int().positive().nullable().optional());

const optionalInt = z.preprocess((val) => {
  if (
    val === "" ||
    val === null ||
    val === undefined ||
    (typeof val === "number" && isNaN(val))
  ) {
    return null;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}, z.number().int().nullable().optional());

export const volunteerSaveSchema = z.object({
  id: z.coerce.number().int().positive().optional(), // present on update, absent on create
  volunteer_code: z.string().max(30).nullable().optional(),
  user_id: optionalPositiveInt,

  // User account fields used when registering a new volunteer
  organization_id: optionalPositiveInt,
  branch_id: optionalPositiveInt,
  department_id: optionalPositiveInt,
  role_id: optionalPositiveInt,
  user_type_id: optionalPositiveInt,
  password: z.string().min(6).nullable().optional(),
  password_hash: z.string().min(6).nullable().optional(),
  profile_img: z.string().nullable().optional(),

  // Basic identity
  volunteer_type: z.string().max(50).nullable().optional(),
  referral_source: z.string().max(50).nullable().optional(),

  // Personal details
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  date_of_birth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  gender: z.string().max(20).nullable().optional(),
  blood_group: z.string().max(10).nullable().optional(),
  languages_known: z.string().max(255).nullable().optional(),

  // Contact & address
  mobile: z.string().min(10).max(15),
  email: z.string().email().max(150).nullable().optional(),
  whatsapp_number: z.string().max(15).nullable().optional(),
  address_id: optionalPositiveInt,
  address: z.string().nullable().optional(),
  street: z.string().nullable().optional(),
  address_line1: z.string().nullable().optional(),
  address_line2: z.string().nullable().optional(),
  state_id: optionalPositiveInt,
  city_id: optionalPositiveInt,
  state: z.string().max(100).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  country: z.string().max(100).nullable().optional(),
  address_type: z.enum(["home", "work", "other"]).nullable().optional(),
  postal_code: z.string().max(20).nullable().optional(),
  full_address: z.string().nullable().optional(),
  district: z.string().max(100).nullable().optional(),
  pincode: z.string().max(10).nullable().optional(),
  travel_radius_km: optionalInt,

  // Professional background
  occupation: z.string().max(100).nullable().optional(),
  organisation_institution: z.string().max(150).nullable().optional(),
  highest_qualification: z.string().max(100).nullable().optional(),

  // Emergency contact
  emergency_contact_name: z.string().max(150).nullable().optional(),
  emergency_contact_relation: z.string().max(50).nullable().optional(),
  emergency_contact_phone: z.string().max(15).nullable().optional(),

  // Agreements & compliance
  agreement_signed: z.string().max(20).nullable().optional(),
  agreement_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  police_verification: z.string().max(20).nullable().optional(),
  photo_media_consent: z.string().max(30).nullable().optional(),
  pocso_training: z.string().max(30).nullable().optional(),

  // Enrolment & status
  joining_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  coordinator_user_id: optionalPositiveInt,
  status: z
    .enum(["active", "inactive", "on_hold", "exited"])
    .nullable()
    .optional(),
  exit_reason: z.string().max(50).nullable().optional(),
  coordinator_notes: z.string().nullable().optional(),

  // Skills & expertise
  primary_skill_area: z.string().max(50).nullable().optional(),
  specific_skills: z.string().max(255).nullable().optional(),
  proficiency_level: z.string().max(20).nullable().optional(),
  can_train_others: z.boolean().nullable().optional(),
  first_aid_certified: z.string().max(30).nullable().optional(),
  driving_licence: z.string().max(30).nullable().optional(),

  // Availability
  available_days: z.string().max(30).nullable().optional(),
  preferred_shift: z.string().max(30).nullable().optional(),
  max_hours_per_week: optionalInt,
  willing_to_travel_outstation: z.string().max(30).nullable().optional(),
  available_for_emergencies: z.string().max(30).nullable().optional(),
  can_work_remotely: z.string().max(20).nullable().optional(),
  unavailable_periods: z.string().nullable().optional(),

  // Preferences
  preferred_work_type: z.string().max(30).nullable().optional(),
  preferred_cause_area: z.string().max(150).nullable().optional(),
  preferred_project_id: optionalPositiveInt,
  motivation: z.string().nullable().optional(),

  // newly added fields
  id_proof_type: z.string().max(100).nullable().optional(),
  id_number: z.string().max(100).nullable().optional(),
  id_proof_file: z.string().nullable().optional(),
  nationality: z.string().max(100).nullable().optional(),
  mother_tongue: z.string().max(100).nullable().optional(),
  religion: z.string().max(100).nullable().optional(),
  designation_year_of_study: z.string().max(100).nullable().optional(),
  has_own_vehicle: z.string().nullable().optional(),
  years_of_experience: optionalInt,
  professional_licence_no: z.string().max(100).nullable().optional(),
  agreement_document: z.string().nullable().optional(),
  police_verification_file: z.string().nullable().optional(),
  police_verification_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  nda_confidentiality_signed: z.string().nullable().optional(),
  exit_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  software_digital_tools: z.string().max(255).nullable().optional(),
  any_professional_registration: z.string().max(255).nullable().optional(),

  created_by: optionalPositiveInt,
  updated_by: optionalPositiveInt,
});



