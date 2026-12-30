import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import pool from "@src/db/db";
import { getActiveOrganizationId } from "../common/util/tenantHelper";
import type {
  BeneficiaryDetails,
  FamilyDetails,
  EducationDetails,
  DocumentDetails,
} from "@src/interfaces/beneficiaryInterface";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
const logger = pino();

// Server-side beneficiary code generator - generates sequential codes like BEN0001, BEN0002, etc. per organization
const generateBeneficiaryCode = async (
  connection?: PoolClient,
  orgId?: number | null,
): Promise<string> => {
  let client = connection;
  let shouldRelease = false;

  try {
    // If no connection provided, get one from pool
    if (!client) {
      client = await pool.connect();
      shouldRelease = true;
    }
    // Get the next beneficiary code from PostgreSQL function scoped to organization
    const result = await client.query(
      "SELECT public.get_next_beneficiary_code($1::bigint) AS beneficiary_code",
      [orgId ?? null],
    );

    const beneficiaryCode = result.rows[0]?.beneficiary_code;
    if (!beneficiaryCode) {
      throw new Error("Failed to generate beneficiary code");
    }

    return beneficiaryCode;
  } finally {
    if (shouldRelease && client) {
      client.release();
    }
  }
};

const isUuid = (value: unknown): boolean => {
  return (
    typeof value === "string" &&
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
      value,
    )
  );
};

const normalizeOptionalString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  if (
    normalized.length === 0 ||
    normalized === "undefined" ||
    normalized === "null"
  )
    return null;
  return normalized;
};

const resolveBeneficiaryUuid = async (
  connection: PoolClient,
  beneficiaryId: string | number,
): Promise<string | null> => {
  const raw = String(beneficiaryId);
  if (isUuid(raw)) {
    return raw;
  }
  if (!/^[0-9]+$/.test(raw)) {
    return null;
  }

  const result = await connection.query(
    "SELECT id FROM public.beneficiaries WHERE beneficiary_id = $1::bigint LIMIT 1",
    [raw],
  );
  return result.rows[0]?.id ?? null;
};

const resolveBeneficiaryNumericId = async (
  connection: PoolClient,
  beneficiaryIdOrUuid: string | number,
): Promise<number | null> => {
  const raw = String(beneficiaryIdOrUuid).trim();
  if (/^[0-9]+$/.test(raw)) {
    return Number(raw);
  }
  if (isUuid(raw)) {
    const result = await connection.query(
      "SELECT beneficiary_id FROM public.beneficiaries WHERE id = $1::uuid LIMIT 1",
      [raw],
    );
    return result.rows[0]?.beneficiary_id
      ? Number(result.rows[0].beneficiary_id)
      : null;
  }
  return null;
};

