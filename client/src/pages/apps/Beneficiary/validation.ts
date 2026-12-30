import { z } from "zod";
import type {
  BankDetail,
  Document,
  EducationDetails,
  FamilyMember,
  PersonalInfo,
} from "@/interface/beneficiaryInterface";

export type ValidationResult = {
  isValid: boolean;
  errors: Record<string, string>;
};

const requiredString = (message: string) => z.string().trim().min(1, message);

const requiredNumber = (message: string) =>
  z.number({ message }).positive(message);

const optionalTextField = (regex: RegExp, message: string) =>
  z
    .union([
      z.string().trim().regex(regex, message),
      z.string().trim().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional();

const optionalDateField = (message = "Invalid date format") =>
  z
    .union([
      z.string().trim().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, message),
      z.string().trim().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional()
    .refine((val) => {
      if (!val) return true;
      const date = new Date(val);
      if (isNaN(date.getTime())) return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      date.setHours(0, 0, 0, 0);
      return date <= today;
    }, "Date cannot be in the future");

const mapZodErrors = (error: z.ZodError): ValidationResult => {
  const errors: Record<string, string> = {};

  error.issues.forEach((issue) => {
    const field = String(issue.path[0] || "form");
    if (!errors[field]) {
      errors[field] = issue.message;
    }
  });

  return { isValid: false, errors };
};

const parseValidation = (schema: z.ZodTypeAny, data: unknown) => {
  const result = schema.safeParse(data);
  if (result.success) {
    return { isValid: true, errors: {} };
  }

  return mapZodErrors(result.error);
};

const personalInfoSchema = z.object({
  first_name: z
    .string()
    .min(1, "First name is required")
    .regex(/^[A-Za-z]+$/, "First name must contain only alphabets and must not contain spaces"),
  middle_name: z
    .union([
      z.string().regex(/^[A-Za-z]*$/, "Middle name must contain only alphabets and must not contain spaces"),
      z.string().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional(),
  last_name: z
    .string()
    .min(1, "Last name is required")
    .regex(/^[A-Za-z]+$/, "Last name must contain only alphabets and must not contain spaces"),
  gender: requiredNumber("Gender is required"),
  date_of_birth: z
    .string()
    .trim()
    .min(1, "Date of birth is required")
    .refine((val) => !isNaN(Date.parse(val)), "Invalid date format")
    .refine((val) => {
      const dob = new Date(val);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      dob.setHours(0, 0, 0, 0);
      return dob <= today;
    }, "Date of birth cannot be in the future")
    .refine((val) => {
      const dob = new Date(val);
      const today = new Date();
      const minAge = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
      return dob <= minAge;
    }, "Beneficiary must be at least 18 years old"),
  mobile_no: requiredString("Mobile number is required").regex(
    /^(?!0{10})[6-9]\d{9}$/,
    "Mobile number must be a 10-digit Indian mobile number",
  ),
  email: z
    .union([
      z.string().trim().email("Invalid email format"),
      z.string().trim().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional(),
  village: optionalTextField(/^[A-Za-z0-9\s,.'/-]+$/, "Village can contain letters, numbers, spaces, commas, periods, apostrophes and hyphens"),
  taluka: optionalTextField(/^[A-Za-z0-9\s,.'/-]+$/, "Taluka / Block can contain letters, numbers, spaces, commas, periods, apostrophes and hyphens"),
  address_line1: optionalTextField(/^[A-Za-z0-9\s,.'/#-]+$/, "Address Line 1 can contain letters, numbers, spaces, commas, periods, apostrophes, slashes, hashes and hyphens"),
  languages_known: optionalTextField(/^[A-Za-z\s,]+$/, "Languages known can contain only letters, commas and spaces"),
  id_number: optionalTextField(/^[A-Za-z0-9\s-/]+$/, "ID number can contain letters, numbers, spaces, hyphens and slashes"),
  pincode: z
    .union([
      z
        .string()
        .trim()
        .regex(/^\d{6}$/, "Pincode must be a 6-digit number"),
      z.string().trim().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional(),
  marital_status: z.number().nullable().optional(),
  caste_category: z.number().nullable().optional(),
  blood_group: z.number().nullable().optional(),
  vulnerability_type: z.number().nullable().optional(),
  id_type: z.number().nullable().optional(),
  state_id: z.number().nullable().optional(),
  city_id: z.number().nullable().optional(),
});

const familyMemberSchema = z
  .object({
    member_name: z
      .union([
        z
          .string()
          .trim()
          .regex(/^[^0-9]*$/, "Family member name should not contain numbers"),
        z.string().trim().length(0),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    name: z
      .union([
        z
          .string()
          .trim()
          .regex(/^[^0-9]*$/, "Family member name should not contain numbers"),
        z.string().trim().length(0),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    relation: z
      .number({ message: "Relation type is required" })
      .positive("Relation type is required")
      .nullable()
      .optional(),
    relation_type: z
      .number({ message: "Relation type is required" })
      .positive("Relation type is required")
      .nullable()
      .optional(),
    age: z
      .union([
        z
          .number()
          .min(0, "Age must be between 0 and 120")
          .max(120, "Age must be between 0 and 120"),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    mobile: z
      .union([
        z
          .string()
          .trim()
          .regex(
            /^(?!0{10})[6-9]\d{9}$/,
            "Mobile number must be a 10-digit Indian mobile number",
          ),
        z.string().trim().length(0),
        z.null(),
        z.undefined(),
      ])
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.relation && !data.relation_type) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["relation_type"],
        message: "Relation type is required",
      });
    }

    if (!data.member_name?.trim() && !data.name?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["member_name"],
        message: "Family member name is required",
      });
    }
  });

const keyPersonnelSchema = z
  .object({
    member_name: z
      .union([
        z
          .string()
          .regex(/^[a-zA-Z]/, "Name must start with an alphabet letter"),
        z.string().length(0),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    name: z
      .union([
        z
          .string()
          .regex(/^[a-zA-Z]/, "Name must start with an alphabet letter"),
        z.string().length(0),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    relation: z
      .number({ message: "Designation / Role is required" })
      .positive("Designation / Role is required")
      .nullable()
      .optional(),
    relation_type: z
      .number({ message: "Designation / Role is required" })
      .positive("Designation / Role is required")
      .nullable()
      .optional(),
    age: z
      .union([
        z
          .number()
          .min(0, "Age must be between 0 and 120")
          .max(120, "Age must be between 0 and 120"),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    mobile: z
      .union([
        z
          .string()
          .trim()
          .regex(
            /^(?!0{10})[6-9]\d{9}$/,
            "Mobile number must be a 10-digit Indian mobile number",
          ),
        z.string().trim().length(0),
        z.null(),
        z.undefined(),
      ])
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.relation && !data.relation_type) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["relation_type"],
        message: "Designation / Role is required",
      });
    }

    if (!data.member_name?.trim() && !data.name?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["member_name"],
        message: "Personnel name is required",
      });
    }
  });

const documentSchema = z.object({
  document_type: requiredNumber("Document type is required"),
  document_number: requiredString("Document number is required"),
  file_path: requiredString("Please upload a document file"),
  file_size: z
    .union([
      z.number().max(5 * 1024 * 1024, "File size must be under 5MB"),
      z.null(),
      z.undefined(),
    ])
    .optional(),
});

const educationSchema = z
  .object({
    education_status: requiredNumber("Education status is required"),
    current_class_grade: z.string().optional(),
    school_institution_name: z.string().optional(),
    scholarship_received: z.boolean().optional(),
    scholarship_amount: z
      .union([z.number(), z.null(), z.undefined()])
      .optional(),
    distance_from_home_km: z
      .union([z.number(), z.null(), z.undefined()])
      .optional(),
    isCurrentlyStudying: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.isCurrentlyStudying) {
      if (!data.current_class_grade?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["current_class_grade"],
          message: "Current class/grade is required when currently studying",
        });
      }
      if (!data.school_institution_name?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["school_institution_name"],
          message:
            "School/Institution name is required when currently studying",
        });
      }
    }

    if (data.scholarship_received) {
      if (
        data.scholarship_amount === null ||
        data.scholarship_amount === undefined ||
        isNaN(Number(data.scholarship_amount)) ||
        Number(data.scholarship_amount) <= 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["scholarship_amount"],
          message: "Scholarship amount must be a positive number",
        });
      }
    }

    if (
      data.distance_from_home_km !== null &&
      data.distance_from_home_km !== undefined
    ) {
      if (data.distance_from_home_km < 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["distance_from_home_km"],
          message: "Distance must be a non-negative number",
        });
      }
    }
  });

const bankDetailSchema = z.object({
  account_type: requiredNumber("Account type is required"),
  account_number: requiredString("Account number is required").regex(
    /^\d{9,18}$/,
    "Account number must be between 9 and 18 digits",
  ),
  bank_name: requiredString("Bank name is required"),
  branch_name: requiredString("Branch name is required"),
  ifsc_code: requiredString("IFSC code is required").regex(
    /^[A-Z]{4}0[A-Z0-9]{6}$/,
    "IFSC code must be standard format (e.g. SBIN0001234)",
  ),
});

export const getFirstValidationMessage = (
  errors: Record<string, string>,
  fallback = "Please fill all required fields",
) => Object.values(errors)[0] || fallback;

const organizationInfoSchema = z.object({
  first_name: z
  .string()
  .trim()
  .min(1, "Organization name is required")
  .regex(
    /^[A-Za-z0-9&().\s-]+$/,
    "Organization name can only include letters, numbers, spaces, and &().-"
 ),
  mobile_no: requiredString("Mobile number is required").regex(
    /^(?!0{10})[6-9]\d{9}$/,
    "Mobile number must be a 10-digit Indian mobile number",
  ),
  email: z
    .union([
      z.string().trim().email("Invalid email format"),
      z.string().trim().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional(),
  village: optionalTextField(/^[A-Za-z0-9\s,.'/-]+$/, "Village can contain letters, numbers, spaces, commas, periods, apostrophes and hyphens"),
  taluka: optionalTextField(/^[A-Za-z0-9\s,.'/-]+$/, "Taluka / Block can contain letters, numbers, spaces, commas, periods, apostrophes and hyphens"),
  pincode: z
    .union([
      z
        .string()
        .trim()
        .regex(/^\d{6}$/, "Pincode must be a 6-digit number"),
      z.string().trim().length(0),
      z.null(),
      z.undefined(),
    ])
    .optional(),
  address_line1: optionalTextField(/^[A-Za-z0-9\s,.'/#-]+$/, "Address Line 1 can contain letters, numbers, spaces, commas, periods, apostrophes, slashes, hashes and hyphens"),
  languages_known: optionalTextField(/^[A-Za-z\s,]+$/, "Languages known can contain only letters, commas and spaces"),
  id_type: z.number().nullable().optional(),
  id_number: optionalTextField(/^[A-Za-z0-9\s-/]+$/, "ID number can contain letters, numbers, spaces, hyphens and slashes"),
  registration_no: optionalTextField(/^[A-Za-z0-9\s-/.]+$/, "Registration / Reg. No. can contain letters, numbers, spaces, hyphens, slashes and dots"),
  registration_date: optionalDateField(),
  organization_type: z.number().nullable().optional(),
  occupation_id: z.number().nullable().optional(),
  state_id: z.number().nullable().optional(),
  city_id: z.number().nullable().optional(),
});

export const validatePersonalInfoForm = (
  formData: PersonalInfo,
  isOrg?: boolean,
): ValidationResult =>
  parseValidation(isOrg ? organizationInfoSchema : personalInfoSchema, {
    first_name: formData.first_name || "",
    middle_name: formData.middle_name || "",
    last_name: formData.last_name || "",
    gender: formData.gender === null || formData.gender === undefined ? null : Number(formData.gender),
    date_of_birth: formData.date_of_birth || "",
    mobile_no: formData.mobile_no || "",
    email: formData.email,
    village: formData.village || "",
    taluka: formData.taluka || "",
    address_line1: formData.address_line1 || "",
    languages_known: formData.languages_known || "",
    id_number: formData.id_number || "",
    pincode: formData.pincode,
    marital_status: formData.marital_status === null || formData.marital_status === undefined ? null : Number(formData.marital_status),
    caste_category: formData.caste_category === null || formData.caste_category === undefined ? null : Number(formData.caste_category),
    blood_group: formData.blood_group === null || formData.blood_group === undefined ? null : Number(formData.blood_group),
    vulnerability_type: formData.vulnerability_type === null || formData.vulnerability_type === undefined ? null : Number(formData.vulnerability_type),
    id_type: formData.id_type === null || formData.id_type === undefined ? null : Number(formData.id_type),
    state_id: formData.state_id === null || formData.state_id === undefined ? null : Number(formData.state_id),
    city_id: formData.city_id === null || formData.city_id === undefined ? null : Number(formData.city_id),
    registration_no: formData.registration_no || "",
    registration_date: formData.registration_date || "",
    organization_type: formData.organization_type === null || formData.organization_type === undefined || formData.organization_type === "" ? null : Number(formData.organization_type),
    occupation_id: formData.occupation_id === null || formData.occupation_id === undefined ? null : Number(formData.occupation_id),
  });

export const validateFamilyMemberForm = (
  formData: FamilyMember,
  isOrg?: boolean,
): ValidationResult => {
  const rawRelation = formData.relation as any;
  const rawRelationType = formData.relation_type as any;
  const rawAge = formData.age as any;
  return parseValidation(isOrg ? keyPersonnelSchema : familyMemberSchema, {
    member_name: formData.member_name || "",
    name: formData.name || "",
    relation:
      rawRelation === null || rawRelation === undefined || rawRelation === ""
        ? null
        : Number(rawRelation),
    relation_type:
      rawRelationType === null || rawRelationType === undefined || rawRelationType === ""
        ? null
        : Number(rawRelationType),
    age:
      rawAge === null ||
      rawAge === undefined ||
      isNaN(Number(rawAge)) ||
      rawAge === ""
        ? undefined
        : Number(rawAge),
    mobile: formData.mobile,
  });
};

export const validateDocumentForm = (formData: Document): ValidationResult =>
  parseValidation(documentSchema, {
    document_type: formData.document_type,
    document_number: formData.document_number || "",
    file_path: formData.file_path || "",
    file_size: formData.file_size,
  });

export const validateEducationForm = (
  formData: EducationDetails,
  isCurrentlyStudying?: boolean,
): ValidationResult =>
  parseValidation(educationSchema, {
    education_status: formData.education_status,
    current_class_grade: formData.current_class_grade || "",
    school_institution_name: formData.school_institution_name || "",
    scholarship_received: formData.scholarship_received || false,
    scholarship_amount: formData.scholarship_amount,
    distance_from_home_km: formData.distance_from_home_km,
    isCurrentlyStudying,
  });

export const validateBankDetailForm = (
  formData: BankDetail,
): ValidationResult => {
  const rawAccountType = formData.account_type as any;
  return parseValidation(bankDetailSchema, {
    account_type:
      rawAccountType === null || rawAccountType === undefined || rawAccountType === ""
        ? undefined
        : Number(rawAccountType),
    account_number: formData.account_number || "",
    bank_name: formData.bank_name || "",
    branch_name: formData.branch_name || "",
    ifsc_code: (formData.ifsc_code || "").trim().toUpperCase(),
  });
};
