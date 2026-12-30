import bcrypt from "bcrypt";
import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import { getActiveOrganizationId } from "../common/util/tenantHelper";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import type { Volunteer } from "@src/interfaces/volunteerinterface";
import { volunteerSaveSchema } from "@src/schemas/volunteerschema";
import { sendWelcomeEmail } from "./emailService";
const logger = pino();

const toNumberParam = (v: any): number | null => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const getCreatedUserId = (created: any): number | null => {
  const rawId =
    typeof created === "object"
      ? (created?.id ?? created?.user_id ?? created?.create_user)
      : created;
  return toNumberParam(rawId);
};

const updateUserDepartment = async (
  connection: PoolClient,
  departmentId: number | null,
  userId: number,
) => {
  if (!departmentId) return;
  await connection.query(`SELECT fn_update_user_department($1, $2)`, [
    departmentId,
    userId,
  ]);
};

const normalizeVolunteerPayload = (value: any): any => {
  if (value === "" || (typeof value === "number" && Number.isNaN(value))) {
    return null;
  }
  if (Array.isArray(value)) {
    return value.map(normalizeVolunteerPayload);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        normalizeVolunteerPayload(entry),
      ]),
    );
  }
  return value;
};

const toDateInput = (value: any): any => {
  if (!value) return undefined;
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  const text = String(value);
  return text.length >= 10 ? text.slice(0, 10) : text;
};

const toClientNumber = (value: any): any => toNumberParam(value) ?? undefined;

const volunteerDetailQuery = `
  SELECT * FROM public.fn_volunteer_get_by_id($1::BIGINT)`;

const mapDbToClient = (r: any): Volunteer => ({
  id: r.id,
  volunteer_code: r.volunteer_code,
  user_id: r.user_id,
  user_name: r.user_name,
  user_email: r.user_email,
  profile_img: r.profile_img,
  branch_id: toClientNumber(r.branch_id ?? r.user_branch_id),
  branch_name: r.branch_name,
  department_id: toClientNumber(r.department_id ?? r.user_department_id),
  department_name: r.department_name,
  coordinator_name: r.coordinator_name,
  volunteer_type: r.volunteer_type,
  referral_source: r.referral_source,
  first_name: r.first_name,
  last_name: r.last_name,
  date_of_birth: toDateInput(r.date_of_birth),
  gender: r.gender,
  blood_group: r.blood_group,
  languages_known: r.languages_known,
  mobile: r.mobile,
  email: r.email,
  whatsapp_number: r.whatsapp_number,
  address_id: toClientNumber(r.address_id),
  address: r.address ?? r.street ?? r.address_line1 ?? r.full_address,
  address_line1: r.address_line1 ?? r.street ?? r.address,
  address_line2: r.address_line2,
  street: r.street ?? r.address_line1 ?? r.address,
  state_id: toClientNumber(r.state_id),
  city_id: toClientNumber(r.city_id),
  state: r.state ?? r.state_name,
  city: r.city ?? r.city_name,
  country: r.country,
  address_type: r.address_type,
  postal_code: r.postal_code ?? r.pincode,
  full_address: r.full_address ?? r.address,
  district: r.district,
  pincode: r.pincode ?? r.postal_code,
  travel_radius_km: toClientNumber(r.travel_radius_km),
  occupation: r.occupation,
  organisation_institution: r.organisation_institution,
  highest_qualification: r.highest_qualification,
  emergency_contact_name: r.emergency_contact_name,
  emergency_contact_relation: r.emergency_contact_relation,
  emergency_contact_phone: r.emergency_contact_phone,
  agreement_signed: r.agreement_signed,
  agreement_date: toDateInput(r.agreement_date),
  police_verification: r.police_verification,
  photo_media_consent: r.photo_media_consent,
  pocso_training: r.pocso_training,
  joining_date: toDateInput(r.joining_date),
  coordinator_user_id: toClientNumber(r.coordinator_user_id),
  status: r.status,
  exit_reason: r.exit_reason,
  coordinator_notes: r.coordinator_notes,
  primary_skill_area: r.primary_skill_area,
  specific_skills: r.specific_skills,
  proficiency_level: r.proficiency_level,
  can_train_others: r.can_train_others,
  first_aid_certified: r.first_aid_certified,
  driving_licence: r.driving_licence,
  available_days: r.available_days,
  preferred_shift: r.preferred_shift,
  max_hours_per_week: toClientNumber(r.max_hours_per_week),
  willing_to_travel_outstation: r.willing_to_travel_outstation,
  available_for_emergencies: r.available_for_emergencies,
  can_work_remotely: r.can_work_remotely,
  unavailable_periods: r.unavailable_periods,
  preferred_work_type: r.preferred_work_type,
  preferred_cause_area: r.preferred_cause_area,
  preferred_project_id: toClientNumber(r.preferred_project_id),
  motivation: r.motivation,
  id_number: r.id_number,
  id_proof_file: r.id_proof_file,
  nationality: r.nationality,
  mother_tongue: r.mother_tongue,
  religion: r.religion,
  designation_year_of_study: r.designation_year_of_study,
  has_own_vehicle: r.has_own_vehicle,
  years_of_experience: toClientNumber(r.years_of_experience),
  professional_licence_no: r.professional_licence_no,
  agreement_document: r.agreement_document,
  police_verification_file: r.police_verification_file,
  police_verification_date: toDateInput(r.police_verification_date),
  nda_confidentiality_signed: r.nda_confidentiality_signed,
  exit_date: toDateInput(r.exit_date),
  software_digital_tools: r.software_digital_tools,
  any_professional_registration: r.any_professional_registration,
  created_by: r.created_by,
  created_at: r.created_at,
  updated_by: r.updated_by,
  updated_at: r.updated_at,
});

