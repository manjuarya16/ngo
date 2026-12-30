import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getPaginationOffset, LIST_PAGE_SIZE } from "@src/common/pagination";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";
import type { ProjectSaveTabPayload } from "@src/interfaces/projectManagementInterface";


const toLocalYYYYMMDD = (dateVal: any) => {
  if (!dateVal) return null;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
const logger = pino();

const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

const getProjects = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const result = await connection.query(
      "SELECT * FROM public.get_all_projects()",
    );
    let rows = result.rows;
    const orgId = getActiveOrganizationId(req);
    if (orgId !== null) {
      rows = rows.filter(
        (r: any) => r.organization_id === null || Number(r.organization_id) === orgId,
      );
    }
    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error: unknown) {
    logger.error(error, "Error fetching projects");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch projects",
    });
  } finally {
    connection?.release();
  }
};

const getProjectFunds = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);
    const [summaryResult, balancesResult, donationsResult] = await Promise.all([
      connection.query("SELECT * FROM public.fn_get_project_fund_summary($1::bigint)", [orgId]),
      connection.query("SELECT * FROM public.fn_get_project_fund_balances($1::bigint)", [orgId]),
      connection.query("SELECT * FROM public.fn_get_project_fund_donations($1::bigint)", [orgId]),
    ]);

    const balances = balancesResult.rows;
    const donations = donationsResult.rows;

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        summary: summaryResult.rows[0] || {
          total_received: 0,
          total_spent: 0,
          reserved_utilized: 0,
          general_fund_used: 0,
          balance: 0,
          funded_projects: 0,
        },
        balances,
        donations,
      },
    });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project funds");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch project funds",
    });
  } finally {
    connection?.release();
  }
};

const getProjectInventory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const requestedProjectId =
      typeof req.query.projectId === "string" && isUuid(req.query.projectId)
        ? req.query.projectId
        : null;

    const orgId = getActiveOrganizationId(req);

    const projectsResult = await connection.query(
      "SELECT * FROM public.fn_get_project_inventory_project_options($1::bigint)",
      [orgId]
    );

    let selectedProjectId = projectsResult.rows[0]?.project_id || null;

    if (requestedProjectId) {
      const isValidProject = projectsResult.rows.some(
        (p) => String(p.project_id) === String(requestedProjectId)
      );
      if (isValidProject) {
        selectedProjectId = requestedProjectId;
      }
    }

    if (!selectedProjectId) {
      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: {
          projects: [],
          selectedProjectId: null,
          stockIn: [],
          stockOut: [],
          ledger: [],
          funds: [],
          fundDonations: [],
          fundSummary: {
            total_received: 0,
            total_spent: 0,
            reserved_utilized: 0,
            general_fund_used: 0,
            balance: 0,
          },
        },
      });
      return;
    }

    const [inventoryResult, fundDonationsResult, fundTransactionsResult, fundSummaryResult] =
      await Promise.all([
        connection.query(
          `SELECT * FROM public.fn_get_project_inventory_transactions($1::uuid, $2::bigint)`,
          [selectedProjectId, orgId],
        ),
        connection.query(
          "SELECT * FROM public.fn_get_project_fund_donations_by_project($1::uuid, $2::bigint)",
          [selectedProjectId, orgId],
        ),
        connection.query(
          "SELECT * FROM public.fn_get_project_fund_transactions_by_project($1::uuid, $2::bigint)",
          [selectedProjectId, orgId],
        ),
        connection.query(
          "SELECT * FROM public.fn_get_project_fund_summary_by_project($1::uuid, $2::bigint)",
          [selectedProjectId, orgId],
        ),
      ]);

    const inventoryRows = inventoryResult.rows;
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        projects: projectsResult.rows,
        selectedProjectId,
        stockIn: inventoryRows.filter((row) => row.txn_type === "IN"),
        stockOut: inventoryRows.filter((row) => row.txn_type === "OUT"),
        ledger: inventoryRows,
        funds: fundTransactionsResult.rows,
        fundDonations: fundDonationsResult.rows,
        fundSummary: fundSummaryResult.rows[0] || {
          total_received: 0,
          total_spent: 0,
          reserved_utilized: 0,
          general_fund_used: 0,
          balance: 0,
        },
      },
    });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project inventory");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch project inventory",
    });
  } finally {
    connection?.release();
  }
};

