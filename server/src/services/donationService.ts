import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import { getActiveOrganizationId } from "../common/util/tenantHelper";
import type { DonationPayload } from "@src/interfaces/donationInterface";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getPaginationOffset, LIST_PAGE_SIZE } from "@src/common/pagination";
import {
  donationIdParamSchema,
  donorIdParamSchema,
  saveTabSchema,
} from "@src/schemas/donationSchema";
import {
  sendDonorWelcomeEmail,
  sendDonationThankYouEmail,
} from "./emailService";

const logger = pino();

const mapRow = (row: any) => row;

const tableExists = async (
  connection: PoolClient,
  tableName: string,
): Promise<boolean> => {
  try {
    const result = await connection.query(
      "SELECT table_exists('public', $1) AS exists",
      [tableName],
    );

    return result.rows[0]?.exists ?? false;
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
          tableName,
        },
        "Error checking if table exists",
      );
    } else {
      logger.error(
        { error, tableName },
        "Unknown error checking if table exists",
      );
    }

    throw error;
  }
};

const getTableColumns = async (
  connection: PoolClient,
  tableName: string,
): Promise<Set<string>> => {
  try {
    const result = await connection.query(
      "SELECT get_table_columns('public', $1) AS columns",
      [tableName],
    );

    return new Set(result.rows[0]?.columns ?? []);
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
          tableName,
        },
        "Error fetching table columns",
      );
    } else {
      logger.error(
        { error, tableName },
        "Unknown error fetching table columns",
      );
    }

    throw error;
  }
};

const syncDonationItemsToInventory = async (
  connection: PoolClient,
  donationId: number,
  items: any[],
): Promise<void> => {
  try {
    await connection.query(
      "SELECT public.sync_donation_items_to_inventory($1, $2)",
      [donationId, JSON.stringify(items || [])],
    );
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
          donationId,
        },
        "Error syncing donation items to inventory",
      );
    } else {
      logger.error(
        { error, donationId },
        "Unknown error syncing donation items to inventory",
      );
    }

    throw error;
  }
};

const syncPaymentDetails = async (
  connection: PoolClient,
  donationId: number,
  payments: any[],
): Promise<void> => {
  try {
    await connection.query("SELECT public.sync_payment_details($1, $2)", [
      donationId,
      JSON.stringify(payments || []),
    ]);
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        {
          error: error.message,
          stack: error.stack,
          donationId,
        },
        "Error syncing payment details",
      );
    } else {
      logger.error(
        { error, donationId },
        "Unknown error syncing payment details",
      );
    }

    throw error;
  }
};