// GET /volunteer
const getAllVolunteers = async (req: Request, res: Response): Promise<void> => {
  try {
    const status = (req.query.status as string) || null;
    const departmentId = req.query.department_id
      ? Number(req.query.department_id)
      : null;

    const currentUser = (req as any).user;
    const isVolunteerRole = Number(currentUser?.role_id) === 10;
    const userBranchId = toNumberParam(currentUser?.branch_id);

    // Force branch_id from logged-in user's token if they have one;
    // otherwise fall back to query param (e.g. super admin browsing)
    const branchId = userBranchId
      ? userBranchId
      : req.query.branch_id
        ? Number(req.query.branch_id)
        : null;

    const orgId = getActiveOrganizationId(req);

    const result = await pool.query(
      `SELECT * FROM public.fn_volunteer_get_all($1, $2, $3, $4)`,
      [status, branchId, departmentId, orgId],
    );

    let data = result.rows.map(mapDbToClient);

    // Volunteer: only their own entry
    if (isVolunteerRole) {
      data = data.filter((v) => Number(v.user_id) === Number(currentUser?.id));
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data,
    });
  } catch (error: any) {
    logger.error(error);
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  }
};
// GET /volunteer/:id
const getVolunteerById = async (req: Request, res: Response): Promise<void> => {
  try {
    const volunteerId = toNumberParam(req.params.id);
    if (!volunteerId) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid volunteer id is required" });
      return;
    }

    const result = await pool.query(volunteerDetailQuery, [volunteerId]);

    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Volunteer not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: mapDbToClient(result.rows[0]),
    });
  } catch (error: any) {
    logger.error(error);
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  }
};

// GET /volunteer/next-code
const getNextVolunteerCode = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const result = await pool.query(
      `SELECT public.fn_volunteer_next_code() AS next_code`,
    );
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0]?.next_code || null,
    });
  } catch (error: any) {
    logger.error(error);
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  }
};