const getProjectsPaginated = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const limit = LIST_PAGE_SIZE;
    const offset = getPaginationOffset(req.query);
    const search = (req.query.search as string)?.trim() || null;
    const status = (req.query.status as string) || "All";

    const orgId = getActiveOrganizationId(req);

    connection = await pool.connect();
    // Global summary (no search/status filters, but org-scoped) for stable stat cards
    const globalSummaryResult = await connection.query(
      "SELECT * FROM public.get_projects_summary(NULL, 'All', $1)",
      [orgId],
    );
    // Filtered summary for pagination count
    const filteredSummaryResult = await connection.query(
      "SELECT * FROM public.get_projects_summary($1, $2, $3)",
      [search, status, orgId],
    );
    const pageResult = await connection.query(
      "SELECT * FROM public.get_projects_list_paginated($1, $2, $3, $4, $5)",
      [limit, offset, search, status, orgId],
    );
    const globalRestrictedBudgetResult = await connection.query(
      "SELECT public.fn_get_project_restricted_budget_total($1) AS total_budget",
      [orgId],
    );

    const globalRow = globalSummaryResult.rows[0] || {
      total_count: 0,
      total_active: 0,
      total_completed: 0,
      total_budget: 0,
    };
    const filteredRow = filteredSummaryResult.rows[0] || {
      total_count: 0,
    };

    const projectUuids = pageResult.rows
      .map((row) => String(row.project_id || ""))
      .filter((projectId) => isUuid(projectId));
    let projectRows = pageResult.rows;

    if (projectUuids.length > 0) {
      const restrictedBudgetResult = await connection.query(
        "SELECT * FROM public.fn_get_project_restricted_budgets($1::UUID[])",
        [projectUuids],
      );
      const restrictedBudgetByProject = new Map(
        restrictedBudgetResult.rows.map((row) => [
          String(row.project_id),
          row.total_received ?? 0,
        ]),
      );

      projectRows = pageResult.rows.map((row) => {
        const restrictedBudget = restrictedBudgetByProject.get(
          String(row.project_id),
        );
        return {
          ...row,
          restricted_budget: restrictedBudget ?? 0,
          budget: restrictedBudget ?? row.budget,
        };
      });
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: projectRows,
      limit,
      total: Number(filteredRow.total_count) || 0,
      summary: {
        total: Number(globalRow.total_count) || 0,
        active: Number(globalRow.total_active) || 0,
        completed: Number(globalRow.total_completed) || 0,
        totalBudget:
          Number(globalRestrictedBudgetResult.rows[0]?.total_budget) ||
          Number(globalRow.total_budget) ||
          0,
      },
    });
  } catch (error: unknown) {
    logger.error(error, "Error fetching paginated projects");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch projects",
    });
  } finally {
    connection?.release();
  }
};

const getProjectById = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const raw = String(req.params.id ?? "");

    connection = await pool.connect();

    const resolvedIdResult = await connection.query(
      "SELECT public.fn_resolve_project_id_to_integer($1) AS id",
      [raw],
    );

    const resolvedId = resolvedIdResult.rows[0]?.id;

    if (!resolvedId) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Project not found",
      });
      return;
    }

    const result = await connection.query(
      "SELECT public.get_project_complete_by_id($1) AS data",
      [resolvedId],
    );

    if (!result.rows.length || !result.rows[0]?.data) {
      res.status(HttpStatusCodes.NOT_FOUND).json({
        success: false,
        message: "Project not found",
      });
      return;
    }

    const projectData = result.rows[0].data;
    const projectUuid = projectData?.project_id;
    if (projectUuid && isUuid(String(projectUuid))) {
      const fundResult = await connection.query(
        "SELECT public.fn_get_project_restricted_budget($1) AS total_received",
        [projectUuid],
      );
      const restrictedBudget = fundResult.rows[0]?.total_received;
      // Only set restricted_budget — do NOT overwrite budget (user-entered Total Budget)
      projectData.restricted_budget = restrictedBudget ?? 0;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: projectData,
    });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project by id");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch project",
    });
  } finally {
    connection?.release();
  }
};

