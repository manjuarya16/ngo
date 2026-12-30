import pino from "pino";
import type { Request, Response } from "express";
import type { PoolClient } from "pg";

import pool from "@src/db/db";
import { updateOrganizationSchema } from "@src/schemas/organizationschema";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { getActiveOrganizationId } from "@src/common/util/tenantHelper";

const logger = pino();

const toNumOrNull = (v: any): number | null => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
};
const trimStrings = (value: any): any => {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(trimStrings);
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, val]) => [key, trimStrings(val)]),
    );
  }
  return value;
};
// Normalize an explicit empty string to null; pass other values through.
const emptyToNull = (v: any): any => {
  return v === "" ? null : v;
};

// Preserve a property that is explicitly present in the request body.
// undefined means omit from update (null leaves old DB value), while
// "" keeps an explicit blank string so the DB function can overwrite.
const preserveExplicitValue = (v: any): any => {
  return v === undefined ? null : v;
};

const executeOrganizationUpdate = async (
  id: number,
  params: {
    name?: string | null;
    ngo_type?: string | null;
    registration_no?: string | null;
    registration_date?: string | null;
    date_of_establishment?: string | null;
    registered_under_act?: string | null;
    ngo_objective?: string | null;
    email?: string | null;
    phone?: string | null;
    website_url?: string | null;
    social_media_links?: string | null;
    ceo_name?: string | null;
    ceo_contact?: string | null;
    chairperson_name?: string | null;
    chairperson_contact?: string | null;
    address?: string | null;
    city?: number | null;
    state?: number | null;
    postal_code?: string | null;
    country?: string | null;
    address_type?: string | null;
    branch_id?: number | null;
    logo?: string | null;
    updated_by?: number | null;
  },
): Promise<any> => {
  // Call the database function which handles both organization and address_master updates
  const result = await pool.query(
    `SELECT * FROM public.fn_update_organization(
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
      $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
      $21, $22, $23, $24, $25
    )`,
    [
      id,
      params.name ?? null,
      params.ngo_type ?? null,
      params.registration_no ?? null,
      params.registration_date ?? null,
      params.date_of_establishment ?? null,
      params.registered_under_act ?? null,
      params.ngo_objective ?? null,
      params.email ?? null,
      params.phone ?? null,
      params.website_url ?? null,
      params.social_media_links ?? null,
      params.ceo_name ?? null,
      params.ceo_contact ?? null,
      params.chairperson_name ?? null,
      params.chairperson_contact ?? null,
      params.address ?? null,
      params.city ?? null,
      params.state ?? null,
      params.postal_code ?? null,
      params.country ?? null,
      params.address_type ?? null,
      params.branch_id ?? null,
      params.logo ?? null,
      params.updated_by ?? null,
    ],
  );

  return result.rows[0] || null;
};