const validateBeneficiaryExists = async (
  connection: PoolClient,
  beneficiaryId: string | number,
): Promise<boolean> => {
  const result = await connection.query(
    "SELECT public.check_beneficiary_exists($1::bigint) AS exists",
    [beneficiaryId],
  );
  return !!result.rows[0]?.exists;
};
const getBeneficiaries = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const orgId = getActiveOrganizationId(req);

    // Return a lightweight list including both uuid `id` and numeric `beneficiary_id`
    const result = await connection.query(
      `SELECT * FROM public.get_beneficiaries_list($1)`,
      [orgId]
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const createBankDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const bankDetails = req.body as any;
    const beneficiaryId = bankDetails.beneficiary_id;
    const beneficiaryIdStr = String(beneficiaryId);

    if (!/^[0-9]+$/.test(beneficiaryIdStr)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT * FROM public.insert_beneficiary_bank_detail(
        $1::bigint,$2::varchar,$3::varchar,$4::varchar,$5::varchar,$6::varchar,
        $7::varchar,$8::varchar,$9::varchar,$10::varchar,$11::varchar
      )
    `;

    const values = [
      beneficiaryId,
      bankDetails.bank_name ?? null,
      bankDetails.account_number ?? null,
      bankDetails.ifsc_code ?? null,
      bankDetails.branch_name ?? null,
      bankDetails.account_type ?? null,
      bankDetails.pf ?? null,
      bankDetails.image_url ?? null,
      bankDetails.image_path ?? null,
      bankDetails.status ?? null,
      bankDetails.created_by ?? null,
    ];

    const result = await connection.query(query, values);
    await connection.query("COMMIT");

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Bank detail created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error creating bank details");
    if (connection) {
      await connection.query("ROLLBACK");
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getBankDetailsByBeneficiaryId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const beneficiaryId = req.params.beneficiaryId;

    if (typeof beneficiaryId !== "string" || !/^[0-9]+$/.test(beneficiaryId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiaryId parameter",
      });
      return;
    }

    connection = await pool.connect();

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT *
      FROM public.get_beneficiary_bank_details_by_beneficiary_id($1::bigint)
      ORDER BY created_at DESC
    `;

    const result = await connection.query(query, [beneficiaryId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching bank details by beneficiary id");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getBankDetailById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || id.trim().length === 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid bank detail id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `
      SELECT *
      FROM public.get_beneficiary_bank_detail_by_id($1::varchar)
    `;

    const result = await connection.query(query, [id]);

    if (!result.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Bank detail not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error fetching bank detail by id");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const updateBankDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;
    const bankDetails = req.body as any;

    if (typeof id !== "string" || id.trim().length === 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid bank detail id",
      });
      return;
    }

    if (
      bankDetails.beneficiary_id !== undefined &&
      !/^[0-9]+$/.test(String(bankDetails.beneficiary_id))
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const existing = await connection.query(
      "SELECT 1 FROM public.beneficiary_bank_details WHERE id = $1",
      [id],
    );

    if (!existing.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Bank detail not found",
      });
      return;
    }

    if (bankDetails.beneficiary_id !== undefined) {
      const beneficiaryExists = await validateBeneficiaryExists(
        connection,
        bankDetails.beneficiary_id,
      );

      if (!beneficiaryExists) {
        await connection.query("ROLLBACK");
        res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Beneficiary not found",
        });
        return;
      }
    }

    const query = `
      SELECT * FROM public.update_beneficiary_bank_detail(
        $1::varchar,$2::bigint,$3::varchar,$4::varchar,$5::varchar,$6::varchar,
        $7::varchar,$8::varchar,$9::varchar,$10::varchar,$11::varchar,$12::varchar
      )
    `;

    const values = [
      id,
      bankDetails.beneficiary_id ?? null,
      bankDetails.bank_name ?? null,
      bankDetails.account_number ?? null,
      bankDetails.ifsc_code ?? null,
      bankDetails.branch_name ?? null,
      bankDetails.account_type ?? null,
      bankDetails.pf ?? null,
      bankDetails.image_url ?? null,
      bankDetails.image_path ?? null,
      bankDetails.status ?? null,
      bankDetails.updated_by ?? null,
    ];

    const result = await connection.query(query, values);

    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Bank detail not found",
      });
      return;
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Bank detail updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error updating bank details");
    if (connection) {
      await connection.query("ROLLBACK");
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const deleteBankDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || id.trim().length === 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid bank detail id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `SELECT * FROM public.delete_beneficiary_bank_detail($1::varchar)`;
    const result = await connection.query(query, [id]);

    if (result.rows[0]?.delete_beneficiary_bank_detail === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Bank detail not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Bank detail deleted successfully",
    });
  } catch (error: any) {
    logger.error(error, "Error deleting bank detail");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getOutcomeSuccessRate = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    
    // Calculate outcome success rate grouped by program_activity
    // success is when status = 'active' or 'completed'
    const query = `SELECT * FROM public.fn_get_outcome_success_rate($1::bigint)`;
    const result = await connection.query(query, [orgId]);
    
    const data = result.rows.map(row => {
      const total = parseInt(row.total, 10);
      return {
        category: row.category,
        count: total,
        rate: total // Keep rate key so we don't break frontend immediately, but return actual count
      };
    });
    
    // Add default categories if missing, just for illustrative dashboard if no real data
    const defaultCategories = ["Edu", "Health", "Nutr", "Skill", "House"];
    if (data.length === 0) {
      defaultCategories.forEach(cat => {
        data.push({ category: cat, count: 0, rate: 0 });
      });
    }

    res.status(HttpStatusCodes.OK).json({ success: true, data });
  } catch (error: any) {
    logger.error(error, "Error fetching outcome success rate");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

const getBeneficiaryById = async (req: Request, res: Response) => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params; // UUID string

    const result = await pool.query(
      `SELECT * FROM public.get_Personal_beneficiary_by_id($1::uuid)`,
      [id],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Beneficiary not found",
      });
    }

    const beneficiary = result.rows[0] as any;

    if (
      beneficiary &&
      beneficiary.beneficiary_id === undefined &&
      beneficiary.id
    ) {
      const lookup = await pool.query(
        `SELECT public.get_beneficiary_id_by_uuid($1::uuid) AS beneficiary_id`,
        [beneficiary.id],
      );

      if (lookup.rows.length && lookup.rows[0].beneficiary_id) {
        beneficiary.beneficiary_id = Number(lookup.rows[0].beneficiary_id);
      }
    }

    res.status(200).json({
      success: true,
      data: beneficiary,
    });
  } catch (error: any) {
    logger.error("DB Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const addBeneficiary = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const beneficiary: BeneficiaryDetails = req.body;
    const orgId = getActiveOrganizationId(req);

    if (beneficiary.mobile_no && String(beneficiary.mobile_no).trim() !== "") {
      const existingQuery = await connection.query(
        "SELECT * FROM public.check_beneficiary_mobile_exists($1::varchar, NULL, $2::bigint)",
        [String(beneficiary.mobile_no).trim(), orgId],
      );
      if (existingQuery.rows.length > 0) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `A beneficiary with this mobile number already exists (Code: ${existingQuery.rows[0].beneficiary_code}).`,
        });
        return;
      }
    }

    // Ensure beneficiary_code is set; generate on the server if missing or empty
    if (
      beneficiary.beneficiary_code === undefined ||
      beneficiary.beneficiary_code === null ||
      String(beneficiary.beneficiary_code).trim() === ""
    ) {
      beneficiary.beneficiary_code = await generateBeneficiaryCode(connection, orgId);
    }

    const query = `
      SELECT * FROM public.add_beneficiary(
        $1::varchar,$2::text,$3::varchar,$4::varchar,$5::varchar,$6::date,
        $7::bigint,$8::bigint,$9::bigint,$10::text,
        $11::bigint,$12::text,$13::text,$14::text,$15::bigint,
        $16::bigint,$17::text,$18::varchar,$19::varchar,$20::varchar,
        $21::text,$22::text,$23::text,$24::text,$25::bigint,
        $26::bigint,$27::varchar,$28::numeric,$29::numeric,$30::boolean,
        $31::varchar,$32::varchar,$33::varchar,$34::varchar,$35::numeric,
        $36::bigint,$37::bigint,$38::varchar,
        $39::bigint,$40::varchar,$41::date,$42::bigint,
        $43::bigint
      )
    `;

    const result = await connection.query(query, [
      beneficiary.beneficiary_code,
      beneficiary.photo_url,
      beneficiary.first_name,
      beneficiary.middle_name,
      beneficiary.last_name,
      beneficiary.dob,
      beneficiary.gender_id,
      beneficiary.blood_group_id,
      beneficiary.marital_status_id,
      beneficiary.religion,
      beneficiary.caste_category_id,
      beneficiary.mother_tongue,
      beneficiary.languages_known,
      beneficiary.nationality,
      beneficiary.vulnerability_type_id,
      beneficiary.id_type_id,
      beneficiary.id_number,
      beneficiary.mobile_no,
      beneficiary.alternate_mobile,
      beneficiary.email,
      beneficiary.address_line1,
      beneficiary.address_line2,
      beneficiary.village,
      beneficiary.taluka,
      beneficiary.state_id,
      beneficiary.city_id,
      beneficiary.pincode,
      beneficiary.latitude,
      beneficiary.longitude,
      beneficiary.bpl_holder,
      beneficiary.bpl_card_number,
      beneficiary.housing_type,
      beneficiary.water_source,
      beneficiary.toilet_facility,
      beneficiary.monthly_income,
      beneficiary.education_id,
      beneficiary.occupation_id,
      beneficiary.status,
      beneficiary.entity_type ? Number(beneficiary.entity_type) : null,
      beneficiary.registration_no || null,
      beneficiary.registration_date || null,
      beneficiary.organization_type
        ? Number(beneficiary.organization_type)
        : null,
      orgId,
    ]);

    // Try to return created beneficiary identifier or row
    const created =
      result && result.rows && result.rows[0] ? result.rows[0] : null;

    // Set the organization_id on the newly created beneficiary using unique id (UUID) if needed as safety net
    if (orgId !== null && created?.id) {
      await connection.query(
        "SELECT public.fn_assign_organization('beneficiaries', $1::text, $2::bigint, 'id')",
        [created.id, orgId]
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Beneficiary added successfully",
      data: created,
    });
  } catch (error: any) {
    logger.error(error, "Error adding beneficiary");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const updateBeneficiary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let dbClient: PoolClient | undefined;

  try {
    dbClient = await pool.connect();

    const beneficiaryData: BeneficiaryDetails = req.body;
    const orgId = getActiveOrganizationId(req);

    // Resolve numeric beneficiary_id (whether client passed numeric ID or UUID in beneficiary_id or id)
    const rawId = beneficiaryData.beneficiary_id || (beneficiaryData as any).id;
    let numericBeneficiaryId: number | null = null;
    if (rawId) {
      numericBeneficiaryId = await resolveBeneficiaryNumericId(dbClient, rawId);
    }

    if (!numericBeneficiaryId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary identifier for update.",
      });
      return;
    }

    beneficiaryData.beneficiary_id = numericBeneficiaryId;

    if (
      beneficiaryData.mobile_no &&
      String(beneficiaryData.mobile_no).trim() !== ""
    ) {
      const existingQuery = await dbClient.query(
        "SELECT * FROM public.check_beneficiary_mobile_exists($1::varchar, $2::bigint, $3::bigint)",
        [
          String(beneficiaryData.mobile_no).trim(),
          numericBeneficiaryId,
          orgId,
        ],
      );
      if (existingQuery.rows.length > 0) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: `A beneficiary with this mobile number already exists (Code: ${existingQuery.rows[0].beneficiary_code}).`,
        });
        return;
      }
    }

    // Ensure beneficiary_code is present for update.
    // If the caller didn't send a code, try to preserve the existing one; if not found, generate.
    if (
      beneficiaryData.beneficiary_code === undefined ||
      beneficiaryData.beneficiary_code === null ||
      String(beneficiaryData.beneficiary_code).trim() === ""
    ) {
      // attempt to fetch existing code by beneficiary_id if available
      try {
        const existing = await dbClient.query(
          "SELECT public.get_beneficiary_code_by_id($1) AS beneficiary_code",
          [numericBeneficiaryId],
        );

        const existingCode = existing.rows?.[0]?.beneficiary_code;
        if (existingCode) {
          beneficiaryData.beneficiary_code = existingCode;
        } else {
          beneficiaryData.beneficiary_code =
            await generateBeneficiaryCode(dbClient, orgId);
        }
      } catch (e) {
        // fallback to generated code on any error
        beneficiaryData.beneficiary_code =
          await generateBeneficiaryCode(dbClient, orgId);
      }
    }

    const updateBeneficiaryQuery = `
      SELECT public.update_beneficiary(
        $1::bigint,$2::varchar,$3::text,$4::varchar,$5::varchar,$6::varchar,$7::date,
        $8::bigint,$9::bigint,$10::bigint,$11::text,$12::bigint,$13::text,$14::text,$15::text,
        $16::bigint,$17::bigint,$18::text,$19::varchar,$20::varchar,$21::varchar,$22::text,
        $23::text,$24::text,$25::text,$26::bigint,$27::bigint,$28::varchar,$29::numeric,
        $30::numeric,$31::boolean,$32::varchar,$33::varchar,$34::varchar,$35::varchar,$36::numeric,
        $37::bigint,$38::bigint,$39::varchar,
        $40::bigint,$41::varchar,$42::date,$43::bigint
      )
    `;

    const updateBeneficiaryParams = [
      Number(beneficiaryData.beneficiary_id),
      beneficiaryData.beneficiary_code,
      beneficiaryData.photo_url,
      beneficiaryData.first_name,
      beneficiaryData.middle_name,
      beneficiaryData.last_name,
      beneficiaryData.dob,
      beneficiaryData.gender_id,
      beneficiaryData.blood_group_id,
      beneficiaryData.marital_status_id,
      beneficiaryData.religion,
      beneficiaryData.caste_category_id,
      beneficiaryData.mother_tongue,
      beneficiaryData.languages_known,
      beneficiaryData.nationality,
      beneficiaryData.vulnerability_type_id,
      beneficiaryData.id_type_id,
      beneficiaryData.id_number,
      beneficiaryData.mobile_no,
      beneficiaryData.alternate_mobile,
      beneficiaryData.email,
      beneficiaryData.address_line1,
      beneficiaryData.address_line2,
      beneficiaryData.village,
      beneficiaryData.taluka,
      beneficiaryData.state_id,
      beneficiaryData.city_id,
      beneficiaryData.pincode,
      beneficiaryData.latitude,
      beneficiaryData.longitude,
      beneficiaryData.bpl_holder,
      beneficiaryData.bpl_card_number,
      beneficiaryData.housing_type,
      beneficiaryData.water_source,
      beneficiaryData.toilet_facility,
      beneficiaryData.monthly_income,
      beneficiaryData.education_id,
      beneficiaryData.occupation_id,
      beneficiaryData.status,
      beneficiaryData.entity_type ? Number(beneficiaryData.entity_type) : null,
      beneficiaryData.registration_no || null,
      beneficiaryData.registration_date || null,
      beneficiaryData.organization_type
        ? Number(beneficiaryData.organization_type)
        : null,
    ];

    await dbClient.query(updateBeneficiaryQuery, updateBeneficiaryParams);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Beneficiary updated successfully",
    });
  } catch (error: any) {
    logger.error(error, "Error updating beneficiary");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    dbClient?.release();
  }
};

const deleteBeneficiary = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { id } = req.params;

    await connection.query("SELECT public.delete_beneficiary($1::uuid)", [id]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Beneficiary deleted successfully",
    });
  } catch (error: any) {
    logger.error(error, "Error deleting beneficiary");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const createFamilyDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const familyDetails: FamilyDetails = req.body;
    const beneficiaryId = String(familyDetails.beneficiary_id);

    if (!/^[0-9]+$/.test(beneficiaryId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    if (!familyDetails.member_name || !familyDetails.relation) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "member_name and relation are required",
      });
      return;
    }

    if (familyDetails.age !== undefined && familyDetails.age !== null) {
      const parsedAge = Number(familyDetails.age);
      if (isNaN(parsedAge) || parsedAge < 0 || parsedAge > 120) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Age must be between 0 and 120",
        });
        return;
      }
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT * FROM public.insert_beneficiary_family_member(
        $1::bigint,$2::varchar,$3::varchar,$4::integer,$5::varchar,$6::varchar,
        $7::varchar,$8::varchar,$9::varchar,$10::varchar(255),$11::boolean,
        $12::varchar,$13::varchar
      )
    `;

    const values = [
      beneficiaryId,
      familyDetails.member_name,
      familyDetails.relation,
      familyDetails.age ?? null,
      familyDetails.occupation ?? null,
      familyDetails.mobile ?? null,
      familyDetails.gender ?? null,
      familyDetails.income ?? null,
      familyDetails.education ?? null,
      familyDetails.health_condition ?? null,
      familyDetails.is_dependent ?? null,
      familyDetails.dependent_status ?? null,
      familyDetails.status ?? "active",
    ];

    const result = await connection.query(query, values);
    await connection.query("COMMIT");

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Family detail created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error adding family detail");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getFamilyDetailsByBeneficiaryId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const beneficiaryId = req.params.beneficiaryId;

    if (typeof beneficiaryId !== "string" || !/^[0-9]+$/.test(beneficiaryId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiaryId parameter",
      });
      return;
    }

    connection = await pool.connect();

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT *
      FROM public.get_beneficiary_family_members_by_beneficiary_id($1::bigint)
      ORDER BY member_name
    `;

    const result = await connection.query(query, [beneficiaryId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(error, "Error fetching family details by beneficiary id");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getFamilyDetailById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || !isUuid(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid family detail id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `
      SELECT *
      FROM public.get_beneficiary_family_member_by_id($1::uuid)
    `;

    const result = await connection.query(query, [id]);

    if (!result.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Family detail not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error fetching family detail by id");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const updateFamilyDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;
    const familyDetails: FamilyDetails = req.body;

    if (typeof id !== "string" || !isUuid(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid family detail id",
      });
      return;
    }

    if (
      familyDetails.beneficiary_id !== undefined &&
      !/^[0-9]+$/.test(String(familyDetails.beneficiary_id))
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    if (familyDetails.age !== undefined && familyDetails.age !== null) {
      const parsedAge = Number(familyDetails.age);
      if (isNaN(parsedAge) || parsedAge < 0 || parsedAge > 120) {
        res.status(HttpStatusCodes.BAD_REQUEST).json({
          success: false,
          message: "Age must be between 0 and 120",
        });
        return;
      }
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const existing = await connection.query(
      "SELECT 1 FROM public.beneficiary_family_members WHERE id = $1::uuid",
      [id],
    );

    if (!existing.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Family detail not found",
      });
      return;
    }

    if (familyDetails.beneficiary_id !== undefined) {
      const beneficiaryExists = await validateBeneficiaryExists(
        connection,
        familyDetails.beneficiary_id,
      );

      if (!beneficiaryExists) {
        await connection.query("ROLLBACK");
        res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Beneficiary not found",
        });
        return;
      }
    }

    const query = `
      SELECT * FROM public.update_beneficiary_family_member(
        $1::uuid,$2::bigint,$3::varchar,$4::varchar,$5::integer,$6::varchar,
        $7::varchar,$8::varchar,$9::varchar,$10::varchar,$11::varchar,
        $12::boolean,$13::varchar,$14::varchar
      )
    `;

    const values = [
      id,
      familyDetails.beneficiary_id ?? null,
      familyDetails.member_name ?? null,
      familyDetails.relation ?? null,
      familyDetails.age ?? null,
      familyDetails.occupation ?? null,
      familyDetails.mobile ?? null,
      familyDetails.gender ?? null,
      familyDetails.income ?? null,
      familyDetails.education ?? null,
      familyDetails.health_condition ?? null,
      familyDetails.is_dependent ?? null,
      familyDetails.dependent_status ?? null,
      familyDetails.status ?? null,
    ];

    const result = await connection.query(query, values);

    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Family detail not found",
      });
      return;
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Family detail updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(error, "Error updating family details");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const deleteFamilyDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || !isUuid(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid family detail id",
      });
      return;
    }

    connection = await pool.connect();

    const result = await connection.query(
      "SELECT public.delete_beneficiary_family_member($1::uuid) AS deleted_count",
      [id],
    );

    const deletedCount = result.rows[0]?.deleted_count ?? 0;

    if (deletedCount === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Family detail not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Family detail deleted successfully",
    });
  } catch (error: any) {
    logger.error(error, "Error deleting family details");

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getDropdownValues = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    connection = await pool.connect();

    const { parentId } = req.params;

    if (typeof parentId !== "string" || !/^[0-9]+$/.test(parentId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid parentId parameter",
      });
      return;
    }

    const query = "SELECT * FROM public.get_beneficiary_values($1::bigint)";

    const result = await connection.query(query, [parentId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error fetching dropdown values",
    );

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const createEducationDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const educationDetails: EducationDetails = req.body;
    const beneficiaryId = educationDetails.beneficiary_id;
    const beneficiaryIdStr = String(beneficiaryId);

    if (!/^[0-9]+$/.test(beneficiaryIdStr)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT * FROM public.insert_beneficiary_education(
        $1::bigint,$2::varchar,$3::varchar,$4::varchar,$5::varchar,$6::numeric,
        $7::varchar(255),$8::boolean,$9::numeric,$10::varchar(255),$11::varchar,$12::varchar,
        $13::numeric,$14::varchar,$15::varchar,$16::numeric,$17::varchar(255),$18::boolean,
        $19::varchar,$20::varchar,$21::varchar
      )
    `;

    const values = [
      beneficiaryId,
      educationDetails.education_status ?? null,
      educationDetails.current_class_grade ?? null,
      educationDetails.school_institution_name ?? null,
      educationDetails.school_type ?? null,
      educationDetails.distance_from_home_km ?? null,
      educationDetails.dropout_reason ?? null,
      educationDetails.scholarship_received ?? null,
      educationDetails.scholarship_amount ?? null,
      educationDetails.education_notes ?? null,
      educationDetails.occupation_status ?? null,
      educationDetails.occupation_work_type ?? null,
      educationDetails.monthly_income ?? null,
      educationDetails.skill_training_received ?? null,
      educationDetails.skill_type ?? null,
      educationDetails.land_owned_acres ?? null,
      educationDetails.schemes_availing ?? null,
      educationDetails.bank_account_linked ?? null,
      educationDetails.bank_name ?? null,
      educationDetails.account_number_masked ?? null,
      educationDetails.status ?? null,
    ];

    const result = await connection.query(query, values);
    await connection.query("COMMIT");

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Education detail created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error creating education details",
    );
    if (connection) {
      await connection.query("ROLLBACK");
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const getEducationDetailsByBeneficiaryId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const beneficiaryId = req.params.beneficiaryId;

    if (typeof beneficiaryId !== "string" || !/^[0-9]+$/.test(beneficiaryId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiaryId parameter",
      });
      return;
    }

    connection = await pool.connect();

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT *
      FROM public.get_beneficiary_education_by_beneficiary_id($1::bigint)
      ORDER BY created_at DESC
    `;

    const result = await connection.query(query, [beneficiaryId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error fetching education details by beneficiary id",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const getEducationDetailById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid education detail id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `
      SELECT *
      FROM public.get_beneficiary_education_by_id($1::bigint)
    `;

    const result = await connection.query(query, [id]);

    if (!result.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Education detail not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error fetching education detail by id",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const updateEducationDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;
    const educationDetails: EducationDetails = req.body;

    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid education detail id",
      });
      return;
    }

    if (
      educationDetails.beneficiary_id !== undefined &&
      !/^[0-9]+$/.test(String(educationDetails.beneficiary_id))
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const existing = await connection.query(
      "SELECT 1 FROM public.beneficiary_education WHERE id = $1",
      [id],
    );

    if (!existing.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Education detail not found",
      });
      return;
    }

    if (educationDetails.beneficiary_id !== undefined) {
      const beneficiaryExists = await validateBeneficiaryExists(
        connection,
        educationDetails.beneficiary_id,
      );

      if (!beneficiaryExists) {
        await connection.query("ROLLBACK");
        res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Beneficiary not found",
        });
        return;
      }
    }

    const query = `
      SELECT * FROM public.update_beneficiary_education(
        $1::bigint,$2::bigint,$3::varchar,$4::varchar,$5::varchar,$6::varchar,
        $7::numeric,$8::varchar(255),$9::boolean,$10::numeric,$11::varchar(255),$12::varchar,
        $13::varchar,$14::numeric,$15::varchar,$16::varchar,$17::numeric,$18::varchar(255),
        $19::boolean,$20::varchar,$21::varchar,$22::varchar
      )
    `;

    const values = [
      id,
      educationDetails.beneficiary_id ?? null,
      educationDetails.education_status ?? null,
      educationDetails.current_class_grade ?? null,
      educationDetails.school_institution_name ?? null,
      educationDetails.school_type ?? null,
      educationDetails.distance_from_home_km ?? null,
      educationDetails.dropout_reason ?? null,
      educationDetails.scholarship_received ?? null,
      educationDetails.scholarship_amount ?? null,
      educationDetails.education_notes ?? null,
      educationDetails.occupation_status ?? null,
      educationDetails.occupation_work_type ?? null,
      educationDetails.monthly_income ?? null,
      educationDetails.skill_training_received ?? null,
      educationDetails.skill_type ?? null,
      educationDetails.land_owned_acres ?? null,
      educationDetails.schemes_availing ?? null,
      educationDetails.bank_account_linked ?? null,
      educationDetails.bank_name ?? null,
      educationDetails.account_number_masked ?? null,
      educationDetails.status ?? null,
    ];

    const result = await connection.query(query, values);

    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Education detail not found",
      });
      return;
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Education detail updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error updating education details",
    );
    if (connection) {
      await connection.query("ROLLBACK");
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const deleteEducationDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid education detail id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `SELECT * FROM public.delete_beneficiary_education($1::bigint)`;
    const result = await connection.query(query, [id]);

    if (result.rows[0]?.delete_beneficiary_education === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Education detail not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Education detail deleted successfully",
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error deleting education detail",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const createDocumentDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const documentDetails: DocumentDetails = req.body;
    const beneficiaryId = documentDetails.beneficiary_id;
    const beneficiaryIdStr = String(beneficiaryId);

    if (!/^[0-9]+$/.test(beneficiaryIdStr)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT * FROM public.insert_beneficiary_document(
        $1::bigint,$2::text,$3::text,$4::text,$5::text,$6::integer,
        $7::text,$8::text,$9::text,$10::text,$11::integer,$12::text
      )
    `;

    const values = [
      beneficiaryId,
      documentDetails.document_type ?? null,
      documentDetails.file_name ?? null,
      documentDetails.file_url ?? null,
      documentDetails.file_type ?? null,
      documentDetails.file_size ?? null,
      documentDetails.file_path ?? null,
      documentDetails.thumbnail_url ?? null,
      documentDetails.pf ?? null,
      documentDetails.status ?? null,
      documentDetails.created_by ?? null,
      documentDetails.document_number ?? null,
    ];

    const result = await connection.query(query, values);
    await connection.query("COMMIT");

    res.status(HttpStatusCodes.CREATED).json({
      success: true,
      message: "Document created successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error creating document details",
    );
    if (connection) {
      await connection.query("ROLLBACK");
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
      detail: error.detail,
      code: error.code,
    });
  } finally {
    connection?.release();
  }
};