const saveTab = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const { tabIndex, projectId, data } = req.body as ProjectSaveTabPayload;
    const numericTab = Number(tabIndex);
    const parentId =
      projectId === null || projectId === undefined || projectId === ""
        ? null
        : Number(projectId);

    if (numericTab === 0) {
      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: { projectId },
        message: "Dashboard state sync completed",
      });
      return;
    }

    const tabProcedureMap: Record<number, string> = {
      1: "SELECT public.save_project_details($1, $2) AS id",
      2: "SELECT public.save_project_team($1, $2) AS id",
      3: "SELECT public.save_project_budget_expenses($1, $2) AS id",
      4: "SELECT public.save_project_milestones($1, $2) AS id",
      5: "SELECT public.save_project_beneficiaries($1, $2) AS id",
      6: "SELECT public.save_project_documents($1, $2) AS id",
      7: "SELECT public.save_project_reports($1, $2) AS id",
      9: "SELECT public.save_project_programs($1, $2) AS id",
    };

    const procedureCall = tabProcedureMap[numericTab];
    if (!procedureCall) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Invalid project tab index",
      });
      return;
    }

    if (numericTab === 1) {
      const projectDetailsData = data as Record<string, unknown>;
      const stateId = projectDetailsData.state_id
        ? Number(projectDetailsData.state_id)
        : null;
      const cityId = projectDetailsData.city_id
        ? Number(projectDetailsData.city_id)
        : null;

      connection = await pool.connect();

      let addressId: number | null = projectDetailsData.address_id
        ? Number(projectDetailsData.address_id)
        : null;

      if (stateId || cityId) {
        if (addressId) {
          await connection.query(
            "SELECT fn_address_update($1,$2,$3,$4,$5,$6,$7)",
            [stateId, cityId, null, null, null, "project", addressId],
          );
        } else {
          const addrResult = await connection.query(
            "SELECT fn_address_create($1,$2,$3,$4,$5,$6,$7,$8,$9) AS address_id",
            [
              stateId,
              cityId,
              null,
              null,
              null,
              "project",
              "project",
              null,
              Number(parentId) || null,
            ],
          );
          addressId = addrResult.rows[0]?.address_id ?? null;
        }
      }

      let stateName = (projectDetailsData.state as string)?.trim() || null;
      let cityName = (projectDetailsData.district as string)?.trim() || null;
      if (stateId && !stateName) {
        const sRes = await connection.query("SELECT name FROM public.states WHERE id = $1", [stateId]);
        stateName = sRes.rows[0]?.name || null;
      }
      if (cityId && !cityName) {
        const cRes = await connection.query("SELECT city FROM public.cities WHERE id = $1", [cityId]);
        cityName = cRes.rows[0]?.city || null;
      }

      const orgId = getActiveOrganizationId(req);
      const payload = {
        ...projectDetailsData,
        state: stateName,
        district: cityName,
        address_id: addressId,
        organization_id: orgId,
      };
      const result = await connection.query(
        "SELECT public.save_project_details($1, $2) AS id",
        [Number(parentId), JSON.stringify(payload)],
      );

      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: { projectId: result.rows[0]?.id ?? projectId },
        message: "Project tab 1 saved successfully",
      });
      return;
    }

    if (numericTab > 1 && (!parentId || Number.isNaN(parentId))) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Save project details before saving this tab",
      });
      return;
    }

    connection = await pool.connect();
    // For tab 3 (expenses), ensure budgets key is always present for the DB procedure
    const finalData =
      numericTab === 3 && data && !("budgets" in (data as object))
        ? { budgets: [], ...(data as object) }
        : data;

    if (numericTab === 3) {
      // Calculate net change in expenses
      const expensesArray = (data as any)?.expenses || [];
      const newTotal = expensesArray.reduce((sum: number, exp: any) => sum + Number(exp.amount || 0), 0);
      
      const uuidResult = await connection.query(
        "SELECT public.fn_resolve_project_uuid($1) AS project_id",
        [Number(parentId)],
      );
      const projectUuid = uuidResult.rows[0]?.project_id || null;

      const oldExpensesResult = await connection.query(
        "SELECT public.fn_get_project_expenses_total($1) AS total",
        [projectUuid],
      );
      const oldTotal = Number(oldExpensesResult.rows[0]?.total || 0);
      
      const netChange = newTotal - oldTotal;
      
      if (netChange > 0) {
        const statsResult = await connection.query(
          `SELECT public.fn_project_available_fund_balance($1::UUID) AS balance`,
          [projectUuid],
        );
        const balance = Number(statsResult.rows[0]?.balance || 0);
        
        if (balance < netChange) {
          res.status(HttpStatusCodes.BAD_REQUEST).json({
            success: false,
            message: `NGO Fund Balance insufficient. Available: ₹${balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}, Required for new expenses: ₹${netChange.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`,
          });
          return;
        }
      }
    }

    const result = await connection.query(procedureCall, [
      Number(parentId),
      JSON.stringify(finalData ?? {}),
    ]);

    const savedProjectId = result.rows[0]?.id ?? projectId;
    const orgId = getActiveOrganizationId(req);
    if (savedProjectId && orgId !== null) {
      await connection.query(
        "SELECT public.fn_assign_project_organization($1, $2)",
        [savedProjectId, orgId],
      );
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { projectId: savedProjectId },
      message: `Project tab ${numericTab} saved successfully`,
    });
  } catch (error: unknown) {
    logger.error(error, "Error saving project tab");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to save project tab",
      details: (error as any)?.message || String(error),
    });
  } finally {
    connection?.release();
  }
};