// POST /volunteer/add
const addVolunteer = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const parsed = volunteerSaveSchema.safeParse(
      normalizeVolunteerPayload(req.body),
    );
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: `Validation error: ${msg}` });
      return;
    }

    const v = parsed.data as Volunteer & Record<string, any>;
    const createdBy = toNumberParam(v.created_by ?? (req as any).user?.id);
    const password = v.password_hash || v.password;
    const shouldCreateUser = !v.user_id || Boolean(password);

    if (shouldCreateUser && !password) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Password is required to create the volunteer user account",
      });
      return;
    }

    if (shouldCreateUser && !v.email) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Email is required to create the volunteer user account",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const organizationId = toNumberParam(
      getActiveOrganizationId(req) ?? v.organization_id ?? (req as any).user?.organization_id,
    );
    let branchId = toNumberParam(v.branch_id ?? (req as any).user?.branch_id);
    let departmentId = toNumberParam(v.department_id);
    let coordinatorUserId = toNumberParam(v.coordinator_user_id);
    let preferredProjectId = toNumberParam(v.preferred_project_id);
    const roleId = toNumberParam(10); //assuming role_id 10 is for volunteers
    const userTypeId = toNumberParam(v.user_type_id);
    const stateId = toNumberParam(v.state_id ?? v.state);
    const cityId = toNumberParam(v.city_id ?? v.city);
    const addressLine =
      v.street || v.address_line1 || v.address || v.full_address || null;
    const pincode = v.postal_code || v.pincode || null;
    const country = v.country || null;
    const addressType = v.address_type || "home";

    let userId = toNumberParam(v.user_id);
    let addressId = toNumberParam(v.address_id);

    // Validate foreign keys safely to avoid 23503 errors on non-existent references
    if (branchId) {
      const bCheck = await connection.query("SELECT id FROM public.branches WHERE id = $1", [branchId]);
      if (!bCheck.rows.length) {
        branchId = null;
      }
    }
    if (!branchId && organizationId) {
      const defBranch = await connection.query(
        "SELECT id FROM public.branches WHERE organization_id = $1 ORDER BY is_main DESC NULLS LAST, id ASC LIMIT 1",
        [organizationId],
      );
      if (defBranch.rows.length) {
        branchId = Number(defBranch.rows[0].id);
      }
    }

    if (departmentId) {
      const dCheck = await connection.query("SELECT id FROM public.department WHERE id = $1", [departmentId]);
      if (!dCheck.rows.length) {
        departmentId = null;
      }
    }

    if (coordinatorUserId) {
      const uCheck = await connection.query("SELECT id FROM public.users WHERE id = $1", [coordinatorUserId]);
      if (!uCheck.rows.length) {
        coordinatorUserId = null;
      }
    }

    if (preferredProjectId) {
      const pCheck = await connection.query("SELECT id FROM public.projects WHERE id = $1", [preferredProjectId]);
      if (!pCheck.rows.length) {
        preferredProjectId = null;
      }
    }

    if (shouldCreateUser) {
      const existing = await connection.query(
        `SELECT public.fn_user_email_exists_in_organization(
           $1::varchar, $2::bigint, NULL::bigint
         ) AS exists`,
        [v.email, organizationId],
      );
      if (existing.rows[0]?.exists === true) {
        await connection.query("ROLLBACK");
        res.status(HttpStatusCodes.CONFLICT).json({
          success: false,
          message: "Email already registered",
        });
        return;
      }

      if (
        !addressId &&
        (addressLine || stateId || cityId || pincode || country)
      ) {
        const insertAddr = await connection.query(
          `SELECT public.fn_address_create(
             $1::bigint, $2::bigint, $3::text, $4::text, $5::text,
             $6::text, $7::text, $8::bigint, $9::bigint
           ) AS address_id`,
          [
            stateId,
            cityId,
            addressLine,
            country,
            pincode,
            addressType,
            "volunteer",
            createdBy,
            null,
          ],
        );
        addressId = toNumberParam(insertAddr.rows[0]?.address_id);
      }

      const nextUserId = await connection.query(
        `SELECT public.get_next_user_id() AS next_id`,
      );
      const publicUserId =
        toNumberParam(req.body.user_code ?? req.body.public_user_id) ??
        Number(nextUserId.rows[0].next_id);
      const passwordHash = await bcrypt.hash(password, 10);
      const name = `${v.first_name} ${v.last_name}`.trim();

      const createResult = await connection.query(
        `SELECT public.create_user(
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13
          ) AS create_user`,
        [
          publicUserId,
          organizationId,
          branchId,
          roleId,
          userTypeId,
          addressId,
          name,
          v.email,
          v.mobile,
          addressLine,
          v.profile_img || null,
          passwordHash,
          createdBy,
        ],
      );

      userId = getCreatedUserId(createResult.rows[0]?.create_user);
      if (!userId) {
        throw new Error("User created, but the new user id was not returned");
      }

      await updateUserDepartment(connection, departmentId, userId);
    }

    if (!userId) {
      throw new Error("user_id is required for volunteer registration");
    }

    const result = await connection.query(
      `SELECT * FROM public.fn_volunteer_create(
        $1::varchar, $2::bigint, $3::bigint, $4::bigint, $5::varchar, $6::varchar, $7::varchar, $8::varchar, $9::date, $10::varchar,
        $11::varchar, $12::varchar, $13::varchar, $14::varchar, $15::varchar, $16::integer, $17::varchar, $18::varchar, $19::varchar, $20::varchar,
        $21::varchar, $22::varchar, $23::varchar, $24::date, $25::varchar, $26::varchar, $27::varchar, $28::date, $29::bigint, $30::varchar,
        $31::varchar, $32::varchar, $33::varchar, $34::varchar, $35::varchar, $36::boolean, $37::varchar, $38::varchar, $39::varchar, $40::varchar,
        $41::integer, $42::varchar, $43::varchar, $44::varchar, $45::varchar, $46::varchar, $47::varchar, $48::bigint, $49::varchar, $50::bigint,
        $51::varchar, $52::varchar, $53::varchar, $54::varchar, $55::varchar, $56::varchar, $57::varchar, $58::integer, $59::varchar, $60::varchar,
        $61::varchar, $62::date, $63::varchar, $64::date, $65::varchar, $66::varchar, $67::varchar
      )`,
      [
        v.volunteer_code || null,
        userId,
        branchId,
        departmentId,
        v.volunteer_type || null,
        v.referral_source || null,
        v.first_name,
        v.last_name,
        v.date_of_birth || null,
        v.gender || null,
        v.blood_group || null,
        v.languages_known || null,
        v.mobile,
        v.email || null,
        v.whatsapp_number || null,
        v.travel_radius_km ?? null,
        v.occupation || null,
        v.organisation_institution || null,
        v.highest_qualification || null,
        v.emergency_contact_name || null,
        v.emergency_contact_relation || null,
        v.emergency_contact_phone || null,
        v.agreement_signed || null,
        v.agreement_date || null,
        v.police_verification || null,
        v.photo_media_consent || null,
        v.pocso_training || null,
        v.joining_date || null,
        coordinatorUserId ?? null,
        v.status || "active",
        v.exit_reason || null,
        v.coordinator_notes || null,
        v.primary_skill_area || null,
        v.specific_skills || null,
        v.proficiency_level || null,
        v.can_train_others ?? null,
        v.first_aid_certified || null,
        v.driving_licence || null,
        v.available_days || null,
        v.preferred_shift || null,
        v.max_hours_per_week ?? null,
        v.willing_to_travel_outstation || null,
        v.available_for_emergencies || null,
        v.can_work_remotely || null,
        v.unavailable_periods || null,
        v.preferred_work_type || null,
        v.preferred_cause_area || null,
        preferredProjectId ?? null,
        v.motivation || null,
        createdBy,
        v.id_number || null,
        v.id_proof_file || null,
        v.nationality || null,
        v.mother_tongue || null,
        v.religion || null,
        v.designation_year_of_study || null,
        v.has_own_vehicle ?? null,
        v.years_of_experience ?? null,
        v.professional_licence_no || null,
        v.agreement_document || null,
        v.police_verification_file || null,
        v.police_verification_date || null,
        v.nda_confidentiality_signed ?? null,
        v.exit_date || null,
        v.software_digital_tools || null,
        v.any_professional_registration || null,
        v.id_proof_type || null
      ],
    );

    const volunteerId = result.rows[0]?.id;
    if (volunteerId && organizationId !== null) {
      await connection.query(
        "SELECT public.fn_assign_organization('volunteers', $1::bigint, $2::bigint)",
        [volunteerId, organizationId],
      );
    }
    const createdVolunteer = volunteerId
      ? await connection.query(volunteerDetailQuery, [volunteerId])
      : result;

    await connection.query("COMMIT");

    if (v.email) {
      sendWelcomeEmail(
        v.email as string,
        `${v.first_name} ${v.last_name}`.trim(),
        "Volunteer",
        password as string | undefined,
        {
          req,
          organization_id: organizationId || undefined,
        }
      );
    }

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Volunteer registered successfully",
      data: mapDbToClient(createdVolunteer.rows[0] || result.rows[0]),
    });
  } catch (error: any) {
    if (connection) await connection.query("ROLLBACK").catch(() => undefined);
    logger.error(error);

    if (error.code === "23505") {
      res.status(HttpStatusCodes.CONFLICT).json({
        success: false,
        message: error.constraint?.includes("volunteers")
          ? "This user is already registered as a volunteer"
          : "Email already registered",
      });
      return;
    }

    if (error.code === "23503") {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid user_id, coordinator_user_id, or related reference",
      });
      return;
    }

    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// PUT /volunteer/update