/* ─────────────────────────────────────────────────────────
   GET ALL DONATIONS
   Returns all donations with mapped lookup values.
───────────────────────────────────────────────────────── */
const getDonations = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const query = "SELECT * FROM public.get_all_donations()";
    const result = await connection.query(query);

    let rows = result.rows || [];
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter((r: any) => Number(r.organization_id) === orgId);
    }

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows.map(mapRow) });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error fetching donations",
      );
    } else {
      logger.error({ error }, "Unknown error fetching donations");
    }
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donations" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET DONATION BY ID (Actually maps complete donor data)
───────────────────────────────────────────────────────── */
const getDonationById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;

  try {
    const parsed = donationIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid donation ID",
      });
      return;
    }
    const id = parsed.data.id;

    connection = await pool.connect();

    // Step 1: Get donor_id via FUNCTION
    const donorQuery = "SELECT * FROM public.get_donor_id_by_donation($1::bigint)";
    const donorResult = await connection.query(donorQuery, [id]);

    if (donorResult.rows.length === 0) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Donation not found",
      });
      return;
    }

    const donorId = donorResult.rows[0].donor_id;

    // Step 2: Get full donor data via FUNCTION
    const query = "SELECT public.get_donor_complete_by_id($1::bigint) AS data";
    const result = await connection.query(query, [donorId]);

    if (!result.rows.length || !result.rows[0].data) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Donor data not found",
      });
      return;
    }

    const donorData = result.rows[0].data;

    // Use procedural function to fetch complete donation payload (donation, items, payments, receipts)
    const donationDataQuery =
      "SELECT public.get_donation_complete_by_id($1::bigint) AS data";
    const donationDataResult = await connection.query(donationDataQuery, [id]);
    const donationData = donationDataResult.rows[0]?.data ?? null;
    const selectedDonation = donationData?.donation ?? null;
    const restrictionResult = await connection.query(
      `SELECT public.get_donation_restriction_details($1::bigint) AS data`,
      [id],
    );
    const restrictionData = restrictionResult.rows[0]?.data || {};
    const isDonationProj = Boolean(
      restrictionData.is_project_specific ||
      restrictionData.restricted_project_id ||
      selectedDonation?.is_project_specific
    );
    const donationProjId = restrictionData.restricted_project_id || selectedDonation?.restricted_project_id || "";
    const donationProjName =
      restrictionData.restricted_project_name ||
      restrictionData.project_linked ||
      selectedDonation?.restricted_project_name ||
      selectedDonation?.project_linked ||
      "";
    const projectDetails = isDonationProj ? {
      project_id: donationProjId,
      project_name: donationProjName,
      project_code: restrictionData.project_code || "",
      project_status: restrictionData.project_status || "",
      budget: restrictionData.project_budget || 0,
      location: restrictionData.project_location || "",
      district: restrictionData.project_district || "",
      state: restrictionData.project_state || "",
      project_numeric_id: restrictionData.project_numeric_id || null,
    } : null;

    if (selectedDonation) {
      selectedDonation.is_project_specific = isDonationProj;
      selectedDonation.restricted_project_id = donationProjId;
      selectedDonation.restricted_project_name = donationProjName;
      selectedDonation.project_linked = donationProjName;
      selectedDonation.project_details = projectDetails;
    }
    const itemsResult = { rows: donationData?.items ?? [] };
    const paymentsResult = { rows: donationData?.payments ?? [] };
    const receiptsResult = { rows: donationData?.receipts ?? [] };

    // Parse payment method from remarks for each payment row
    const mappedPayments = paymentsResult.rows.map((row: any) => {
      const remarksStr = String(row.remarks || "");
      const pmMatch = remarksStr.match(/Payment Method:\s*([^|]+)/);
      const parsedPaymentMethod = pmMatch?.[1]?.trim() ?? "";
      return {
        ...row,
        payment_method: row.payment_method || row.payment_mode || parsedPaymentMethod,
      };
    });

    // Reconstruct donations array. The payload saves a `donations[]` JSON array
    // on the donation record — use it if available (covers both monetary and in-kind rows).
    // Fall back to rebuilding monetary rows from payment_transactions.
    let donationsArray: any[];
    const savedDonations: any[] = selectedDonation?.donations || [];

    if (savedDonations.length > 0) {
      // Merge saved donation rows with live payment data (status, amount, method)
      donationsArray = savedDonations.map((don: any) => {
        const payment = mappedPayments.find(
          (p: any) => p.donation_no === don.donation_number
        );
        const rowIsProj =
          don.is_project_specific !== undefined
            ? Boolean(don.is_project_specific)
            : isDonationProj;
        return {
          ...don,
          status: payment?.payment_status || don.status || "",
          amount: payment?.amount ?? don.amount ?? "",
          payment_method: payment?.payment_method || don.payment_method || "",
          is_project_specific: rowIsProj,
          restricted_project_id: rowIsProj
            ? don.restricted_project_id || donationProjId
            : "",
          restricted_project_name: rowIsProj
            ? don.restricted_project_name || don.project_linked || donationProjName
            : "",
          project_linked: rowIsProj
            ? don.project_linked || don.restricted_project_name || donationProjName
            : "",
        };
      });
    } else if (mappedPayments.length > 0 || itemsResult.rows.length > 0) {
      // Legacy fallback: rebuild from payment rows + in-kind items
      donationsArray = mappedPayments.map((payment: any) => ({
        donation_number: payment.donation_no || selectedDonation?.receipt_no || "",
        donation_date: payment.transaction_date || payment.payment_date || selectedDonation?.donation_date || "",
        donation_type: selectedDonation?.donation_type || "",
        donation_category: selectedDonation?.donation_category || "",
        payment_method: payment.payment_method || "",
        amount: payment.amount || "",
        status: payment.payment_status || selectedDonation?.payment_status || "",
        purpose: selectedDonation?.purpose || "",
        financial_year: selectedDonation?.financial_year || "",
        is_80g_applicable: selectedDonation?.is_80g_applicable || "No",
        is_fcra_donation: selectedDonation?.is_fcra_donation || "No",
        notes: payment.remarks || selectedDonation?.notes || "",
        is_project_specific: isDonationProj,
        restricted_project_id: isDonationProj ? donationProjId : "",
        restricted_project_name: isDonationProj ? donationProjName : "",
        project_linked: isDonationProj ? donationProjName : "",
      }));
      // If there are in-kind items but no matching payment row, add an in-kind row
      if (itemsResult.rows.length > 0 && selectedDonation) {
        const category = String(selectedDonation.donation_category || "");
        const alreadyHasInKind = donationsArray.some((d: any) =>
          String(d.donation_category || "").toLowerCase().includes("kind")
        );
        if (!alreadyHasInKind && category.toLowerCase().includes("kind")) {
          donationsArray.push({
            donation_number: selectedDonation.receipt_no || "",
            donation_date: selectedDonation.donation_date || "",
            donation_type: selectedDonation.donation_type || "",
            donation_category: selectedDonation.donation_category || "",
            payment_method: "",
            amount: "",
            status: selectedDonation.payment_status || "",
            purpose: selectedDonation.purpose || "",
            financial_year: selectedDonation.financial_year || "",
            is_80g_applicable: selectedDonation.is_80g_applicable || "No",
            is_fcra_donation: selectedDonation.is_fcra_donation || "No",
            notes: selectedDonation.notes || "",
            is_project_specific: isDonationProj,
            restricted_project_id: isDonationProj ? donationProjId : "",
            restricted_project_name: isDonationProj ? donationProjName : "",
            project_linked: isDonationProj ? donationProjName : "",
          });
        }
      }
    } else if (selectedDonation) {
      donationsArray = [
        {
          donation_number: selectedDonation.receipt_no,
          donation_date: selectedDonation.donation_date,
          donation_type: selectedDonation.donation_type,
          donation_category: selectedDonation.donation_category,
          payment_method: selectedDonation.payment_mode,
          amount: selectedDonation.amount,
          status: selectedDonation.payment_status,
          purpose: selectedDonation.purpose,
          financial_year: selectedDonation.financial_year,
          is_80g_applicable: selectedDonation.is_80g_applicable,
          is_fcra_donation: selectedDonation.is_fcra_donation,
          notes: selectedDonation.notes,
          is_project_specific: isDonationProj,
          restricted_project_id: isDonationProj ? donationProjId : "",
          restricted_project_name: isDonationProj ? donationProjName : "",
          project_linked: isDonationProj ? donationProjName : "",
        },
      ];
    } else {
      donationsArray = donorData.donations || [];
    }

    const data = {
      ...donorData,
      ...(selectedDonation || {}),
      donation_id: id,
      is_project_specific: isDonationProj,
      restricted_project_id: donationProjId,
      restricted_project_name: donationProjName,
      project_linked: donationProjName,
      project_details: projectDetails,
      donations: donationsArray.map((donation: any) => {
        const rowIsProj =
          donation.is_project_specific !== undefined
            ? Boolean(donation.is_project_specific)
            : isDonationProj;
        return {
          ...donation,
          is_project_specific: rowIsProj,
          restricted_project_id: rowIsProj
            ? donation.restricted_project_id || donationProjId
            : "",
          restricted_project_name: rowIsProj
            ? donation.restricted_project_name || donation.project_linked || donationProjName
            : "",
          project_linked: rowIsProj
            ? donation.project_linked || donation.restricted_project_name || donationProjName
            : "",
        };
      }),
      donation_items: itemsResult.rows,
      payment_transactions: mappedPayments,
      receipts: receiptsResult.rows,
    };

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error fetching donation by id",
      );
    } else {
      logger.error({ error }, "Unknown error fetching donation by id");
    }

    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch donation",
    });
  } finally {
    if (connection) connection.release();
  }
};
/* ─────────────────────────────────────────────────────────
   ADD DONATION (Completes full save of all tabs)
───────────────────────────────────────────────────────── */
const addDonation = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const payload = req.body as DonationPayload;
    const orgId = getActiveOrganizationId(req);

    const query = "SELECT public.save_donor_complete($1::jsonb, $2::bigint) AS id";
    const result = await connection.query(query, [JSON.stringify(payload), orgId]);
    const returnedDonorId = result.rows[0]?.id;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: returnedDonorId },
      message: "Donation/Donor created successfully",
    });

    // Email sending is now handled in saveTab (Tab 11) for full donation flow
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error creating donation",
      );
    } else {
      logger.error({ error }, "Unknown error creating donation");
    }
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to create donation" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   UPDATE DONATION (Completes full update of all tabs)
───────────────────────────────────────────────────────── */
const updateDonation = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const payload = req.body as DonationPayload;
    const orgId = getActiveOrganizationId(req);

    const query = "SELECT public.save_donor_complete($1::jsonb, $2::bigint) AS id";
    const result = await connection.query(query, [JSON.stringify(payload), orgId]);

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: result.rows[0]?.id },
      message: "Donation/Donor updated successfully",
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error updating donation",
      );
    } else {
      logger.error({ error }, "Unknown error updating donation");
    }
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to update donation" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE DONATION
───────────────────────────────────────────────────────── */
const deleteDonation = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const parsed = donationIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid donation ID",
      });
      return;
    }
    const id = parsed.data.id;
    connection = await pool.connect();
    const query = "SELECT public.delete_donation($1::bigint) AS id";
    await connection.query(query, [id]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Donation deleted successfully" });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error deleting donation",
      );
    } else {
      logger.error({ error }, "Unknown error deleting donation");
    }
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete donation" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   SAVE TAB DATA (Tab-by-tab save functionality)
───────────────────────────────────────────────────────── */
const saveTab = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const parsed = saveTabSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid request body",
      });
      return;
    }
    const { tabIndex, donorId, donationId, data } = parsed.data;
    const orgId = getActiveOrganizationId(req);

    connection = await pool.connect();

    let query = "";
    let parentId: number | null = null;
    let queryParams: any[] = [];

    switch (Number(tabIndex)) {
      case 0: {
        query = "SELECT public.save_donor_profile($1::bigint, $2::jsonb, $3::bigint) AS id";
        parentId = donorId ? Number(donorId) : null;
        queryParams = [parentId, JSON.stringify(data), orgId];
        
        const donorData = data as any;
        if (donorData?.donor_name?.trim().toLowerCase() === "anonymous donor") {
          res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: "Cannot manually create or update a donor with the name 'Anonymous Donor'",
          });
          return;
        }
        break;
      }
      case 1: {
        query = "SELECT public.save_donor_contact($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        const contactData = data as any;
        const dupCheckResult = await connection.query(
          "SELECT public.check_donor_contact_duplicate($1::bigint, $2::text, $3::text, $4::bigint) AS result",
          [
            parentId ?? 0,
            contactData?.mobile ?? null,
            contactData?.email ?? null,
            orgId,
          ],
        );
        const dupCheck = dupCheckResult.rows[0]?.result;
        if (dupCheck?.mobile_exists) {
          res.status(HttpStatusCodes.CONFLICT).json({
            success: false,
            message: "A donor with this mobile number already exists",
          });
          return;
        }
        if (dupCheck?.email_exists) {
          res.status(HttpStatusCodes.CONFLICT).json({
            success: false,
            message: "A donor with this email address already exists",
          });
          return;
        }
        break;
      }
      case 2:
        query = "SELECT public.save_donor_bank_details($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 3:
        query = "SELECT public.save_donor_documents($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 4:
        query = "SELECT public.save_donor_csr($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 5:
        query = "SELECT public.save_donor_mou($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 6: {
        query = "SELECT public.save_donation_record($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      }
      case 7:
        query = "SELECT public.save_donor_pledges($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 8:
        query = "SELECT public.save_donor_communications($1::bigint, $2::jsonb) AS id";
        parentId = Number(donorId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 9:
        query = "SELECT public.save_donation_items($1::bigint, $2::jsonb) AS id";
        parentId = Number(donationId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 10:
        query = "SELECT public.save_payment_transactions($1::bigint, $2::jsonb) AS id";
        parentId = Number(donationId);
        queryParams = [parentId, JSON.stringify(data)];
        break;
      case 11: {
        query = "SELECT public.save_receipts($1::bigint, $2::jsonb) AS id";
        parentId = Number(donationId);
        let queryData: any = data;
        if (data && !Array.isArray(data) && (data as any).receipts) {
          queryData = (data as any).receipts;
        }
        queryParams = [parentId, JSON.stringify(queryData)];
        break;
      }
      default:
        res
          .status(HttpStatusCodes.BAD_REQUEST)
          .json({ success: false, message: "Invalid tab index" });
        return;
    }

    // Log incoming payload for debugging
    logger.info({ tabIndex, donorId, donationId, data }, "Saving tab payload");

    const numericTab = Number(tabIndex);
    const isDonationTab = numericTab >= 9 && numericTab <= 11;

    if (
      numericTab >= 1 &&
      numericTab <= 8 &&
      (!parentId || Number.isNaN(parentId))
    ) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "donorId is required for this tab" });
      return;
    }

    if (isDonationTab && (!parentId || Number.isNaN(parentId))) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "donationId is required for this tab",
      });
      return;
    }

    let result;
    try {
      let pdfBase64Data: string | null = null;
      if (numericTab === 11 && data && !Array.isArray(data) && (data as any).pdfBase64) {
        pdfBase64Data = (data as any).pdfBase64;
      }
      result = await connection.query(query, queryParams);
      
      // Save PDF to disk if provided
      if (numericTab === 11 && pdfBase64Data && result.rows[0]?.id) {
        try {
          const fs = require('fs');
          const path = require('path');
          const uploadDir = path.join(process.cwd(), 'uploads', 'receipts');
          if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
          }
          
          const base64Data = pdfBase64Data.split('base64,').pop() || "";
          const fileName = `receipt_${donationId}_${Date.now()}.pdf`;
          const filePath = path.join(uploadDir, fileName);
          
          fs.writeFileSync(filePath, base64Data, 'base64');
          
          // Update DB with the URL/Path
          const fileUrl = `/uploads/receipts/${fileName}`;
          await connection.query('SELECT public.fn_update_receipt_pdf_url($2::bigint, $1::text)', [fileUrl, donationId]);
          logger.info({ donationId, fileUrl }, "Receipt PDF saved to disk and DB updated");
        } catch (err) {
          logger.error({ err, donationId }, "Failed to save receipt PDF to disk");
        }
      }

      // Update organization_id on saved records
      if (orgId !== null) {
        const returnedId = result?.rows?.[0]?.id;
        const targetDonorId = (numericTab === 0 ? returnedId : parentId) || returnedId;

        if (numericTab === 0 && returnedId) {
          await connection.query(
            "SELECT public.fn_assign_organization('donors', $1::bigint, $2::bigint)",
            [returnedId, orgId]
          );
        } else if (numericTab === 1 && targetDonorId) {
          await connection.query(
            "SELECT public.fn_assign_organization('donors', $1::bigint, $2::bigint)",
            [targetDonorId, orgId]
          );
        } else if (numericTab === 6 && returnedId) {
          const createdId = returnedId;
          await connection.query(
            "SELECT public.fn_assign_organization('donations', $1::bigint, $2::bigint)",
            [createdId, orgId]
          );
          await connection.query(
            "SELECT public.fn_assign_organization('donation_items', $1::bigint, $2::bigint, 'donation_id')",
            [createdId, orgId]
          );
        } else if (numericTab === 9 && parentId) {
          await connection.query(
            "SELECT public.fn_assign_organization('donation_items', $1::bigint, $2::bigint, 'donation_id')",
            [parentId, orgId]
          );
        } else if (numericTab === 10 && parentId) {
          await connection.query(
            "SELECT public.fn_assign_organization('donation_payment_transactions', $1::bigint, $2::bigint, 'donation_id')",
            [parentId, orgId]
          );
        } else if (numericTab === 11 && parentId) {
          await connection.query(
            "SELECT public.fn_assign_organization('donation_receipts', $1::bigint, $2::bigint, 'donation_id')",
            [parentId, orgId]
          );
        } else if (targetDonorId && numericTab <= 8) {
          await connection.query(
            "SELECT public.fn_assign_donor_organization($1::bigint, $2::bigint, $3::integer)",
            [targetDonorId, orgId, numericTab]
          );
        }
      }
    } catch (dbError: any) {
      if (dbError instanceof Error) {
        logger.error(
          {
            error: dbError.message,
            stack: dbError.stack,
            query,
            parentId,
            payload: data,
          },
          "DB query failed saving tab",
        );
      } else {
        logger.error(
          { dbError, query, parentId, payload: data },
          "Unknown DB error saving tab",
        );
      }

      let errorMessage = "Database error while saving tab";
      let statusCode = HttpStatusCodes.INTERNAL_SERVER_ERROR;

      if (dbError?.code === "23502") {
        errorMessage = "Please fill all required fields correctly.";
        statusCode = HttpStatusCodes.BAD_REQUEST;
      } else if (dbError?.code === "23505") {
        errorMessage = "A record with this information already exists.";
        statusCode = HttpStatusCodes.CONFLICT;
      }

      res.status(statusCode).json({
        success: false,
        message: errorMessage,
        details: dbError?.message || String(dbError),
      });
      return;
    }

    const returnedId = result.rows[0]?.id;

    if (numericTab === 9 && parentId) {
      await syncDonationItemsToInventory(
        connection,
        Number(parentId),
        Array.isArray(data) ? data : [],
      );
    }
    if (numericTab === 10 && parentId) {
      await syncPaymentDetails(
        connection,
        Number(parentId),
        Array.isArray(data) ? data : [],
      );
      // Re-sync NGO fund — payment transactions are now saved, so received amounts are correct
      await connection.query(
        "SELECT public.fn_sync_donation_to_ngo_funds($1)",
        [Number(parentId)]
      );
    }

    const responseDonorId = Number(tabIndex) === 0 ? returnedId : donorId;
    const responseDonationId = Number(tabIndex) === 6 ? returnedId : donationId;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        donorId: responseDonorId,
        donationId: responseDonationId,
      },
      message: `Tab ${tabIndex} saved successfully`,
    });

    // Send emails after response is sent
    if (numericTab === 1 && parentId) {
      // Tab 1 saves contact info including email — send welcome only for newly created donors
      // Uses stored function fn_is_new_donor — no raw query
      pool.query(
        `SELECT public.fn_is_new_donor($1) AS is_new`,
        [parentId]
      ).then(r => {
        if (r.rows[0]?.is_new) {
          sendDonorWelcomeEmail(parentId).catch(err =>
            logger.error({ err }, "Failed to send donor welcome email")
          );
        }
      }).catch(err => logger.error({ err }, "Error checking new donor for welcome email"));
    }
    if (numericTab === 11) {
      const emailDonationId = Number(donationId);
      if (emailDonationId) {
        sendDonationThankYouEmail(emailDonationId).catch(err =>
          logger.error({ err }, "Failed to send donation thank you email")
        );
      }
    }
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error saving tab details",
      );
    } else {
      logger.error({ error }, "Unknown error saving tab details");
    }
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to save tab details" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET DONATION TYPES
───────────────────────────────────────────────────────── */
const getDonationTypes = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const query = "SELECT * FROM public.get_donation_values(1)";
    const result = await connection.query(query);
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: unknown) {
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donation types" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET DROPDOWN DATA
───────────────────────────────────────────────────────── */
const getDonationDropdown = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const rawCategory = req.params.category;
    const category = Array.isArray(rawCategory)
      ? (rawCategory[0] ?? "")
      : (rawCategory ?? "");

    const categoriesResult = await connection.query(
      "SELECT * FROM public.get_donation_categories()",
    );
    const categories = categoriesResult.rows;

    const categoryNameMap: Record<string, string> = {
      donation_type: "Donation Type",
      source_acquisition: "Source Acquisition",
      preferred_cause: "Preferred Cause",
      donation_category: "Donation Category",
      industry_sector: "Industry Sector",
      communication_preference: "Communication Preference",
      payment_mode: "Payment Method",
      payment_status: "Payment Status",
    };

    const categoryName = categoryNameMap[category] || category;
    const parentRow = categories.find(
      (c: any) =>
        String(c.donation_name || "").toLowerCase() ===
        categoryName.toLowerCase(),
    );

    if (!parentRow) {
      res.status(HttpStatusCodes.OK).json({ success: true, data: [] });
      return;
    }

    const query = "SELECT * FROM public.get_donation_values($1)";
    const result = await connection.query(query, [parentRow.id]);
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: unknown) {
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch dropdown data" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET ALL DONATION MASTER CATEGORIES
───────────────────────────────────────────────────────── */
const getDonationMasterCategories = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      "SELECT * FROM public.get_donation_categories()",
    );
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: unknown) {
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch categories" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET ALL DONATION MASTER VALUES BY PARENT ID
───────────────────────────────────────────────────────── */
const getDonationMasterValues = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const { parentId } = req.params;
    const query = "SELECT * FROM public.get_donation_values($1)";
    const result = await connection.query(query, [parentId]);
    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: unknown) {
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch values" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET ALL DROPDOWN DATA IN ONE CALL
───────────────────────────────────────────────────────── */
const getAllDropdowns = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();

    const mastersResult = await connection.query(
      "SELECT * FROM public.get_all_donation_master()",
    );
    const allMasters = mastersResult.rows;

    const categories = allMasters.filter((m: any) => m.parent_id === null);
    const items = allMasters.filter((m: any) => m.parent_id !== null);

    const dropdowns: Record<string, any[]> = {};

    const categoryNameMap: Record<string, string> = {
      donation_type: "Donation Type",
      source_acquisition: "Source Acquisition",
      preferred_cause: "Preferred Cause",
      donation_category: "Donation Category",
      industry_sector: "Industry Sector",
      communication_preference: "Communication Preference",
      payment_mode: "Payment Method",
      payment_status: "Payment Status",
    };

    for (const [key, name] of Object.entries(categoryNameMap)) {
      const category = categories.find(
        (c: any) =>
          String(c.donation_name || "").toLowerCase() === name.toLowerCase(),
      );
      if (category) {
        dropdowns[key] = items
          .filter((i: any) => i.parent_id === category.id)
          .map((i: any) => ({
            id: i.id,
            label: i.donation_name || "",
            value: i.donation_name || "",
          }));
      } else {
        dropdowns[key] = [];
      }
    }

    res.status(HttpStatusCodes.OK).json({ success: true, data: dropdowns });
  } catch (error: unknown) {
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch dropdown data" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET ALL DONORS
───────────────────────────────────────────────────────── */
const getDonors = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const query = "SELECT * FROM public.get_donors_list()";
    const result = await connection.query(query);
    let rows = result.rows || [];
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error fetching donors",
      );
    }
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donors" });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   GET DONOR BY ID (DIRECTLY FROM DONOR ID)
───────────────────────────────────────────────────────── */
const getDonorByIdEndpoint = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const parsed = donorIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid donor ID",
      });
      return;
    }
    const id = parsed.data.id;
    connection = await pool.connect();
    const result = await connection.query(
      "SELECT public.get_donor_complete_by_id($1) AS data",
      [id],
    );
    if (!result.rows.length || !result.rows[0].data) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Donor not found",
      });
      return;
    }
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0].data,
    });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error fetching donor by id",
      );
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch donor details",
      details: (error as any)?.message || String(error),
    });
  } finally {
    if (connection) connection.release();
  }
};