const addProjectExpense = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      project_id,
      budget_id,
      expense_category,
      expense_date,
      amount,
      fund_source,
      payment_mode,
      description,
      receipt_path,
      approved_by,
      created_by,
    } = req.body;

    if (!project_id || !expense_date || !amount) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "project_id, expense_date and amount are required",
      });
      return;
    }

    const numAmount = Number(amount);
    if (numAmount <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Amount must be greater than 0",
      });
      return;
    }

    const resolvedProjectId = isUuid(String(project_id))
      ? String(project_id)
      : null;
    const resolvedBudgetId =
      budget_id && isUuid(String(budget_id)) ? String(budget_id) : null;

    if (!resolvedProjectId) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid project UUID is required",
      });
      return;
    }

    connection = await pool.connect();

    // Check project-aware NGO funds before allowing expense.
    const statsResult = await connection.query(
      `SELECT public.fn_project_available_fund_balance($1::UUID) AS balance`,
      [resolvedProjectId],
    );
    const balance = Number(statsResult.rows[0]?.balance || 0);

    if (balance < numAmount) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: `NGO Fund Balance insufficient. Available: ₹${balance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}, Required: ₹${numAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      });
      return;
    }

    const result = await connection.query<{
      expense_id: string;
      project_id: string;
      budget_id: string | null;
      expense_category: string | null;
      expense_date: string;
      amount: string;
      fund_source: string | null;
      payment_mode: string | null;
      description: string | null;
      receipt_path: string | null;
      approved_by: string | null;
      created_by: number | null;
      created_at: string;
    }>(
      `SELECT * FROM public.fn_add_project_expense_full($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        resolvedProjectId,
        resolvedBudgetId,
        expense_category ?? null,
        expense_date,
        numAmount,
        payment_mode ?? null,
        description ?? null,
        receipt_path ?? null,
        approved_by ?? null,
        created_by ?? null,
        fund_source ?? "Project Reserved Fund",
      ],
    );

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0],
      message: "Expense added and budget updated successfully",
    });
  } catch (error: unknown) {
    logger.error(error, "Error adding project expense");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to add expense",
    });
  } finally {
    connection?.release();
  }
};

