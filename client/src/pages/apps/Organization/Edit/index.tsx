import { FileUploader, PageBreadcrumb } from "../../../../components";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useOrganizationStore } from "@/store";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { ZodError } from "zod";
import orgEditSchema from "@/schemas/organizationSchema";

import commonAPI from "@/helpers/api/common";
import useBranchStore from "@/store/branchStore";

import {
  basicInfoFields,
  legalFields,
  contactFields,
  keyPersonFields,
} from "./fields";
import { FormField } from "./data";
import {
  IMAGE_UPLOAD,
  MAX_FIELD_LIMITS,
  ADDRESS_TYPES,
  INITIAL_FORM_DATA,
  POSTAL_CODE,
} from "../constants";

const TODAY = new Date().toISOString().split("T")[0];

const toNullable = (v: any) => (v === "" || v === undefined ? null : v);

const normalizeDate = (val: string | undefined | null): string => {
  if (!val) return "";
  try {
    const dateFormate = new Date(val);
    if (!isNaN(dateFormate.getTime()) && dateFormate.getFullYear() >= 1900) {
      const yyyy = dateFormate.getFullYear();
      const mm = String(dateFormate.getMonth() + 1).padStart(2, "0");
      const dd = String(dateFormate.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }
  } catch (_) {}
  return String(val).split("T")[0];
};

const OrganizationEdit = () => {
  const navigate = useNavigate();
  const { organization, loading, getOrganization, updateOrganization } =
    useOrganizationStore();
  const { branches, mainBranch, getMainBranch } = useBranchStore();

  const [formData, setFormData] = useState<any>(INITIAL_FORM_DATA);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [orgImgPreview, setOrgImgPreview] = useState<string>("");

  useEffect(() => {
    getOrganization();
    // Only fetch the branch data needed for the edit form.
    if (!mainBranch && !branches?.length) {
      getMainBranch();
    }
  }, [getOrganization, getMainBranch, mainBranch, branches?.length]);

  // If organization has no branch selected, default to the main branch when branches load
  useEffect(() => {
    try {
      const hasOrgBranch =
        organization &&
        (organization.branch_id || organization.branch_id === 0);
      if (!hasOrgBranch) {
        const preferred =
          mainBranch ||
          (branches && branches.length
            ? branches.find(
                (b: any) => b.is_main == true || b.is_main === "true",
              )
            : null);
        if (preferred) {
          setFormData((prev: any) => ({
            ...prev,
            branch_id: String(preferred.id),
          }));
        }
      }
    } catch (e) {
      // ignore
    }
  }, [mainBranch, branches, organization]);

  // Ensure main branch is selected visually when no branch is set
  useEffect(() => {
    if (!mainBranch) return;
    setFormData((prev: any) => {
      const current = prev?.branch_id;
      if (current && String(current).trim() !== "") return prev;
      return { ...prev, branch_id: String(mainBranch.id) };
    });
  }, [mainBranch]);

  // fetch states once
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await commonAPI.getStates();
        const raw = res?.data?.data || [];
        const deduped = Array.from(
          new Map(
            raw.map((s: any) => [s.name?.toString().trim().toLowerCase(), s]),
          ).values(),
        );
        if (mounted) setStates(deduped);
      } catch (_) {}
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // populate form when organization loads
  useEffect(() => {
    if (!organization) return;

    setFormData((prev: any) => ({
      ...prev,
      id: organization.numeric_id ?? organization.id ?? "",
      name: organization.name || "",
      ngo_type: organization.ngo_type || "",
      registration_no: organization.registration_no || "",
      registration_date: normalizeDate(organization.registration_date),
      date_of_establishment: normalizeDate(organization.date_of_establishment),
      registered_under_act: organization.registered_under_act || "",
      ngo_objective: organization.ngo_objective || organization.purpose || "",
      email: organization.email || "",
      phone: organization.phone || "",
      website_url: organization.website_url || organization.website || "",
      social_media_links: organization.social_media_links || "",
      ceo_name: organization.ceo_name || "",
      ceo_contact: organization.ceo_contact || "",
      chairperson_name: organization.chairperson_name || "",
      chairperson_contact: organization.chairperson_contact || "",
      street:
        organization.street ||
        organization.address ||
        organization.address_line1 ||
        "",
      postal_code: organization.postal_code || organization.pincode || "",
      country: organization.country || "",
      address_type: organization.address_type || "home",
      logo: organization.logo || "",
      branch_id: organization.branch_id ? String(organization.branch_id) : "",
      updated_by: 1,
    }));

    // prefer `org_img` but fallback to legacy `logo`
    const img = organization.org_img || organization.logo;
    if (img) setOrgImgPreview(img);

    // resolve state_id → load cities
    if (organization.state_id) {
      setFormData((prev: any) => ({
        ...prev,
        state_id: organization.state_id,
      }));
      commonAPI
        .getCitiesByState(organization.state_id)
        .then((res) => {
          const raw = res?.data?.data || [];
          const filtered = raw.filter(
            (c: any) =>
              c &&
              (c.name || c.city || c.city_name || c.value)?.toString().trim(),
          );
          setCities(filtered);
          if (organization.city_id) {
            setFormData((prev: any) => ({
              ...prev,
              city_id: organization.city_id,
            }));
          }
        })
        .catch(() => {});
    }
  }, [organization]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;

    if (name === "state_id") {
      const stateId = value === "" ? undefined : Number(value);
      setFormData((prev: any) => ({
        ...prev,
        state_id: stateId,
        city_id: undefined,
      }));
      if (stateId !== undefined) {
        commonAPI
          .getCitiesByState(stateId)
          .then((res) => {
            const raw = res?.data?.data || [];
            setCities(
              raw.filter(
                (c: any) =>
                  c &&
                  (c.name || c.city || c.city_name || c.value)
                    ?.toString()
                    .trim(),
              ),
            );
          })
          .catch(() => setCities([]));
      } else {
        setCities([]);
      }
      return;
    }

    if (name === "city_id") {
      const cityId = value === "" ? undefined : Number(value);
      setFormData((prev: any) => ({
        ...prev,
        city_id: cityId,
      }));
      return;
    }

    if (name === "postal_code") {
      let postal = value.replace(/\D/g, "");
      if (postal.length > POSTAL_CODE.MAX_LENGTH)
        postal = postal.slice(0, POSTAL_CODE.MAX_LENGTH);
      setFormData((prev: any) => ({ ...prev, postal_code: postal }));
      if (postal && postal.length < POSTAL_CODE.MAX_LENGTH) {
        setErrors((prev) => ({
          ...prev,
          postal_code: POSTAL_CODE.ERROR_MESSAGE,
        }));
      } else if (errors.postal_code) {
        setErrors((prev) => {
          const n = { ...prev };
          delete n.postal_code;
          return n;
        });
      }
      return;
    }

    let finalValue = value;

    if (MAX_FIELD_LIMITS[name] && finalValue.length >= MAX_FIELD_LIMITS[name]) {
      finalValue = finalValue.slice(0, MAX_FIELD_LIMITS[name]);
      setErrors((prev) => ({
        ...prev,
        [name]: `Maximum ${MAX_FIELD_LIMITS[name]} characters reached`,
      }));
    } else {
      if (errors[name]) {
        setErrors((prev) => {
          const n = { ...prev };
          delete n[name];
          return n;
        });
      }
    }

    setFormData((prev: any) => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = async () => {
    setGeneralError(null);
    setErrors({});

    try {
      const validated = orgEditSchema.parse(formData);

      const payload = {
        name: validated.name,
        ngo_type: validated.ngo_type,
        registration_no: validated.registration_no,
        registration_date: toNullable(formData.registration_date),
        date_of_establishment: toNullable(formData.date_of_establishment),
        registered_under_act: formData.registered_under_act,
        ngo_objective: formData.ngo_objective,
        email: formData.email,
        phone: formData.phone,
        website_url: formData.website_url,
        social_media_links: formData.social_media_links,
        ceo_name: formData.ceo_name,
        ceo_contact: formData.ceo_contact,
        chairperson_name: formData.chairperson_name,
        chairperson_contact: formData.chairperson_contact,
        street: formData.street,
        city: formData.city_id ?? (formData.state_id != null ? 0 : null),
        state: formData.state_id ?? null,
        postal_code: formData.postal_code,
        country: formData.country,
        address_type: formData.address_type || "home",
        branch_id: toNullable(formData.branch_id),
        updated_by: 1,
      };

      const targetId = formData.id || organization?.id || "";
      if (!targetId || String(targetId).trim() === "") {
        throw new Error("Missing organization id for update");
      }

      await updateOrganization(String(targetId), payload);
      handleSuccessResponse("Organization", "updated", null);
      navigate("/apps/organization/detail");
    } catch (error: any) {
      setGeneralError(null);
      setErrors({});

      if (error instanceof ZodError) {
        // Handle validation errors - display in UI, don't log to console
        const newErrors: Record<string, string> = {};
        error.issues.forEach((err) => {
          newErrors[err.path.join(".")] = err.message;
        });
        setErrors(newErrors);
        setGeneralError("Please fix the highlighted fields and try again.");
      } else if (error?.response?.data?.errors) {
        const newErrors: Record<string, string> = {};
        const serverErrors = error.response.data.errors;
        Object.entries(serverErrors).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            newErrors[key] = value.join(" ");
          } else if (typeof value === "string") {
            newErrors[key] = value;
          }
        });
        setErrors(newErrors);
        setGeneralError(
          error.response.data.message ||
            "Please fix the highlighted fields and try again.",
        );
      } else {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          "Failed to update organization";
        setGeneralError(message);
        if (typeof window !== "undefined") {
          window.alert(message);
        }
        handleErrorResponse("Organization", "update", error);
      }
    }
  };

  const SectionHeader = ({ title, icon }: { title: string; icon: string }) => (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
      <i className={`${icon} text-primary text-lg`}></i>
      <h6 className="font-semibold text-gray-800 dark:text-gray-200">
        {title}
      </h6>
    </div>
  );

  return (
    <>
      <PageBreadcrumb
        name="Edit Organization"
        title="Edit Organization"
        breadCrumbItems={[
          organization?.name || "NGO Management System",
          "Organization",
          "Edit",
        ]}
      />

      <div className="space-y-6 pb-10">
        {/* ─── Card 1: Basic Information & Mission ───────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <SectionHeader
            title="Basic Information & Mission"
            icon="mgc_building_2_line"
          />

          {/* Compact Logo Upload Row */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50/80 dark:bg-gray-750/70 border border-gray-200/60 dark:border-gray-700">
            <div className="w-16 h-16 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              {orgImgPreview || organization?.logo ? (
                <img
                  src={orgImgPreview || organization?.logo}
                  alt="Logo"
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <i className="mgc_building_2_line text-3xl text-primary"></i>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200">Organization Logo</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">PNG, JPG, WEBP (recommended approx. {IMAGE_UPLOAD.REQUIRED_WIDTH}x{IMAGE_UPLOAD.REQUIRED_HEIGHT}px)</p>
              <div className="mt-2 flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg cursor-pointer transition">
                  <i className="mgc_upload_2_line text-sm"></i>
                  <span>{orgImgPreview || organization?.logo ? "Change Logo" : "Upload Logo"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      if (!file.type.startsWith("image/")) {
                        handleErrorResponse(
                          "Organization Logo",
                          "upload",
                          "Only image files are allowed.",
                        );
                        return;
                      }

                      const recordId =
                        Number(
                          organization?.numeric_id ??
                            organization?.id ??
                            organization?.raw?.id ??
                            formData.id,
                        ) || 0;

                      if (!recordId || recordId <= 0) {
                        handleErrorResponse(
                          "Organization Logo",
                          "upload",
                          "Please save organization before uploading a logo.",
                        );
                        return;
                      }

                      try {
                        const dataUrl = await new Promise<string>(
                          (resolve, reject) => {
                            const reader = new FileReader();
                            reader.onload = () => resolve(reader.result as string);
                            reader.onerror = reject;
                            reader.readAsDataURL(file);
                          },
                        );

                        const img = new Image();
                        img.src = dataUrl;
                        await new Promise((resolve, reject) => {
                          img.onload = resolve;
                          img.onerror = reject;
                        });

                        const isWidthValid =
                          Math.abs(img.width - IMAGE_UPLOAD.REQUIRED_WIDTH) <=
                          IMAGE_UPLOAD.TOLERANCE_WIDTH;
                        const isHeightValid =
                          Math.abs(img.height - IMAGE_UPLOAD.REQUIRED_HEIGHT) <=
                          IMAGE_UPLOAD.TOLERANCE_HEIGHT;

                        if (!isWidthValid || !isHeightValid) {
                          handleErrorResponse(
                            "Organization Logo",
                            "upload",
                            `Image dimensions should be near ${IMAGE_UPLOAD.REQUIRED_WIDTH}x${IMAGE_UPLOAD.REQUIRED_HEIGHT} pixels. The uploaded image is ${img.width}x${img.height} pixels.`,
                          );
                          return;
                        }

                        const payload = {
                          tableName: "organizations",
                          columnName: "logo",
                          recordId: Number(recordId),
                          filename: file.name,
                          content: dataUrl,
                        };

                        const uploadResp = await commonAPI.uploadBase64ToDb(payload);
                        if (uploadResp?.data?.data?.logo) {
                          setOrgImgPreview(uploadResp.data.data.logo);
                        }
                      } catch (err) {
                        console.error("Logo upload failed:", err);
                      } finally {
                        try {
                          await getOrganization();
                        } catch (_) {}
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {basicInfoFields
              .filter((f) => f.key !== "ngo_objective")
              .map((field) => (
                <FormField
                  key={field.key}
                  field={field}
                  value={formData[field.key] ?? ""}
                  onChange={handleChange}
                  error={errors[field.key]}
                />
              ))}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              NGO Objective / Mission
            </label>
            <textarea
              name="ngo_objective"
              className={`form-input w-full text-sm leading-relaxed ${errors.ngo_objective ? "border-red-500 focus:ring-red-500 focus:border-red-500" : ""}`}
              rows={4}
              value={formData.ngo_objective || ""}
              onChange={handleChange}
              placeholder="Enter NGO mission and core objectives..."
            />
            {errors.ngo_objective && (
              <p className="mt-1 text-xs text-red-500">
                {errors.ngo_objective}
              </p>
            )}
          </div>
        </div>

        {/* ─── Card 2: Legal & Statutory Compliance ──────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <SectionHeader
            title="Legal & Compliance"
            icon="mgc_certificate_line"
          />
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {legalFields.map((field) => (
              <FormField
                key={field.key}
                field={field}
                value={formData[field.key] ?? ""}
                onChange={handleChange}
                error={errors[field.key]}
              />
            ))}
          </div>
        </div>

        {/* ─── Card 3: Contact & Digital Presence ────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <SectionHeader title="Contact & Digital Presence" icon="mgc_mail_line" />
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {contactFields.map((field) => (
              <FormField
                key={field.key}
                field={field}
                value={formData[field.key] ?? ""}
                onChange={handleChange}
                error={errors[field.key]}
              />
            ))}
          </div>
        </div>

        {/* ─── Card 4: Registered Office Location ────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <SectionHeader title="Location & Registered Address" icon="mgc_location_line" />
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                Full Street Address
              </label>
              <textarea
                name="street"
                className={`form-input w-full ${errors.street ? "border-red-500 focus:ring-red-500 focus:border-red-500" : ""}`}
                rows={2}
                value={formData.street || ""}
                onChange={handleChange}
                placeholder="Full street address..."
              />
              {errors.street && (
                <p className="mt-1 text-xs text-red-500">{errors.street}</p>
              )}
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  State
                </label>
                <select
                  name="state_id"
                  className={`form-input w-full ${errors.state_id ? "border-red-500 focus:ring-red-500 focus:border-red-500" : ""}`}
                  value={
                    formData.state_id != null ? String(formData.state_id) : ""
                  }
                  onChange={handleChange}
                >
                  <option value="">Select State</option>
                  {states.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {errors.state_id && (
                  <p className="mt-1 text-xs text-red-500">{errors.state_id}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  City
                </label>
                <select
                  name="city_id"
                  className={`form-input w-full ${errors.city_id ? "border-red-500 focus:ring-red-500 focus:border-red-500" : ""}`}
                  value={
                    formData.city_id != null ? String(formData.city_id) : ""
                  }
                  onChange={handleChange}
                >
                  <option value="">Select City</option>
                  {cities.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name || c.city || c.city_name || c.value}
                    </option>
                  ))}
                </select>
                {errors.city_id && (
                  <p className="mt-1 text-xs text-red-500">{errors.city_id}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Postal Code
                </label>
                <input
                  name="postal_code"
                  className={`form-input w-full ${errors.postal_code ? "border-red-500 focus:ring-red-500 focus:border-red-500" : ""}`}
                  value={formData.postal_code || ""}
                  onChange={handleChange}
                  placeholder="6-digit PIN code"
                  maxLength={6}
                />
                {errors.postal_code && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.postal_code}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Country
                </label>
                <input
                  name="country"
                  className="form-input w-full"
                  value={formData.country || ""}
                  onChange={handleChange}
                  placeholder="Country"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                  Address Type
                </label>
                <select
                  name="address_type"
                  className="form-input w-full"
                  value={formData.address_type || "home"}
                  onChange={handleChange}
                >
                  {ADDRESS_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Card 5: Leadership & Key Persons ──────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <SectionHeader title="Leadership & Governance" icon="mgc_user_star_line" />
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {keyPersonFields.map((field) => (
              <FormField
                key={field.key}
                field={field}
                value={formData[field.key] ?? ""}
                onChange={handleChange}
                error={errors[field.key]}
              />
            ))}
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Primary Headquarters Branch
            </label>
            {mainBranch ? (
              <input
                type="text"
                readOnly
                className="form-input w-full bg-gray-50 dark:bg-gray-750 cursor-not-allowed"
                value={`${mainBranch.name} (Main Branch)`}
              />
            ) : (
              <select name="branch_id" className="form-input w-full" disabled>
                <option value="">No Main Branch Configured</option>
              </select>
            )}
          </div>
        </div>

        {/* ─── Action Buttons ────────────────────────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6">
          {generalError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
              {generalError}
            </div>
          )}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate("/apps/organization/detail")}
              className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60"
            >
              {loading ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrganizationEdit;