const getOrganizations = async (req: Request, res: Response): Promise<void> => {
  try {
    const conn = pool;
    const orgId = getActiveOrganizationId(req);
    let result;
    if (orgId) {
      result = await conn.query(
        `SELECT * FROM public.organizations WHERE id = $1`,
        [orgId]
      );
    } else {
      // Prefer DB wrapper `fn_get_organization()` when available; do not fall back to table selects.
      result = await conn.query(
        `SELECT * FROM public.fn_get_organization()`,
      );
    }
    const rows = result.rows || [];

    const enriched = await Promise.all(
      rows.map(async (r: any) => {
        const addressId = r.address_id ?? r.raw?.address_id ?? null;
        if (!addressId) return r;
        try {
          const addrRes = await conn.query(
            "SELECT * FROM public.fn_get_address_master_by_id($1)",
            [addressId],
          );
          const addr = addrRes.rows[0] || null;
          if (!addr) return r;
          return {
            ...r,
            street:
              addr.address_line ||
              addr.address ||
              r.address_line1 ||
              r.street ||
              null,
            postal_code: addr.pincode || r.pincode || r.postal_code || null,
            country: addr.country || r.country || null,
            address_type: addr.address_type || r.address_type || null,
            state_id: addr.state_id ?? r.state_id ?? null,
            city_id: addr.city_id ?? r.city_id ?? null,
            address_master: addr,
          };
        } catch (addrFnErr: any) {
          if (addrFnErr && addrFnErr.code === "42883") {
            logger.warn(
              { addressId },
              "fn_get_address_master_by_id not found; returning organization row without nested address",
            );
          } else {
            logger.warn(
              { addressErr: addrFnErr, addressId },
              "Error fetching address_master via function",
            );
          }
          return r;
        }
      }),
    );

    // Attach global main branch info (from branch module) when available
    try {
      const branchRes = await conn.query(
        "SELECT * FROM public.get_all_branches()",
      );
      const mainBranch =
        (branchRes.rows || []).find(
          (b: any) => b.is_main == true || b.is_main === "true",
        ) || null;
      const withBranch = enriched.map((r: any) => ({
        ...r,
        main_branch: mainBranch,
      }));
      res.status(HttpStatusCodes.OK).json({ success: true, data: withBranch });
      return;
    } catch (e) {
      // If branch lookup fails, fall back to original enriched list
      res.status(HttpStatusCodes.OK).json({ success: true, data: enriched });
      return;
    }
  } catch (error: any) {
    logger.error({ error }, "Error fetching organizations");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getOrganizationById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const conn = pool;

    const identifier = String(req.params.id || "");
    let val: any = null;

    try {
      const res = await conn.query(
        `SELECT public.fn_get_organization_with_address($1) AS data`,
        [identifier],
      );
      val = res.rows[0] ? res.rows[0].data : null;
    } catch (fnErr: any) {
      if (fnErr && fnErr.code === "42883") {
        logger.warn(
          { identifier },
          "fn_get_organization_with_address not found; falling back to fn_get_organization_by_identifier",
        );
        const result = await conn.query(
          `SELECT * FROM public.fn_get_organization_by_identifier($1) LIMIT 1`,
          [identifier],
        );
        val = result.rows[0] || null;
      } else {
        throw fnErr;
      }
    }

    if (!val) {
      try {
        const result = await conn.query(
          `SELECT * FROM public.fn_get_organization_by_identifier($1) LIMIT 1`,
          [identifier],
        );
        val = result.rows[0] || null;
      } catch (fallbackErr: any) {
        if (fallbackErr && fallbackErr.code === "42883") {
          logger.warn(
            { identifier },
            "fn_get_organization_by_identifier not found; cannot resolve organization by identifier",
          );
        } else {
          throw fallbackErr;
        }
      }
    }

    if (val && (val.address_master || val.address_id)) {
      try {
        // If the function already returned a nested address_master, use it
        const addr = val.address_master || null;
        if (addr) {
          val.street =
            addr.address_line ||
            addr.address ||
            val.address_line1 ||
            val.street ||
            null;
          val.postal_code = addr.pincode || val.postal_code || null;
          val.country = addr.country || val.country || null;
          val.address_type = addr.address_type || val.address_type || null;
          val.state_id = addr.state_id ?? val.state_id ?? null;
          val.city_id = addr.city_id ?? val.city_id ?? null;
        } else if (val.address_id) {
          const addrRes = await conn.query(
            "SELECT * FROM public.fn_get_address_master_by_id($1)",
            [val.address_id],
          );
          const fetched = addrRes.rows[0] || null;
          if (fetched) {
            val.street =
              fetched.address_line ||
              fetched.address ||
              val.address_line1 ||
              val.street ||
              null;
            val.postal_code = fetched.pincode || val.postal_code || null;
            val.country = fetched.country || val.country || null;
            val.address_type = fetched.address_type || val.address_type || null;
            val.state_id = fetched.state_id ?? val.state_id ?? null;
            val.city_id = fetched.city_id ?? val.city_id ?? null;
            val.address_master = fetched;
          }
        }
      } catch (e) {
        // ignore address fetch errors
      }
    }

    // Attach global main branch info (from branch module) when available
    try {
      const branchRes = await conn.query(
        "SELECT * FROM public.get_all_branches()",
      );
      const mainBranch =
        (branchRes.rows || []).find(
          (b: any) => b.is_main == true || b.is_main === "true",
        ) || null;
      if (val) val.main_branch = mainBranch;
    } catch (e) {
      // ignore branch lookup errors
    }

    res.status(HttpStatusCodes.OK).json({ success: true, data: val || null });
    return;
  } catch (error: any) {
    console.error("[getOrganizationById] Internal error:", error);
    logger.error({ error }, "Error in getOrganizationById");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const updateOrganization = async (req: Request, res: Response) => {
  try {
    const conn = pool;

    const rawId = req.params.id;

    if (!rawId || Array.isArray(rawId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid organization id",
      });
    }

    const idStr = String(rawId);
    const isUuid = /^[0-9a-fA-F-]{36}$/.test(idStr);
    let numericId: number | null = null;

    if (isUuid) {
      // resolve org by identifier using DB function only
      try {
        const r = await conn.query(
          `SELECT id FROM public.fn_get_organization_by_identifier($1) LIMIT 1`,
          [idStr],
        );
        numericId = r.rows[0]?.id ?? null;
      } catch (fnErr: any) {
        if (fnErr && fnErr.code === "42883") {
          const r = await conn.query(
            `SELECT id FROM public.fn_get_organization_by_identifier($1) LIMIT 1`,
            [idStr],
          );
          numericId = r.rows[0]?.id ?? null;
        } else {
          throw fnErr;
        }
      }

      if (!numericId) {
        return res
          .status(404)
          .json({ success: false, message: "Organization not found (org_id)" });
      }
    } else {
      const maybe = Number(idStr);
      if (Number.isNaN(maybe)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid organization id" });
      }
      numericId = maybe;
      // check existence via DB function using text identifier
      let existsRes;
      try {
        existsRes = await conn.query(
          `SELECT id FROM public.fn_get_organization_by_identifier($1) LIMIT 1`,
          [String(numericId)],
        );
      } catch (fnErr: any) {
        if (fnErr && fnErr.code === "42883") {
          existsRes = await conn.query(
            `SELECT id FROM public.fn_get_organization_by_identifier($1) LIMIT 1`,
            [numericId],
          );
        } else {
          throw fnErr;
        }
      }
      if (!existsRes.rows[0]) {
        return res
          .status(404)
          .json({ success: false, message: "Organization not found (id)" });
      }
    }

    req.body = trimStrings(req.body);

    const validation = updateOrganizationSchema.safeParse(req.body);
    if (!validation.success) {
      const fieldErrors: Record<string, string[]> = {};
      validation.error.issues.forEach((issue) => {
        const path = issue.path.join(".") || "body";
        if (!fieldErrors[path]) fieldErrors[path] = [];
        fieldErrors[path].push(issue.message);
      });

      res.status(HttpStatusCodes.BAD_REQUEST ?? 400).json({
        success: false,
        message: "Validation failed",
        errors: fieldErrors,
      });
      return;
    }

    req.body = validation.data;

    const {
      name,
      ngo_type,
      category_id,
      registration_no,
      date_of_establishment,
      ngo_objective,
      email,
      phone,
      website_url,
      social_media_links,
      logo,
      org_img,
      profile_img,
      profile_image,
      branch_id,
      primary_branch_id,
      updated_by,
    } = req.body;

    let socialParam: any = null;
    if (social_media_links === undefined || social_media_links === null) {
      socialParam = null;
    } else if (typeof social_media_links === "object") {
      socialParam = social_media_links;
    } else if (typeof social_media_links === "string") {
      try {
        socialParam = JSON.parse(social_media_links);
      } catch (e) {
        socialParam = social_media_links;
      }
    }

    // Separate organization fields from address fields
    const orgParams = {
      name: name !== undefined ? preserveExplicitValue(name) : null,
      ngo_type: ngo_type !== undefined ? preserveExplicitValue(ngo_type) : null,
      registration_no:
        registration_no !== undefined
          ? preserveExplicitValue(registration_no)
          : null,
      registration_date:
        req.body.registration_date !== undefined
          ? emptyToNull(req.body.registration_date)
          : null,
      date_of_establishment:
        date_of_establishment !== undefined
          ? emptyToNull(date_of_establishment)
          : null,
      registered_under_act:
        req.body.registered_under_act !== undefined
          ? preserveExplicitValue(req.body.registered_under_act)
          : null,
      ngo_objective:
        ngo_objective !== undefined
          ? preserveExplicitValue(ngo_objective)
          : null,
      email: email !== undefined ? preserveExplicitValue(email) : null,
      phone: phone !== undefined ? preserveExplicitValue(phone) : null,
      website_url:
        website_url !== undefined ? preserveExplicitValue(website_url) : null,
      social_media_links: social_media_links !== undefined ? socialParam : null,
      ceo_name:
        req.body.ceo_name !== undefined
          ? preserveExplicitValue(req.body.ceo_name)
          : null,
      ceo_contact:
        req.body.ceo_contact !== undefined
          ? preserveExplicitValue(req.body.ceo_contact)
          : null,
      chairperson_name:
        req.body.chairperson_name !== undefined
          ? preserveExplicitValue(req.body.chairperson_name)
          : null,
      chairperson_contact:
        req.body.chairperson_contact !== undefined
          ? preserveExplicitValue(req.body.chairperson_contact)
          : null,
      // Address fields (saved to address_master by the DB function)
      address:
        req.body.street !== undefined ||
        req.body.address_line1 !== undefined ||
        req.body.address !== undefined
          ? preserveExplicitValue(
              req.body.street ??
                req.body.address_line1 ??
                req.body.address ??
                null,
            )
          : null,
      city: req.body.city !== undefined ? toNumOrNull(req.body.city) : null,
      state: req.body.state !== undefined ? toNumOrNull(req.body.state) : null,
      postal_code:
        req.body.postal_code !== undefined || req.body.pincode !== undefined
          ? preserveExplicitValue(
              req.body.postal_code ?? req.body.pincode ?? null,
            )
          : null,
      country:
        req.body.country !== undefined
          ? preserveExplicitValue(req.body.country)
          : null,
      address_type:
        req.body.address_type !== undefined
          ? preserveExplicitValue(req.body.address_type)
          : null,
      branch_id: branch_id !== undefined ? toNumOrNull(branch_id) : null,
      logo:
        logo !== undefined
          ? preserveExplicitValue(logo)
          : org_img !== undefined
            ? preserveExplicitValue(org_img)
            : profile_img !== undefined
              ? preserveExplicitValue(profile_img)
              : profile_image !== undefined
                ? preserveExplicitValue(profile_image)
                : null,
      updated_by: updated_by !== undefined ? toNumOrNull(updated_by) : null,
    };

    // Check if any meaningful field is provided
    const hasUpdates = Object.values(orgParams).some((v) => v !== null);
    if (!hasUpdates) {
      return res.status(HttpStatusCodes.BAD_REQUEST).json({
        success: false,
        message: "No valid fields to update",
      });
    }

    try {
      logger.info(
        {
          organizationId: numericId,
          fieldsProvided: Object.keys(orgParams).filter(
            (k) => orgParams[k as keyof typeof orgParams] !== null,
          ),
        },
        "updateOrganization: calling fn_update_organization",
      );

      // Call the database function which handles both org and address_master updates
      const updated = await executeOrganizationUpdate(numericId, orgParams);

      if (!updated) {
        return res.status(HttpStatusCodes.NOT_FOUND).json({
          success: false,
          message: "Organization not found or not updated",
        });
      }

      res.json({ success: true, data: updated });
      return;
    } catch (err: any) {
      logger.error(
        {
          err,
          organizationId: numericId,
        },
        "Error executing organization UPDATE via fn_update_organization",
      );
      throw err;
    }
  } catch (err: any) {
    logger.error({ err }, "Error in updateOrganization");
    res.status(500).json({
      success: false,
      message: err.message || "Internal server error",
      code: err.code || null,
      detail: err.detail || null,
    });
  }
};

const getSubdomainFromHost = (host: string): string | null => {
  if (!host) return null;
  const cleanHost = host.split(":")[0] || "";
  const parts = cleanHost.split(".");
  if (parts.length <= 1 || (parts.length === 2 && parts[1] === "localhost")) {
    if (parts.length === 2 && parts[1] === "localhost") {
      return parts[0] || null;
    }
    return null;
  }
  return parts[0] || null;
};

const getPublicBranding = async (req: Request, res: Response): Promise<void> => {
  try {
    const slug = (req.query.slug as string) || getSubdomainFromHost(req.headers.host || "");

    if (!slug) {
      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: { name: "NGO Management System", logo: null }
      });
      return;
    }

    const result = await pool.query(
      "SELECT * FROM public.fn_get_public_organization_branding($1)",
      [slug]
    );

    if (result.rows.length === 0) {
      res.status(HttpStatusCodes.OK).json({
        success: true,
        data: { name: "NGO Management System", logo: null }
      });
      return;
    }

    const org = result.rows[0];
    if (org.status === false) {
      res.status(HttpStatusCodes.FORBIDDEN).json({
        success: false,
        message: "Organization is suspended"
      });
      return;
    }

    res.status(HttpStatusCodes.OK).json({
      success: true,
      data: {
        name: org.name,
        logo: org.logo
      }
    });
  } catch (error: any) {
    logger.error({ error }, "Error fetching public branding");
    res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal server error"
    });
  }
};

export default {
  getOrganizations,
  getOrganizationById,
  updateOrganization,
  getPublicBranding,
};