const getProjectExpenses = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const raw = String(req.params.projectId ?? "");
    const uuidVal = isUuid(raw);
    const isNumeric = !Number.isNaN(Number(raw)) && Number(raw) > 0;

    if (!uuidVal && !isNumeric) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid project ID is required" });
      return;
    }

    connection = await pool.connect();

    let projectUuid: string;
    if (uuidVal) {
      projectUuid = raw;
    } else {
      const lookup = await connection.query(
        "SELECT public.fn_resolve_project_uuid($1) AS project_id",
        [Number(raw)],
      );
      if (!lookup.rows.length || !lookup.rows[0].project_id) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Project not found" });
        return;
      }
      projectUuid = lookup.rows[0].project_id;
    }

    const result = await connection.query(
      "SELECT * FROM public.fn_get_project_expenses($1)",
      [projectUuid],
    );

    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project expenses");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch project expenses" });
  } finally {
    connection?.release();
  }
};

const getProjectStockOut = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const raw = String(req.params.projectId ?? "");
    const uuidVal = isUuid(raw);
    const isNumeric = !Number.isNaN(Number(raw)) && Number(raw) > 0;

    if (!uuidVal && !isNumeric) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid project ID is required" });
      return;
    }

    connection = await pool.connect();

    let projectUuid: string;
    if (uuidVal) {
      projectUuid = raw;
    } else {
      const lookup = await connection.query(
        "SELECT public.fn_resolve_project_uuid($1) AS project_id",
        [Number(raw)],
      );
      if (!lookup.rows.length || !lookup.rows[0].project_id) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Project not found" });
        return;
      }
      projectUuid = lookup.rows[0].project_id;
    }

    const result = await connection.query(
      "SELECT * FROM public.fn_get_project_stock_out($1)",
      [projectUuid],
    );

    res.status(HttpStatusCodes.OK).json({ success: true, data: result.rows });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project stock out");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch project stock out" });
  } finally {
    connection?.release();
  }
};

const issueProjectStock = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      item_id,
      qty,
      unit_cost,
      issue_date,
      issued_by,
      remarks,
      project_id,
      budget_id,
      purpose,
    } = req.body;

    const itemIdNum = Number(item_id);
    const qtyNum = Number(qty);
    const costNum = Number(unit_cost) || 0;
    const VALID_PURPOSES = [
      "Monthly Ration",
      "Emergency Relief",
      "Medical Aid",
      "Educational Kit",
      "Clothing Drive",
      "Other",
    ];
    const resolvedPurpose = VALID_PURPOSES.includes(purpose)
      ? purpose
      : "Other";
    const projectUuid =
      project_id && isUuid(String(project_id)) ? String(project_id) : null;
    const budgetUuid =
      budget_id && isUuid(String(budget_id)) ? String(budget_id) : null;

    if (!itemIdNum || qtyNum <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid item and quantity are required",
      });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const result = await connection.query(
      `SELECT * FROM public.fn_issue_stock_out(
         $1::BIGINT, $2::NUMERIC, $3::VARCHAR, $4::VARCHAR, $5::DATE,
         $6::VARCHAR, $7::VARCHAR, $8::BIGINT, $9::BIGINT,
         $10::UUID, $11::UUID, $12::NUMERIC
       )`,
      [
        itemIdNum,
        qtyNum,
        null,
        resolvedPurpose,
        issue_date,
        issued_by || null,
        remarks || null,
        null,
        null,
        projectUuid,
        budgetUuid,
        costNum,
      ],
    );

    const row = result.rows[0];

    if (!row?.success) {
      await connection.query("ROLLBACK");
      const statusCode =
        row?.message === "Active stock item not found"
          ? HttpStatusCodes.NOT_FOUND
          : HttpStatusCodes.BAD_REQUEST;
      res.status(statusCode).json({
        success: false,
        message: row?.message || "Failed to issue stock",
      });
      return;
    }

    await connection.query("COMMIT");

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: row.stock_out_id },
      message: row.message || "Stock issued and expense recorded successfully",
    });
  } catch (error: unknown) {
    connection?.query("ROLLBACK");
    logger.error(error, "Error issuing project stock");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to issue stock: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

const getProjectAssetOut = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const raw = String(req.params.projectId ?? "");
    const uuidVal = isUuid(raw);
    const isNumeric = !Number.isNaN(Number(raw)) && Number(raw) > 0;

    if (!uuidVal && !isNumeric) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid project ID is required" });
      return;
    }

    connection = await pool.connect();

    let projectUuid: string;
    if (uuidVal) {
      projectUuid = raw;
    } else {
      const lookup = await connection.query(
        "SELECT public.fn_resolve_project_uuid($1) AS project_id",
        [Number(raw)],
      );
      if (!lookup.rows.length || !lookup.rows[0].project_id) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Project not found" });
        return;
      }
      projectUuid = lookup.rows[0].project_id;
    }

    const result = await connection.query(
      "SELECT * FROM public.fn_get_project_asset_out($1)",
      [projectUuid],
    );

    // Normalize issued_to → issued_by so the frontend StockOut interface matches
    const rows = result.rows.map((r: any) => ({
      ...r,
      issued_by: r.issued_by ?? r.issued_to ?? null,
    }));

    res.status(HttpStatusCodes.OK).json({ success: true, data: rows });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project asset out");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch project asset out" });
  } finally {
    connection?.release();
  }
};