const getDocumentDetailsByBeneficiaryId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const beneficiaryId = req.params.beneficiaryId;

    if (typeof beneficiaryId !== "string" || !/^[0-9]+$/.test(beneficiaryId)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiaryId parameter",
      });
      return;
    }

    connection = await pool.connect();

    const beneficiaryExists = await validateBeneficiaryExists(
      connection,
      beneficiaryId,
    );

    if (!beneficiaryExists) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Beneficiary not found",
      });
      return;
    }

    const query = `
      SELECT *
      FROM public.get_beneficiary_documents_by_beneficiary_id($1::bigint)
      ORDER BY created_at DESC
    `;

    const result = await connection.query(query, [beneficiaryId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows,
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error fetching document details by beneficiary id",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const getDocumentDetailById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid document id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `
      SELECT *
      FROM public.get_beneficiary_document_by_id($1::bigint)
    `;

    const result = await connection.query(query, [id]);

    if (!result.rows.length) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error fetching document by id",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const updateDocumentDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;
    const documentDetails: DocumentDetails = req.body;

    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid document id",
      });
      return;
    }

    if (
      documentDetails.beneficiary_id !== undefined &&
      !/^[0-9]+$/.test(String(documentDetails.beneficiary_id))
    ) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid beneficiary_id provided",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const existing = await connection.query(
      "SELECT 1 FROM public.beneficiary_documents WHERE id = $1",
      [id],
    );

    if (!existing.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    if (documentDetails.beneficiary_id !== undefined) {
      const beneficiaryExists = await validateBeneficiaryExists(
        connection,
        documentDetails.beneficiary_id,
      );

      if (!beneficiaryExists) {
        await connection.query("ROLLBACK");
        res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Beneficiary not found",
        });
        return;
      }
    }

    const query = `
      SELECT * FROM public.update_beneficiary_document(
        $1::bigint,$2::bigint,$3::text,$4::text,$5::text,$6::text,
        $7::integer,$8::text,$9::text,$10::text,$11::text,$12::integer,$13::text
      )
    `;

    const values = [
      id,
      documentDetails.beneficiary_id ?? null,
      documentDetails.document_type ?? null,
      documentDetails.file_name ?? null,
      documentDetails.file_url ?? null,
      documentDetails.file_type ?? null,
      documentDetails.file_size ?? null,
      documentDetails.file_path ?? null,
      documentDetails.thumbnail_url ?? null,
      documentDetails.pf ?? null,
      documentDetails.status ?? null,
      documentDetails.updated_by ?? null,
      documentDetails.document_number ?? null,
    ];

    const result = await connection.query(query, values);

    if (!result.rows.length) {
      await connection.query("ROLLBACK");
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Document updated successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error updating document details",
    );
    if (connection) {
      await connection.query("ROLLBACK");
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const deleteDocumentDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const id = req.params.id;

    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid document id",
      });
      return;
    }

    connection = await pool.connect();

    const query = `SELECT * FROM public.delete_beneficiary_document($1::bigint)`;
    const result = await connection.query(query, [id]);

    if (result.rows[0]?.delete_beneficiary_document === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Document not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: "Document deleted successfully",
    });
  } catch (error: any) {
    logger.error(
      {
        error: error.message,
        stack: error.stack,
      },
      "Error deleting document detail",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection?.release();
  }
};

const getTotalProgramEnrollments = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    
    // Get total count of all enrollments
    const result = await connection.query(
      `SELECT COUNT(*) 
       FROM public.project_beneficiaries pb 
       LEFT JOIN public.projects p ON pb.project_id = p.project_id
       WHERE ($1::bigint IS NULL OR p.organization_id = $1::bigint OR pb.organization_id = $1::bigint)`,
      [orgId]
    );
    
    // Get all records for trend/dashboard use
    const allRecordsResult = await connection.query(
      `SELECT * FROM public.fn_get_all_program_enrollments($1::bigint)`,
      [orgId]
    );

    res.status(HttpStatusCodes.OK).json({ 
      success: true, 
      count: parseInt(result.rows[0].count, 10),
      data: allRecordsResult.rows
    });
  } catch (error: any) {
    logger.error(error, "Error fetching total program enrollments");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

const getProgramEnrollmentsByBeneficiaryId = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const beneficiaryId = req.params.beneficiaryId;
    if (typeof beneficiaryId !== "string" || beneficiaryId.trim() === "") {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid beneficiaryId" });
      return;
    }

    connection = await pool.connect();
    const beneficiaryUuid = await resolveBeneficiaryUuid(
      connection,
      beneficiaryId,
    );
    if (!beneficiaryUuid) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Beneficiary not found" });
      return;
    }

    const result = await connection.query(
      "SELECT * FROM public.fn_get_program_enrollments_by_beneficiary($1::uuid)",
      [beneficiaryUuid],
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: any) {
    logger.error(error, "Error fetching program enrollments");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

const createProgramEnrollment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const p = req.body as any;
    if (!p || !p.beneficiary_id) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "beneficiary_id is required" });
      return;
    }
    const projectId = normalizeOptionalString(p.project_id);
    if (!projectId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Please select a Project",
        errors: { project_id: ["Please select a Project"] },
      });
      return;
    }
    if (!p.status || typeof p.status !== "string") {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Please select an enrollment status",
        errors: { status: ["Please select an enrollment status"] },
      });
      return;
    }

    connection = await pool.connect();

    const beneficiaryUuid = await resolveBeneficiaryUuid(
      connection,
      p.beneficiary_id,
    );
    if (!beneficiaryUuid) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Beneficiary not found" });
      return;
    }

    const query = `INSERT INTO public.project_beneficiaries(project_id, beneficiary_id, beneficiary_name, program_id, program_activity, enrollment_date, assigned_worker, village_group, batch_cohort, status, created_at, updated_at)
      VALUES($1::uuid,$2::uuid,$3::varchar,NULLIF($4,'')::uuid,$5::varchar,$6::date,$7::varchar,$8::varchar,$9::varchar,$10::varchar,NOW(),NOW()) RETURNING *`;
    const values = [
      projectId,
      beneficiaryUuid,
      normalizeOptionalString(p.beneficiary_name),
      normalizeOptionalString(p.program_id),
      normalizeOptionalString(p.program_activity),
      normalizeOptionalString(p.enrollment_date),
      normalizeOptionalString(p.assigned_worker),
      normalizeOptionalString(p.village_group),
      normalizeOptionalString(p.batch_cohort),
      p.status,
    ];
    const result = await connection.query(query, values);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    logger.error(error, "Error creating program enrollment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

const updateProgramEnrollment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const id = req.params.id;
    const p = req.body as any;
    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid id" });
      return;
    }
    connection = await pool.connect();

    let beneficiaryUuid: string | null = null;
    if (p.beneficiary_id) {
      beneficiaryUuid = await resolveBeneficiaryUuid(
        connection,
        p.beneficiary_id,
      );
      if (!beneficiaryUuid) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Beneficiary not found" });
        return;
      }
    }

    const projectIdUpd = normalizeOptionalString(p.project_id);
    if (!projectIdUpd) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Please select a Project",
        errors: { project_id: ["Please select a Project"] },
      });
      return;
    }
    if (!p.status || typeof p.status !== "string") {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Please select an enrollment status",
        errors: { status: ["Please select an enrollment status"] },
      });
      return;
    }

    const query = `UPDATE public.project_beneficiaries SET project_id=$1::uuid, beneficiary_id=$2::uuid, beneficiary_name=$3::varchar, program_id=NULLIF($4,'')::uuid, program_activity=$5::varchar, enrollment_date=$6::date, assigned_worker=$7::varchar, village_group=$8::varchar, batch_cohort=$9::varchar, status=$10::varchar, updated_at=NOW() WHERE id=$11 RETURNING *`;
    const values = [
      projectIdUpd,
      beneficiaryUuid ?? null,
      normalizeOptionalString(p.beneficiary_name),
      normalizeOptionalString(p.program_id),
      normalizeOptionalString(p.program_activity),
      normalizeOptionalString(p.enrollment_date),
      normalizeOptionalString(p.assigned_worker),
      normalizeOptionalString(p.village_group),
      normalizeOptionalString(p.batch_cohort),
      p.status,
      id,
    ];
    const result = await connection.query(query, values);
    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Enrollment not found" });
      return;
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0] });
  } catch (error: any) {
    logger.error(error, "Error updating program enrollment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

const deleteProgramEnrollment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const id = req.params.id;
    if (typeof id !== "string" || !/^[0-9]+$/.test(id)) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Invalid id" });
      return;
    }
    connection = await pool.connect();
    const result = await connection.query(
      `DELETE FROM public.project_beneficiaries WHERE id = $1 RETURNING 1 AS deleted_count`,
      [id],
    );
    if (!result.rows.length) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Enrollment not found" });
      return;
    }
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Enrollment deleted" });
  } catch (error: any) {
    logger.error(error, "Error deleting program enrollment");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

const getBeneficiariesPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = Number(req.query.limit) || 20;
    const offset = Number(req.query.offset) || 0;
    const search = req.query.search || null;
    const status = req.query.status || "All";

    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const result = await connection.query(
      `SELECT * FROM public.get_beneficiaries_list_paginated($1, $2, $3, $4, $5)`,
      [limit, offset, search, status, orgId],
    );
    const countQuery = `SELECT * FROM public.fn_get_beneficiaries_status_count($1::text, $2::bigint)`;
    const countResult = await connection.query(countQuery, [search, orgId]);
    
    let active_count = 0;
    let inactive_count = 0;
    let under_review_count = 0;

    countResult.rows.forEach(r => {
      const s = String(r.status || "").trim().toLowerCase();
      const count = Number(r.count);
      if (['active', 'a', '1'].includes(s)) active_count += count;
      else if (['inactive', 'i', '0'].includes(s)) inactive_count += count;
      else if (['pending', 'under review', 'under_review', 'underview', 'review'].includes(s)) under_review_count += count;
    });

    const totalCount = result.rows.length > 0 ? Number(result.rows[0].total_count) : 0;
    res
      .status(HttpStatusCodes.OK)
      .json({ 
        success: true, 
        data: result.rows, 
        total: totalCount,
        active_count,
        inactive_count,
        under_review_count 
      });
  } catch (error: any) {
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

// GET /beneficiary/age-band-stats
// Returns count of beneficiaries in each age group via procedural DB function.
const getAgeBandStats = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    // Call the procedural function — returns rows of (band_label, band_count)
    const result = await connection.query(
      `SELECT * FROM public.fn_get_beneficiary_age_band_stats($1::bigint)`,
      [orgId],
    );

    // The function returns one row per age band, ordered 0-10 → 51+
    // Build a label→count map then emit in fixed order
    const LABELS = ["0-10", "11-20", "21-30", "31-40", "41-50", "51+"];
    const countMap: Record<string, number> = {};
    let totalWithDob = 0;

    result.rows.forEach((row: any) => {
      const count = Number(row.band_count) || 0;
      countMap[row.band_label] = count;
      totalWithDob += count;
    });

    const bands = LABELS.map((label) => countMap[label] || 0);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        bands,
        labels: LABELS,
        total_with_dob: totalWithDob,
      },
    });
  } catch (error: any) {
    logger.error({ error }, "Error fetching age band stats");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: error.message });
  } finally {
    connection?.release();
  }
};

export default {
  getBeneficiaries,
  getBeneficiariesPaginated,
  getBeneficiaryById,
  addBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
  createFamilyDetails,
  getFamilyDetailsByBeneficiaryId,
  getFamilyDetailById,
  updateFamilyDetails,
  deleteFamilyDetails,
  createEducationDetails,
  getEducationDetailsByBeneficiaryId,
  getEducationDetailById,
  updateEducationDetails,
  deleteEducationDetails,
  getDropdownValues,
  createDocumentDetails,
  getDocumentDetailsByBeneficiaryId,
  getDocumentDetailById,
  updateDocumentDetails,
  deleteDocumentDetails,
  createBankDetails,
  getBankDetailsByBeneficiaryId,
  getBankDetailById,
  updateBankDetails,
  deleteBankDetails,
  getTotalProgramEnrollments,
  getProgramEnrollmentsByBeneficiaryId,
  createProgramEnrollment,
  updateProgramEnrollment,
  deleteProgramEnrollment,
  getOutcomeSuccessRate,
  getAgeBandStats,
};
