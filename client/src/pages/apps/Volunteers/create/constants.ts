// ─── Dropdown options (mirror HTML UI spec) ───────────────────────────────────

export const GENDERS = [
  "Male",
  "Female",
  "Transgender",
  "Prefer not to say",
] as const;

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "O+",
  "O-",
  "AB+",
  "AB-",
  "Unknown",
] as const;

export const DISTRICTS = ["Nashik", "Pune", "Aurangabad", "Nagpur"] as const;

export const OCCUPATIONS = [
  "Healthcare professional",
  "Teacher / educator",
  "Student",
  "Engineer / IT professional",
  "Lawyer / legal professional",
  "Social worker",
  "Govt. employee",
  "Self-employed / business",
  "Retired",
  "Homemaker",
  "Other",
] as const;

export const QUALIFICATIONS = [
  "Below 10th",
  "10th pass",
  "12th pass",
  "Diploma",
  "Graduate",
  "Post-graduate",
  "Doctorate",
  "Professional degree (MBBS, LLB etc.)",
] as const;

export const AGREEMENT_OPTIONS = ["Yes — signed", "No — pending"] as const;

export const VERIFICATION_OPTIONS = [
  "Yes",
  "No",
  "In progress",
  "Not required",
] as const;

export const CONSENT_OPTIONS = [
  "Yes — all uses",
  "Yes — internal only",
  "No consent given",
] as const;

export const POCSO_OPTIONS = [
  "Yes — trained",
  "Pending training",
  "Not applicable",
] as const;

export const NDA_OPTIONS = [
  "Yes — signed",
  "No — pending",
  "Not applicable",
] as const;

export const STATUSES = ["active", "inactive", "on_hold", "exited"] as const;

export const EXIT_REASONS = [
  "Relocation",
  "Health reasons",
  "Work commitment",
  "Personal reasons",
  "Programme ended",
  "Other",
] as const;

export const RELIGIONS = [
  "Hinduism",
  "Islam",
  "Christianity",
  "Sikhism",
  "Buddhism",
  "Jainism",
  "Zoroastrianism",
  "Other",
  "Prefer not to say",
] as const;

export const NATIONALITIES = [
  "Indian",
  "USA",
  "UK",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Japan",
  "China",
  "Other",
] as const;

export const VEHICLE_OPTIONS = ["Yes", "No"] as const;

export const SKILL_AREAS = [
  "Medical / health",
  "Education / teaching",
  "Legal aid",
  "Counselling / psychosocial",
  "IT / technology",
  "Logistics / operations",
  "Photography / videography",
  "Fundraising / communications",
  "Community mobilisation",
  "Research / data analysis",
  "Administration / HR",
  "Other",
] as const;

export const PROFICIENCY_LEVELS = [
  "Expert",
  "Proficient",
  "Intermediate",
  "Beginner",
] as const;

export const FIRST_AID_OPTIONS = [
  "No",
  "Yes — basic",
  "Yes — advanced / BLS",
] as const;

export const DRIVING_OPTIONS = [
  "No licence",
  "Two-wheeler",
  "LMV (car / jeep)",
  "HMV (truck / bus)",
] as const;

export const AVAILABLE_DAYS = [
  "Weekdays only",
  "Weekends only",
  "Weekdays + weekends",
  "Flexible",
] as const;

export const SHIFTS = [
  "Morning (6am–12pm)",
  "Afternoon (12pm–5pm)",
  "Evening (5pm–9pm)",
  "Full day",
  "Flexible",
] as const;

export const TRAVEL_OUTSTATION = [
  "Yes — up to 3 days",
  "Occasionally only",
  "No — local only",
] as const;

export const EMERGENCY_AVAIL = [
  "Yes — immediate",
  "Yes — with 24 hr notice",
  "No",
] as const;

export const REMOTE_OPTIONS = ["Yes", "No", "Partially"] as const;

export const WORK_TYPES = [
  "Field / on-site",
  "Office / centre-based",
  "Remote / online",
  "No preference",
] as const;