const issueProjectAsset = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      item_id,
      qty,
      project_id,
      budget_id,
      issue_date,
      issued_to,
      remarks,
      unit_cost,
    } = req.body;

    const itemIdNum = Number(item_id);
    const qtyNum = Number(qty);
    const projectUuid =
      project_id && isUuid(String(project_id)) ? String(project_id) : null;
    const budgetUuid =
      budget_id && isUuid(String(budget_id)) ? String(budget_id) : null;

    if (!itemIdNum || qtyNum <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid item and quantity are required",
      });
      return;
    }
    if (!projectUuid) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid project UUID is required" });
      return;
    }

    connection = await pool.connect();
    await connection.query("BEGIN");

    const result = await connection.query(
      `SELECT * FROM public.fn_issue_project_asset_out($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        itemIdNum,
        qtyNum,
        projectUuid,
        budgetUuid,
        issue_date || toLocalYYYYMMDD(new Date()),
        issued_to || null,
        remarks || null,
        Number(unit_cost) || 0,
      ],
    );

    const row = result.rows[0];
    if (!row?.success) {
      await connection.query("ROLLBACK");
      logger.error({ row }, "fn_issue_project_asset_out returned failure");
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: row?.message || "Failed to issue asset",
      });
      return;
    }

    await connection.query("COMMIT");
    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: row.asset_out_id },
      message: row.message || "Asset issued successfully",
    });
  } catch (error: unknown) {
    await connection?.query("ROLLBACK").catch(() => {});
    logger.error(
      { error, body: req.body },
      "Error issuing project asset — full detail",
    );
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to issue asset: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

const issueProjectInventory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const {
      project_id,
      inventory_transaction_id,
      qty,
      issue_date,
      issued_by,
      purpose,
      remarks,
    } = req.body;

    const projectUuid =
      project_id && isUuid(String(project_id)) ? String(project_id) : null;
    const sourceId = Number(inventory_transaction_id);
    const qtyNum = Number(qty);

    if (!projectUuid || !sourceId || qtyNum <= 0) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid project, reserved item and quantity are required",
      });
      return;
    }

    connection = await pool.connect();
    const issueResult = await connection.query<{
      success: boolean;
      message: string;
      inventory_transaction_id: number | null;
      available_qty: string | number;
    }>(
      `SELECT * FROM public.fn_issue_project_inventory_out($1, $2, $3, $4, $5, $6, $7)`,
      [
        projectUuid,
        sourceId,
        qtyNum,
        issue_date || toLocalYYYYMMDD(new Date()),
        issued_by || null,
        purpose || null,
        remarks || null,
      ],
    );
    const row = issueResult.rows[0];

    if (!row?.success) {
      const statusCode =
        row?.message === "Reserved project stock item not found"
          ? HttpStatusCodes.NOT_FOUND
          : HttpStatusCodes.BAD_REQUEST;
      res.status(statusCode).json({
        success: false,
        message: row?.message || "Failed to issue reserved project stock",
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: { id: row.inventory_transaction_id },
      message: row.message || "Reserved project stock issued successfully",
    });
  } catch (error: unknown) {
    logger.error({ error, body: req.body }, "Error issuing project inventory");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to issue reserved project stock: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

const deleteProject = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const raw = String(req.params.id ?? "");
    const numericId = Number(raw);
    const isNumeric = !Number.isNaN(numericId) && numericId > 0;
    const uuidVal = isUuid(raw);

    if (!isNumeric && !uuidVal) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid project ID is required" });
      return;
    }

    connection = await pool.connect();

    let resolvedId: number;
    if (isNumeric) {
      resolvedId = numericId;
    } else {
      const lookup = await connection.query(
        "SELECT public.fn_resolve_project_id_to_integer($1) AS id",
        [raw],
      );
      if (!lookup.rows.length || !lookup.rows[0].id) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Project not found" });
        return;
      }
      resolvedId = lookup.rows[0].id;
    }

    await connection.query("SELECT public.delete_project($1) AS id", [
      resolvedId,
    ]);
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, message: "Project deleted successfully" });
  } catch (error: unknown) {
    logger.error(error, "Error deleting project");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to delete project" });
  } finally {
    connection?.release();
  }
};

const getDropdowns = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    connection = await pool.connect();
    const orgId = getActiveOrganizationId(req);

    const dropdownResult = await connection.query(
      "SELECT public.fn_get_project_dropdowns($1::bigint) AS data",
      [orgId],
    );
    const dropdowns = dropdownResult.rows[0]?.data || {};

    const programsResult = await connection.query(
      "SELECT public.fn_get_project_programs($1::bigint) AS data",
      [orgId],
    );
    const programs = programsResult.rows[0]?.data || [];

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        types: dropdowns.types || [],
        categories: dropdowns.categories || [],
        budget_categories: dropdowns.budget_categories || [],
        volunteers: dropdowns.volunteers || [],
        managers: dropdowns.managers || [],
        beneficiaries: dropdowns.beneficiaries || [],
        donors: dropdowns.donors || [],
        inventory_items: [],
        donations: [],
        programs,
      },
    });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project dropdowns");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch project dropdowns" });
  } finally {
    connection?.release();
  }
};

const getReports = async (req: Request, res: Response): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const raw = String(req.params.id ?? "");
    const numericId = Number(raw);
    const isNumeric = !Number.isNaN(numericId) && numericId > 0;
    const uuidVal = isUuid(raw);

    if (!isNumeric && !uuidVal) {
      res
        .status(HttpStatusCodes.BAD_REQUEST)
        .json({ success: false, message: "Valid project ID is required" });
      return;
    }

    connection = await pool.connect();

    let resolvedId: number;
    if (isNumeric) {
      resolvedId = numericId;
    } else {
      const lookup = await connection.query(
        "SELECT public.fn_resolve_project_id_to_integer($1) AS id",
        [raw],
      );
      if (!lookup.rows.length || !lookup.rows[0].id) {
        res
          .status(HttpStatusCodes.NOT_FOUND)
          .json({ success: false, message: "Project not found" });
        return;
      }
      resolvedId = lookup.rows[0].id;
    }

    const result = await connection.query(
      "SELECT public.get_project_reports($1) AS data",
      [resolvedId],
    );
    res
      .status(HttpStatusCodes.OK)
      .json({ success: true, data: result.rows[0]?.data ?? {} });
  } catch (error: unknown) {
    logger.error(error, "Error fetching project reports");
    res
      .status(HttpStatusCodes.INTERNAL_SERVER_ERROR)
      .json({ success: false, message: "Failed to fetch project reports" });
  } finally {
    connection?.release();
  }
};

//     // Handle Stock Mirror cleanup.
//     // Mirror rows (is_asset_mirror=TRUE) are created by fn_issue_project_asset_out / fn_asset_out.
//     // Rows with source='StockIssue' originate from the stock module — those are primary stock entries
//     // and must not be touched here (fn_delete_stock_out handles them separately).
//     if (ao.source !== 'StockIssue') {
//       // Find the mirror stock_out row — first try asset_out_id (precise), then criteria fallback
//       const mirrorRes = await connection.query(
//         `SELECT so.id, so.item_id, so.qty
//            FROM public.stock_out so
//           WHERE so.is_asset_mirror = TRUE
//             AND (
//                   so.asset_out_id = $1
//                   OR (
//                     so.asset_out_id IS NULL
//                     AND so.qty       = $2
//                     AND so.issue_date = $3
//                     AND EXISTS (
//                           SELECT 1 FROM public.stock_items si
//                            WHERE si.id = so.item_id
//                              AND si.asset_item_id = $4
//                         )
//                     AND (so.project_id::TEXT = $5 OR ($5 IS NULL AND so.project_id IS NULL))
//                   )
//                 )
//           ORDER BY so.id DESC
//           LIMIT 1`,
//         [id, ao.qty, ao.issue_date, ao.item_id, ao.project_id ?? null]
//       );

//       if (mirrorRes.rows.length > 0) {
//         const mirror = mirrorRes.rows[0];
//         // Restore linked stock_item qty
//         await connection.query(
//           `UPDATE public.stock_items SET current_stock = current_stock + $1, updated_at = NOW() WHERE id = $2`,
//           [mirror.qty, mirror.item_id]
//         );
//         // Remove stock_ledger entry for this mirror
//         await connection.query(`DELETE FROM public.stock_ledger WHERE ref_id = $1 AND txn_type = 'OUT'`, [mirror.id]);
//         // Remove the mirror stock_out row
//         await connection.query(`DELETE FROM public.stock_out WHERE id = $1`, [mirror.id]);
//       }
//     }

//     // Delete the asset_out row
//     await connection.query(`DELETE FROM public.asset_out WHERE id = $1`, [id]);

//     await connection.query("COMMIT");
//     res.status(HttpStatusCodes.OK).json({ success: true, message: "Asset issue deleted and quantity restored" });
//   } catch (error: unknown) {
//     await connection?.query("ROLLBACK").catch(() => {});
//     logger.error(error, "Error deleting project asset out");
//     res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({ success: false, message: "Failed to delete asset issue" });
//   } finally {
//     connection?.release();
//   }
// };

const deleteProjectAssetOut = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid asset out ID is required",
      });
      return;
    }

    connection = await pool.connect();

    const result = await connection.query<{
      success: boolean;
      message: string;
    }>(`SELECT * FROM public.fn_delete_project_asset_out($1)`, [id]);

    const row = result.rows[0];

    if (!row) {
      res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: "No response from database",
      });
      return;
    }

    if (!row.success) {
      const statusCode =
        row.message === "Asset issue not found"
          ? HttpStatusCodes.NOT_FOUND
          : HttpStatusCodes.INTERNAL_SERVER_ERROR;

      res.status(statusCode).json({
        success: false,
        message: row.message,
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      message: row.message,
    });
  } catch (error: unknown) {
    logger.error(error, "Error deleting project asset out");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to delete asset issue",
    });
  } finally {
    connection?.release();
  }
};