const updateVolunteer = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    if (!req.body.id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "id is required" });
      return;
    }

    const parsed = volunteerSaveSchema.safeParse(
      normalizeVolunteerPayload(req.body),
    );
    if (!parsed.success) {
      const msg = parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: `Validation error: ${msg}` });
      return;
    }

    const v = parsed.data as Volunteer;

    connection = await pool.connect();
    await connection.query("BEGIN");

    let branchId = toNumberParam(v.branch_id);
    let departmentId = toNumberParam(v.department_id);
    let coordinatorUserId = toNumberParam(v.coordinator_user_id);
    let preferredProjectId = toNumberParam(v.preferred_project_id);

    if (branchId) {
      const bCheck = await connection.query("SELECT id FROM public.branches WHERE id = $1", [branchId]);
      if (!bCheck.rows.length) branchId = null;
    }
    if (departmentId) {
      const dCheck = await connection.query("SELECT id FROM public.department WHERE id = $1", [departmentId]);
      if (!dCheck.rows.length) departmentId = null;
    }
    if (coordinatorUserId) {
      const uCheck = await connection.query("SELECT id FROM public.users WHERE id = $1", [coordinatorUserId]);
      if (!uCheck.rows.length) coordinatorUserId = null;
    }
    if (preferredProjectId) {
      const pCheck = await connection.query("SELECT id FROM public.projects WHERE id = $1", [preferredProjectId]);
      if (!pCheck.rows.length) preferredProjectId = null;
    }

    await connection.query(
      `SELECT public.fn_volunteer_update(
        $1::integer, $2::integer, $3::integer, $4::varchar, $5::varchar, $6::varchar, $7::varchar, $8::date, $9::varchar, $10::varchar,
        $11::varchar, $12::varchar, $13::varchar, $14::varchar, $15::integer, $16::varchar, $17::varchar, $18::varchar, $19::varchar, $20::varchar,
        $21::varchar, $22::varchar, $23::date, $24::varchar, $25::varchar, $26::varchar, $27::date, $28::integer, $29::varchar, $30::varchar,
        $31::text, $32::varchar, $33::varchar, $34::varchar, $35::boolean, $36::varchar, $37::varchar, $38::varchar, $39::varchar, $40::integer,
        $41::varchar, $42::varchar, $43::varchar, $44::text, $45::varchar, $46::varchar, $47::integer, $48::text, $49::integer, $50::varchar,
        $51::varchar, $52::varchar, $53::varchar, $54::varchar, $55::varchar, $56::varchar, $57::integer, $58::varchar, $59::varchar, $60::varchar,
        $61::date, $62::varchar, $63::date, $64::varchar, $65::varchar, $66::varchar
      )`,
      [
        v.id, // 1
        branchId, // 2
        departmentId, // 3
        v.volunteer_type || null, // 4
        v.referral_source || null, // 5
        v.first_name, // 6
        v.last_name, // 7
        v.date_of_birth || null, // 8
        v.gender || null, // 9
        v.blood_group || null, // 10
        v.languages_known || null, // 11
        v.mobile, // 12
        v.email || null, // 13
        v.whatsapp_number || null, // 14
        v.travel_radius_km ?? null, // 15
        v.occupation || null, // 16
        v.organisation_institution || null, // 17
        v.highest_qualification || null, // 18
        v.emergency_contact_name || null, // 19
        v.emergency_contact_relation || null, // 20
        v.emergency_contact_phone || null, // 21
        v.agreement_signed || null, // 22
        v.agreement_date || null, // 23
        v.police_verification || null, // 24
        v.photo_media_consent || null, // 25
        v.pocso_training || null, // 26
        v.joining_date || null, // 27
        coordinatorUserId ?? null, // 28
        v.status || null, // 29
        v.exit_reason || null, // 30
        v.coordinator_notes || null, // 31
        v.primary_skill_area || null, // 32
        v.specific_skills || null, // 33
        v.proficiency_level || null, // 34
        v.can_train_others ?? null, // 35
        v.first_aid_certified || null, // 36
        v.driving_licence || null, // 37
        v.available_days || null, // 38
        v.preferred_shift || null, // 39
        v.max_hours_per_week ?? null, // 40
        v.willing_to_travel_outstation || null, // 41
        v.available_for_emergencies || null, // 42
        v.can_work_remotely || null, // 43
        v.unavailable_periods || null, // 44
        v.preferred_work_type || null, // 45
        v.preferred_cause_area || null, // 46
        preferredProjectId ?? null, // 47
        v.motivation || null, // 48
        v.updated_by ?? null, // 49
        v.id_number || null, // 50
        v.id_proof_file || null, // 51
        v.nationality || null, // 52
        v.mother_tongue || null, // 53
        v.religion || null, // 54
        v.designation_year_of_study || null, // 55
        v.has_own_vehicle ?? null, // 56
        v.years_of_experience ?? null, // 57
        v.professional_licence_no || null, // 58
        v.agreement_document || null, // 59
        v.police_verification_file || null, // 60
        v.police_verification_date || null, // 61
        v.nda_confidentiality_signed ?? null, // 62
        v.exit_date || null, // 63
        v.software_digital_tools || null, // 64
        v.any_professional_registration || null, // 65
        v.id_proof_type || null, // 66
      ],
    );

    await connection.query("COMMIT");

    const result = await pool.query(volunteerDetailQuery, [v.id]);

    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Volunteer not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Volunteer updated successfully",
      data: mapDbToClient(result.rows[0]),
    });
  } catch (error: any) {
    if (connection) await connection.query("ROLLBACK").catch(() => undefined);
    logger.error(error);
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// DELETE /volunteer/delete/:id
const deleteVolunteer = async (req: Request, res: Response): Promise<void> => {
  try {
    await pool.query(`SELECT public.fn_volunteer_delete($1, $2)`, [
      Number(req.params.id),
      req.body.updated_by || null,
    ]);

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Volunteer deleted successfully" });
  } catch (error: any) {
    logger.error(error);
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  }
};

export default {
  getAllVolunteers,
  getVolunteerById,
  getNextVolunteerCode,
  addVolunteer,
  updateVolunteer,
  deleteVolunteer,
};
