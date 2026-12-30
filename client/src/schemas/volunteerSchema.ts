import { z } from "zod";

// ─── Re-usable primitives ─────────────────────────────────────────────────────

// Accept any value and coerce to string, treating null/undefined as empty string
const optionalStr = z.any().transform((val) => {
  if (val === null || val === undefined || val === "") return "";
  return String(val);
});

/**
 * Number inputs come back as NaN when left blank.
 * This coerces NaN / undefined / "" all to undefined so the schema
 * never sees an invalid_type error for empty optional number fields.
 */
const optionalNum = z.preprocess((val) => {
  if (
    val === "" ||
    val === null ||
    val === undefined ||
    (typeof val === "number" && isNaN(val))
  ) {
    return undefined;
  }
  return val;
}, z.number().optional());

// ─── Volunteer schema ─────────────────────────────────────────────────────────

export const volunteerSchema = z.object({
  // ── Basic Identity ──────────────────────────────────────────────────────────
  volunteer_code: optionalStr,
  volunteer_type: optionalStr,
  referral_source: optionalStr,

  // ── Personal Details ────────────────────────────────────────────────────────
  first_name: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "First name is required",
  ),

  last_name: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Last name is required",
  ),

  date_of_birth: optionalStr,
  age: optionalNum.optional(),
  gender: optionalStr,
  blood_group: optionalStr,
  languages_known: optionalStr,
  id_proof_type: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "ID proof type is required",
  ),
  id_number: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "ID number is required",
  ),
  nationality: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Nationality is required",
  ),
  mother_tongue: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Mother tongue is required",
  ),
  religion: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Religion is required",
  ),
  id_proof_file: optionalStr,

  // ── Contact ─────────────────────────────────────────────────────────────────
  mobile: optionalStr
    .refine((val) => val && val.trim().length > 0, "Mobile number is required")
    .refine((val) => !val || /^[0-9]{10}$/.test(val), {
      message: "Mobile must be a 10-digit number",
    }),

  email: optionalStr
    .refine((val) => val && val.trim().length > 0, "Email is required")
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "Enter a valid email address",
    }),

  /** Required on create (enforced in submit handler), hidden on edit. */
  password: optionalStr
    .refine((val) => !val || val.length >= 8, {
      message: "Password must be at least 8 characters",
    })
    .refine((val) => !val || val.length <= 50, {
      message: "Password must not exceed 50 characters",
    })
    .refine((val) => !val || /[A-Z]/.test(val), {
      message: "Password must contain at least one uppercase letter",
    })
    .refine((val) => !val || /[0-9]/.test(val), {
      message: "Password must contain at least one number",
    })
    .refine((val) => !val || /[^A-Za-z0-9]/.test(val), {
      message: "Password must contain at least one special character",
    }),

  whatsapp_number: optionalStr.refine(
    (val) => !val || /^[0-9]{10}$/.test(val),
    {
      message: "WhatsApp number must be a 10-digit number",
    },
  ),

  // ── Address ─────────────────────────────────────────────────────────────────
  address: optionalStr,
  state_id: optionalNum.optional(),
  state: optionalStr.optional(),
  city_id: optionalNum.optional(),
  city: optionalStr.optional(),
  pincode: optionalStr.refine((val) => !val || /^[0-9]{6}$/.test(val), {
    message: "Pincode must be 6 digits",
  }),
  country: optionalStr,
  address_type: z.enum(["home", "work", "other"]).default("home"),

  // ── Professional ────────────────────────────────────────────────────────────
  travel_radius_km: optionalNum,
  occupation: optionalStr
    .refine((val) => val && val.trim().length > 0, "Occupation is required")
    .refine((val) => !val || val.length <= 100, "Occupation must be at most 100 characters"),
  organisation_institution: optionalStr,
  highest_qualification: optionalStr,
  designation_year_of_study: optionalStr
    .refine((val) => val && val.trim().length > 0, "Designation / Year of study is required")
    .refine((val) => !val || val.length <= 100, "Designation / Year of study must be at most 100 characters"),
  years_of_experience: optionalNum.refine((val) => val !== undefined && val !== null, "Years of experience is required"),
  professional_licence_no: optionalStr
    .refine((val) => val && val.trim().length > 0, "Professional Licence / Reg. No. is required")
    .refine((val) => !val || val.length <= 100, "Professional Licence / Reg. No. must be at most 100 characters"),
  any_professional_registration: optionalStr.refine((val) => !val || val.length <= 255, "Professional Registration must be at most 255 characters"),
  software_digital_tools: optionalStr.refine((val) => !val || val.length <= 255, "Software / Digital Tools must be at most 255 characters"),
  has_own_vehicle: optionalStr.refine((val) => val && val.trim().length > 0, "Please select vehicle option"),

  // ── Emergency Contact ───────────────────────────────────────────────────────
  emergency_contact_name: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Emergency contact name is required",
  ),
  emergency_contact_relation: optionalStr,
  emergency_contact_phone: optionalStr
    .refine(
      (val) => val && val.trim().length > 0,
      "Emergency contact phone is required",
    )
    .refine((val) => !val || /^[0-9]{10}$/.test(val), {
      message: "Emergency contact phone must be a 10-digit number",
    }),

  // ── Agreements & Compliance ─────────────────────────────────────────────────
  agreement_signed: optionalStr,
  agreement_date: optionalStr,
  agreement_document: optionalStr,
  police_verification: optionalStr,
  police_verification_date: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Police verification date is required",
  ),
  police_verification_document: optionalStr,
  photo_media_consent: optionalStr,
  pocso_training: optionalStr,
  nda_confidentiality_signed: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "NDA / confidentiality status is required",
  ),

  // ── Enrolment & Status ──────────────────────────────────────────────────────
  branch_id: optionalNum,
  department_id: optionalNum,
  joining_date: optionalStr.refine(
    (val) => val && val.trim().length > 0,
    "Joining date is required",
  ),
  coordinator_user_id: optionalNum,
  status: optionalStr.refine((val) => val && val.trim().length > 0, "Status is required").default("active"),
  exit_reason: optionalStr,
  exit_date: optionalStr,
  coordinator_notes: optionalStr,

  // ── Skills & Expertise (Skills tab — optional here, required via trigger) ───
  /**
   * primary_skill_area and available_days are required when saving the Skills
   * tab (handleSaveSkills calls trigger(skillsFields)).  At the schema level
   * they are kept optional so the Registration tab submit never blocks on
   * fields that haven't been rendered yet.
   */
  primary_skill_area: optionalStr
    .refine((val) => !val || val.length <= 50, "Primary skill area must be at most 50 characters")
    .optional(),
  specific_skills: optionalStr.refine((val) => !val || val.length <= 255, "Specific Skills must be at most 255 characters").optional(),
  proficiency_level: optionalStr.optional(),
  can_train_others: z.boolean().default(false).optional(),
  first_aid_certified: optionalStr.optional(),
  driving_licence: optionalStr.optional(),

  // ── Availability (Skills tab) ───────────────────────────────────────────────
  available_days: optionalStr.optional(),
  preferred_shift: optionalStr.optional(),
  max_hours_per_week: optionalNum.optional(),
  willing_to_travel_outstation: optionalStr.optional(),
  available_for_emergencies: optionalStr.optional(),
  can_work_remotely: optionalStr.optional(),
  unavailable_periods: optionalStr.optional(),

  // ── Preferences (Skills tab) ────────────────────────────────────────────────
  preferred_work_type: optionalStr.optional(),
  preferred_cause_area: optionalStr.optional(),
  preferred_project_id: optionalNum.optional(),
  motivation: optionalStr.optional(),
}).superRefine((data, ctx) => {
  if (!data.id_number || data.id_number.trim().length === 0) return;

  const idType = (data.id_proof_type || "").toLowerCase().trim();
  const rawId = data.id_number.trim();
  const cleanId = rawId.replace(/[\s-]/g, "");

  if (idType.includes("aadhaar")) {
    if (!/^\d{12}$/.test(cleanId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["id_number"],
        message: "Aadhaar number must be exactly 12 digits (e.g. 123456789012)",
      });
    }
  } else if (idType.includes("pan")) {
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(cleanId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["id_number"],
        message: "PAN must be 10 characters (5 letters, 4 digits, 1 letter, e.g. ABCDE1234F)",
      });
    }
  } else if (idType.includes("driving") || idType.includes("licence") || idType.includes("license")) {
    if (!/^[A-Za-z0-9]{10,20}$/.test(cleanId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["id_number"],
        message: "Driving Licence must be between 10 to 20 alphanumeric characters (e.g. MH1420110012345)",
      });
    }
  } else if (idType.includes("voter")) {
    if (!/^[A-Za-z0-9]{10}$/.test(cleanId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["id_number"],
        message: "Voter ID must be 10 alphanumeric characters (e.g. ABC1234567)",
      });
    }
  } else if (idType.includes("passport")) {
    if (!/^[A-Za-z]{1}[0-9]{7}$/.test(cleanId) && !/^[A-Za-z0-9]{8}$/.test(cleanId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["id_number"],
        message: "Passport number must be 8 alphanumeric characters (e.g. A1234567)",
      });
    }
  }
});

export type VolunteerFormData = z.infer<typeof volunteerSchema>;