const updateProjectAssetOut = async (
  req: Request,
  res: Response,
): Promise<void> => {
  let connection: PoolClient | undefined;
  try {
    const id = Number(req.params.id);
    if (!id || isNaN(id)) {
      res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "Valid asset out ID is required",
      });
      return;
    }

    const { unit_cost, issue_date, issued_by, remarks } = req.body;
    const newUnitCost = unit_cost !== undefined ? Number(unit_cost) : null;

    connection = await pool.connect();
    const result = await connection.query(
      `SELECT public.fn_update_asset_out($1, $2, $3, $4, $5) AS data`,
      [id, newUnitCost, issue_date || null, issued_by ?? null, remarks ?? null],
    );

    if (!result.rows[0]?.data) {
      res
        .status(HttpStatusCodes.NOT_FOUND)
        .json({ success: false, message: "Asset issue not found" });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: result.rows[0].data,
      message: "Asset issue updated successfully",
    });
  } catch (error: unknown) {
    logger.error(error, "Error updating project asset out");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update asset issue: " + (error as Error).message,
    });
  } finally {
    connection?.release();
  }
};

export default {
  getProjects,
  getProjectFunds,
  getProjectInventory,
  getProjectsPaginated,
  getProjectById,
  saveTab,
  deleteProject,
  getDropdowns,
  getReports,
  addProjectExpense,
  getProjectExpenses,
  getProjectStockOut,
  issueProjectStock,
  getProjectAssetOut,
  issueProjectAsset,
  issueProjectInventory,
  updateProjectAssetOut,
  deleteProjectAssetOut,
};