/* ─────────────────────────────────────────────────────────
   DELETE DONOR
───────────────────────────────────────────────────────── */
const deleteDonor = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const parsed = donorIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: parsed.error.issues[0]?.message ?? "Invalid donor ID",
      });
      return;
    }
    const id = parsed.data.id;
    connection = await pool.connect();
    await connection.query("SELECT public.delete_donor($1) AS id", [id]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Donor deleted successfully" });
  } catch (error: unknown) {
    if (error instanceof Error) {
      logger.error(
        { error: error.message, stack: error.stack },
        "Error deleting donor",
      );
    }
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to delete donor",
    });
  } finally {
    if (connection) connection.release();
  }
};

const getDonationFundUsage = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const id = Number(req.params.id);
    if (!id) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid donation ID is required",
      });
      return;
    }

    connection = await pool.connect();

    const query = "SELECT public.fn_get_donation_fund_usage($1) AS data";
    const result = await connection.query(query, [id]);
    const usageData = result.rows[0]?.data;

    if (!usageData) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Donation not found",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: usageData,
    });
  } catch (error) {
    logger.error({ error }, "Error fetching donation fund usage");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch donation fund usage",
    });
  } finally {
    if (connection) connection.release();
  }
};

const getDonorsPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = req.query.search || null;
    const type = req.query.type || "All";
    const category = req.query.category || "All";
    const status = req.query.status || "All";

    const orgId = getActiveOrganizationId(req);

    connection = await pool.connect();
    const countResult = await connection.query(
      "SELECT public.get_donors_list_count($1, $2, $3, $4, $5) AS total_count",
      [search, type, category, status, orgId],
    );
    const statsResult = await connection.query(
      "SELECT * FROM public.get_donors_stats($1, $2, $3, $4, $5)",
      [search, type, category, status, orgId],
    );
    const result = await connection.query(
      "SELECT * FROM public.get_donors_list_paginated($1, $2, $3, $4, $5, $6, $7)",
      [limit, offset, search, type, category, status, orgId],
    );

    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    const statsRow = statsResult.rows[0] || {};
    const rows = result.rows || [];

    res
      .status(HttpStatusCodes.OK)
      .json({
        success: true,
        data: rows,
        total: totalCount,
        limit,
        stats: {
          totalDonors: Number(statsRow.total_donors) || 0,
          activeDonors: Number(statsRow.active_donors) || 0,
          csrDonors: Number(statsRow.csr_donors) || 0,
          individualDonors: Number(statsRow.individual_donors) || 0,
        },
      });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donors paginated");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donors" });
  } finally {
    if (connection) connection.release();
  }
};

const getDonationsPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = req.query.search || null;
    const donor = req.query.donor || "All";
    const type = req.query.type || "All";
    const status = req.query.status || "All";

    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const countResult = await connection.query(
      "SELECT public.get_donations_list_count($1, $2, $3, $4, $5) AS total_count",
      [search, donor, type, status, orgId],
    );
    const statsResult = await connection.query(
      "SELECT * FROM public.get_donations_stats($1, $2, $3, $4, $5)",
      [search, donor, type, status, orgId],
    );
    const query =
      "SELECT * FROM public.get_donations_list_paginated($1, $2, $3, $4, $5, $6, $7)";
    const result = await connection.query(query, [
      limit,
      offset,
      search,
      donor,
      type,
      status,
      orgId,
    ]);

    const totalCount = Number(countResult.rows[0]?.total_count) || 0;
    const statsRow = statsResult.rows[0] || {};
    const rows = (result.rows || []).map((row: any) => ({
      ...row,
      status: row.payment_status || row.status || null,
      payment_status: row.payment_status || row.status || null,
    }));

    res
      .status(HttpStatusCodes.OK)
      .json({
        success: true,
        data: rows,
        total: totalCount,
        limit,
        stats: {
          totalDonations: Number(statsRow.total_donations) || 0,
          totalFunds: Number(statsRow.total_funds) || 0,
          totalDonors: Number(statsRow.total_donors) || 0,
          avgDonation: Number(statsRow.avg_donation) || 0,
          successfulTx: Number(statsRow.successful_tx) || 0,
        },
      });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donations paginated");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donations" });
  } finally {
    if (connection) connection.release();
  }
};

const getNextDonorCodeEndpoint = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const query = "SELECT public.get_next_donor_code() AS code";
    const result = await connection.query(query);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0]?.code || "DON-01" });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching next donor code");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch next donor code" });
  } finally {
    if (connection) connection.release();
  }
};

const getDonorNames = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const query = "SELECT * FROM public.get_donor_names()";
    const result = await connection.query(query);
    let rows = result.rows || [];
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter((r: any) => Number(r.organization_id) === orgId);
    }

    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: rows.map((r) => r.donor_name) });
  } catch (error: unknown) {
    logger.error({ error }, "Error fetching donor names");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch donor names" });
  } finally {
    if (connection) connection.release();
  }
};

export default {
  getDonations,
  getDonationById,
  addDonation,
  updateDonation,
  deleteDonation,
  saveTab,
  getDonationTypes,
  getDonationDropdown,
  getDonationMasterCategories,
  getDonationMasterValues,
  getAllDropdowns,
  getDonors,
  getDonorByIdEndpoint,
  deleteDonor,
  getDonationFundUsage,
  getDonorsPaginated,
  getDonationsPaginated,
  getNextDonorCodeEndpoint,
  getDonorNames,
};
