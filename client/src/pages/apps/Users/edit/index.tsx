import { PageBreadcrumb } from "../../../../components";
import React, { useState, useEffect } from "react";
import { useUserStore } from "@/store";
import { useRoleStore } from "@/store";
import { useBranchStore } from "@/store";
import { useDepartmentStore } from "@/store";
import { useAuthorization } from "@/hooks/useAuthorization";
import { useNavigate, useParams } from "react-router-dom";
import commonAPI from "@/helpers/api/common";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { updateUserSchema } from "../../../../schemas/userSchema.ts";
import { ZodError } from "zod";
import ImageUploader from "@/components/ImageUploader";
import { UserFormDataEit } from "@/interface/userInterface";

const UserEdit: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthorization();
  const {
    users,
    loading: userLoading,
    fetchUsers,
    updateUser,
    fetchUserById,
    selectedUser,
    setSelectedUser,
  } = useUserStore();
  const { roles, fetchRoles } = useRoleStore();
  const { branches, getBranches } = useBranchStore();
  const { departments, fetchDepartments } = useDepartmentStore();

  const [formData, setFormData] = useState<UserFormDataEit>({
    id: undefined,
    name: "",
    email: "",
    phone: "",
    role_id: undefined,
    branch_id: undefined,
    department_id: undefined,
    organization_id: currentUser?.organization_id,
    street: "",
    city: "",
    state: "",
    state_id: undefined,
    city_id: undefined,
    postal_code: "",
    country: "",
    address_type: "home",
  });

  const [errors, setErrors] = useState<Record<string, string | string[]>>({});
  const [formValid, setFormValid] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [states, setStates] = useState<Array<any>>([]);
  const [cities, setCities] = useState<Array<any>>([]);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      // Clear stale selectedUser before loading new one
      setSelectedUser(null);
      fetchRoles(true, isSuperAdminMode);
      getBranches(true);
      fetchDepartments(true);

      if (id) {
        try {
          await fetchUserById(Number(id), true);
        } catch (e) {
          // ignore
        }
      }

      try {
        const res = await commonAPI.getStates();
        if (mounted && res?.data?.data) {
          const raw = res.data.data || [];
          const dedupedByName = Array.from(
            new Map(
              raw.map((s: any) => [s.name?.toString().trim().toLowerCase(), s]),
            ).values(),
          );
          setStates(dedupedByName);
        }
      } catch (err) {
        // ignore
      }
    };

    loadData();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Populate form when selectedUser, users list, or states change
  useEffect(() => {
    const populate = async () => {
      const sourceUser: any =
        selectedUser ||
        (id ? users.find((u) => String(u.id) === String(id)) : null);
      if (!sourceUser) return;

      const user = sourceUser;

      // If the user record has no user_id, request a server-generated candidate
      if (!user.user_id) {
        try {
          const resp = await commonAPI.getNextUserId();
          if (resp?.data?.success && resp.data.data?.user_id) {
            setFormData((prev) => ({
              ...prev,
              user_id: String(resp.data.data.user_id),
            }));
          }
        } catch (e) {
          // ignore
        }
      }

      const deptId = user.department_id
        ? Number(user.department_id)
        : undefined;

      const resolvedRoleId = user.role_id
        ? Number(user.role_id)
        : user.role && typeof user.role === "object" && user.role.id
          ? Number(user.role.id)
          : user.role && typeof user.role === "string"
            ? Number(user.role)
            : undefined;

      const resolvedBranchId = user.branch_id
        ? Number(user.branch_id)
        : user.branch && typeof user.branch === "object" && user.branch.id
          ? Number(user.branch.id)
          : undefined;

      const resolvedDepartmentId = deptId;

      setFormData((prev) => ({
        ...prev,
        user_id: user.user_id ? String(user.user_id) : prev.user_id,
        id: user.id,
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        role_id: resolvedRoleId,
        branch_id: resolvedBranchId,
        department_id: resolvedDepartmentId,
        organization_id: isSuperAdminMode ? null : user.organization_id,
        street: user.address_line1 || user.street || user.address || "",
        postal_code: user.postal_code || user.pincode || "",
        country: user.country || "",
        address_type: user.address_type || "home",
        state_id: user.state_id ? Number(user.state_id) : undefined,
        city_id: user.city_id ? Number(user.city_id) : undefined,
        state: user.state || "",
        city: user.city || "",
      }));

      if (user.profile_img) setProfilePreview(user.profile_img);

      // If server returned a state_id, fetch cities for it and select the city
      if (user.state_id) {
        try {
          const resp = await commonAPI.getCitiesByState(user.state_id);
          const raw = resp?.data?.data || [];
          const filtered = raw.filter(
            (c: any) =>
              c &&
              (c.name || c.city || c.city_name || c.value) &&
              (c.name || c.city || c.city_name || c.value).toString().trim() !==
                "",
          );
          setCities(filtered);
          if (user.city_id) {
            const matchedCity = filtered.find(
              (c: any) => String(c.id) === String(user.city_id),
            );
            if (matchedCity) {
              setFormData((prev) => ({
                ...prev,
                city_id: matchedCity.id,
                city: matchedCity.name || matchedCity.city || "",
              }));
            }
          }
        } catch (e) {
          // ignore
        }
      }

      // Map state name from states if available
      if (user.state_id && states.length > 0) {
        const matchedState = states.find(
          (s: any) => String(s.id) === String(user.state_id),
        );
        if (matchedState)
          setFormData((prev) => ({ ...prev, state: matchedState.name }));
      }
    };

    populate();
  }, [id, users, selectedUser, states]);

  useEffect(() => {
    try {
      updateUserSchema.parse(formData as any);
      setFormValid(true);
    } catch (error) {
      setFormValid(false);
    }
  }, [formData]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;

    // handle selects for ids
    if (name === "state_id") {
      const stateId = parseInt(value) || undefined;
      const selected = states.find((s) => s.id === stateId);
      const next = {
        ...formData,
        state_id: stateId,
        state: selected ? selected.name : "",
        // reset city when state changes
        city_id: undefined,
        city: "",
      };
      setFormData(next);
      // validate live
      try {
        const parsed = updateUserSchema.safeParse(next);
        if (parsed.success) {
          setErrors({});
          setFormValid(true);
        } else {
          const newErrors: Record<string, string[]> = {};
          parsed.error.issues.forEach((err: any) => {
            const path = err.path.join(".");
            const message: string = err.message || "";
            const add = (k: string, m: string) => {
              if (!newErrors[k]) newErrors[k] = [];
              newErrors[k].push(m);
            };
            if (!path || path === "") {
              if (message.includes("City is required")) {
                add("city_id", message);
                add("city", message);
              } else if (message.includes("Postal code is required")) {
                add("postal_code", message);
              } else {
                add("", message);
              }
            } else {
              add(path, message);
              if (path === "city_id") add("city", message);
              if (path === "state_id") add("state", message);
            }
          });
          setErrors(newErrors as any);
          setFormValid(false);
        }
      } catch (e) {
        setFormValid(false);
      }

      // fetch cities for this state
      if (stateId) {
        commonAPI
          .getCitiesByState(stateId)
          .then(async (res) => {
            const raw = res?.data?.data || [];
            // filter out entries with empty/blank names
            const filtered = raw.filter(
              (c: any) =>
                c &&
                (c.name || c.city || c.city_name || c.value) &&
                (c.name || c.city || c.city_name || c.value)
                  .toString()
                  .trim() !== "",
            );
            if (filtered.length > 0) {
              setCities(filtered);
            } else {
              try {
                const sc = await commonAPI.getStateCities();
                const statesData = sc?.data?.data?.states || [];
                const matchedState = statesData.find(
                  (s: any) => s.id === stateId || s.id === Number(stateId),
                );
                const fallbackCities = (matchedState?.cities || []).filter(
                  (c: any) =>
                    c &&
                    (c.name || c.city || c.city_name || c.value) &&
                    (c.name || c.city || c.city_name || c.value)
                      .toString()
                      .trim() !== "",
                );
                setCities(fallbackCities);
              } catch (e) {
                console.error("Fallback getStateCities failed", e);
                setCities([]);
              }
            }
          })
          .catch((err) => {
            console.error("Failed to fetch cities for state", stateId, err);
            setCities([]);
          });
      } else {
        setCities([]);
      }

      return;
    }

    if (name === "city_id") {
      const cityId = parseInt(value) || undefined;
      const selectedCity = cities.find((c) => c.id === cityId);
      const cityName = selectedCity
        ? selectedCity.name ||
          selectedCity.city ||
          selectedCity.city_name ||
          selectedCity.value ||
          ""
        : "";
      const next = { ...formData, city_id: cityId, city: cityName };
      setFormData(next);
      try {
        const parsed = updateUserSchema.safeParse(next);
        if (parsed.success) {
          setErrors({});
          setFormValid(true);
        } else {
          const newErrors: Record<string, string[]> = {};
          parsed.error.issues.forEach((err: any) => {
            const path = err.path.join(".");
            const message: string = err.message || "";
            const add = (k: string, m: string) => {
              if (!newErrors[k]) newErrors[k] = [];
              newErrors[k].push(m);
            };
            if (!path || path === "") {
              if (message.includes("City is required")) {
                add("city_id", message);
                add("city", message);
              } else if (message.includes("Postal code is required")) {
                add("postal_code", message);
              } else {
                add("", message);
              }
            } else {
              add(path, message);
              if (path === "city_id") add("city", message);
              if (path === "state_id") add("state", message);
            }
          });
          setErrors(newErrors as any);
          setFormValid(false);
        }
      } catch (e) {
        setFormValid(false);
      }

      return;
    }

    const next = {
      ...formData,
      [name]:
        name === "role_id" || name === "branch_id" || name === "department_id"
          ? parseInt(value) || undefined
          : value,
    };
    // Trim strings to remove pre/post spaces except `name` to allow typing spaces
    Object.keys(next).forEach((k) => {
      const v = (next as any)[k];
      if (typeof v === "string" && k !== "name" && k !== "street") (next as any)[k] = v.trim();
    });
    setFormData(next);
    validateForm(next);
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = (data: any) => {
    try {
      const parsed = updateUserSchema.safeParse(data);
      if (parsed.success) {
        setErrors({});
        setFormValid(true);
        return true;
      } else {
        const newErrors: Record<string, string[]> = {};
        parsed.error.issues.forEach((err: any) => {
          const path = err.path.join(".");
          const message: string = err.message || "";
          const add = (k: string, m: string) => {
            if (!newErrors[k]) newErrors[k] = [];
            newErrors[k].push(m);
          };
          if (!path || path === "") {
            if (message.includes("City is required")) {
              add("city_id", message);
              add("city", message);
            } else if (message.includes("Postal code is required")) {
              add("postal_code", message);
            } else if (message.includes("Country is required")) {
              add("country", message);
            } else {
              add("", message);
            }
          } else {
            add(path, message);
            if (path === "city_id") add("city", message);
            if (path === "state_id") add("state", message);
            if (path === "country") add("country", message);
          }
        });
        setErrors(newErrors as any);
        setFormValid(false);
        return false;
      }
    } catch (e) {
      setFormValid(false);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setShowErrors(false);
      // Validate using Zod schema
      setErrors({});
      const validatedData = updateUserSchema.parse(formData as any);

      const payload = {
        name: validatedData.name,
        email: validatedData.email ?? formData.email,
        phone: formData.phone || null,
        role_id: validatedData.role_id,
        branch_id: validatedData.branch_id,
        department_id: validatedData.department_id,
        street: formData.street || null,
        city_id: validatedData.city_id,
        city: validatedData.city,
        state_id: validatedData.state_id,
        state: validatedData.state,
        postal_code: formData.postal_code || null,
        country: validatedData.country,
        address_type: validatedData.address_type,
        updated_by: currentUser?.id,
      };
      const resp = await updateUser(formData.id!, payload);
      handleSuccessResponse("User", "updated", null);
      navigate(isSuperAdminMode ? "/admin/users" : "/management/users");
    } catch (error) {
      setShowErrors(true);
      if (error instanceof ZodError) {
        // Extract validation errors and set in state (arrays)
        const newErrors: Record<string, string[]> = {};
        error.issues.forEach((err: any) => {
          const path = err.path.join(".");
          const message: string = err.message || "";
          const add = (k: string, m: string) => {
            if (!newErrors[k]) newErrors[k] = [];
            newErrors[k].push(m);
          };

          if (!path || path === "") {
            if (message.includes("City is required")) {
              add("city_id", message);
              add("city", message);
            } else if (message.includes("Postal code is required")) {
              add("postal_code", message);
            } else {
              add("", message);
            }
          } else {
            add(path, message);
            if (path === "city_id") add("city", message);
            if (path === "state_id") add("state", message);
          }
        });
        setErrors(newErrors);
      } else {
        // Handle server-side validation errors
        const axiosErr = error as any;
        if (axiosErr?.response?.data?.errors) {
          setErrors(axiosErr.response.data.errors);
        } else {
          handleErrorResponse("User", "update", error);
        }
      }
    }
  };

  const handleCancel = () => {
    navigate(isSuperAdminMode ? "/admin/users" : "/management/users");
  };

  const renderFieldErrors = (key: string) => {
    if (!showErrors) return null;
    // Collect messages for exact key and dotted variants like 'address.city' or 'address.city_id'
    const collect = (k: string) => {
      const val = errors[k];
      if (!val) return [] as string[];
      return Array.isArray(val) ? val.slice() : [String(val)];
    };

    let msgs: string[] = [];
    msgs = msgs.concat(collect(key));
    Object.keys(errors).forEach((k) => {
      if (k === key) return;
      if (
        k.endsWith(`.${key}`) ||
        k.startsWith(`${key}.`) ||
        k.includes(`.${key}.`)
      ) {
        msgs = msgs.concat(collect(k));
      }
    });

    // dedupe
    msgs = Array.from(new Set(msgs));
    if (msgs.length === 0) return null;
    return <p className="mt-1 text-sm text-red-500">{msgs[0]}</p>;
  };

  const inputCls = (field: string) =>
    `form-input w-full ${
      showErrors && errors[field]
        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
        : ""
    }`;

  const selectCls = (field: string) =>
    `form-select w-full ${
      showErrors && errors[field]
        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
        : ""
    }`;

  return (
    <>
      <PageBreadcrumb
        name="Edit User"
        title="Edit User"
        breadCrumbItems={["User Management", "Edit User"]}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-6 pb-10">
        {/* ─── 1. User Profile & Personal Info ───────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_user_star_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Personal Information & Identity
            </h6>
          </div>

          {/* Profile Photo Row */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-gray-50/80 dark:bg-gray-750/70 border border-gray-200/60 dark:border-gray-700">
            <div className="w-16 h-16 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              {profilePreview ? (
                <img
                  src={profilePreview}
                  alt="Profile"
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <i className="mgc_user_3_line text-3xl text-gray-400"></i>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200">Profile Photo</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">JPG, PNG or WEBP (Max 5MB)</p>
              <div className="mt-2 flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 rounded-lg cursor-pointer transition">
                  <i className="mgc_upload_2_line text-sm"></i>
                  <span>{profilePreview ? "Change Photo" : "Upload Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setProfileFile(file);
                      const reader = new FileReader();
                      reader.onload = () => setProfilePreview(reader.result as string);
                      reader.readAsDataURL(file);

                      const userId = formData.id ?? (id ? Number(id) : null);
                      if (!userId) return;
                      try {
                        const toDataUrl = (f: File) =>
                          new Promise<string>((resolve, reject) => {
                            const r = new FileReader();
                            r.onload = () => resolve(r.result as string);
                            r.onerror = reject;
                            r.readAsDataURL(f);
                          });
                        const dataUrl = await toDataUrl(file);
                        const payload = {
                          tableName: "users",
                          columnName: "profile_img",
                          recordId: Number(userId),
                          filename: file.name,
                          content: dataUrl,
                        };
                        const uploadResp = await commonAPI.uploadBase64ToDb(payload);
                        if (uploadResp?.data?.data?.profile_img) {
                          setProfilePreview(uploadResp.data.data.profile_img);
                        }
                      } catch (err) {
                        console.error("Profile upload failed:", err);
                      }
                    }}
                  />
                </label>
                {profilePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileFile(null);
                      setProfilePreview("");
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 rounded-lg transition"
                  >
                    <i className="mgc_delete_2_line text-sm"></i>
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* User ID */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                User ID
              </label>
              <input
                type="text"
                name="user_id"
                value={formData.user_id ? `USR-${String(formData.user_id)}` : ""}
                disabled
                className="form-input w-full bg-gray-50 dark:bg-gray-900/50 font-mono text-primary font-bold cursor-not-allowed opacity-90"
                placeholder="Auto generated"
              />
            </div>

            {/* User Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={inputCls("name")}
                placeholder="Enter user name"
              />
              {renderFieldErrors("name")}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={inputCls("email")}
                placeholder="john.doe@example.com"
              />
              {renderFieldErrors("email")}
            </div>

            {/* Phone */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone || ""}
                onChange={handleChange}
                className={inputCls("phone")}
                placeholder="e.g. +91 98765 43210"
              />
              {renderFieldErrors("phone")}
            </div>
          </div>
        </div>

        {/* ─── 2. Role & Organizational Hierarchy ───────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_safe_shield_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Role & Organization Assignment
            </h6>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Role */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Assigned Role <span className="text-red-500">*</span>
              </label>
              <select
                name="role_id"
                value={
                  formData.role_id !== undefined && formData.role_id !== null
                    ? String(formData.role_id)
                    : ""
                }
                onChange={handleChange}
                disabled
                className="form-select w-full opacity-70 cursor-not-allowed bg-gray-50 dark:bg-gray-900/50"
              >
                <option value="">Select a role</option>
                {roles
                  .filter((role) => role.name.trim().toLowerCase() !== "volunteer")
                  .map((role) => (
                    <option key={role.id} value={String(role.id)}>
                      {role.name}
                    </option>
                  ))}
              </select>
              {renderFieldErrors("role_id")}
            </div>

            {/* Branch */}
            {!isSuperAdminMode && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Assigned Branch <span className="text-red-500">*</span>
                </label>
                <select
                  name="branch_id"
                  value={
                    formData.branch_id !== undefined && formData.branch_id !== null
                      ? String(formData.branch_id)
                      : ""
                  }
                  onChange={handleChange}
                  className={selectCls("branch_id")}
                >
                  <option value="">Select a branch</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={String(branch.id)}>
                      {branch.name}
                    </option>
                  ))}
                </select>
                {renderFieldErrors("branch_id")}
              </div>
            )}

            {/* Department */}
            {!isSuperAdminMode && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Department <span className="text-red-500">*</span>
                </label>
                <select
                  name="department_id"
                  value={
                    formData.department_id !== undefined &&
                    formData.department_id !== null
                      ? String(formData.department_id)
                      : ""
                  }
                  onChange={handleChange}
                  className={selectCls("department_id")}
                >
                  <option value="">Select a department</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={String(dept.id)}>
                      {dept.name}
                    </option>
                  ))}
                </select>
                {renderFieldErrors("department_id")}
              </div>
            )}
          </div>
        </div>

        {/* ─── 3. Address & Location Details ─────────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <i className="mgc_map_pin_line text-primary text-lg"></i>
            <h6 className="font-bold text-sm uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Address & Location Details
            </h6>
          </div>

          <div className="space-y-5">
            {/* Street Address */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                name="street"
                value={formData.street || ""}
                onChange={handleChange}
                className="form-input w-full"
                placeholder="House / Flat No., Building Name, Street"
              />
              {renderFieldErrors("street")}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
              {/* Country */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Country
                </label>
                <select
                  name="country"
                  value={formData.country || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    const next = {
                      ...formData,
                      country: val,
                      ...(val !== "India" ? { state_id: undefined, state: "", city_id: undefined, city: "" } : {}),
                    };
                    setFormData(next);
                    if (val !== "India") setCities([]);
                    validateForm(next);
                  }}
                  className="form-select w-full"
                >
                  <option value="">Select country</option>
                  <option value="India">India</option>
                  <option value="Other">Other</option>
                </select>
                {renderFieldErrors("country")}
              </div>

              {/* State */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  State
                </label>
                <select
                  name="state_id"
                  value={
                    formData.state_id !== undefined && formData.state_id !== null
                      ? String(formData.state_id)
                      : ""
                  }
                  onChange={handleChange}
                  disabled={formData.country !== "India"}
                  className={`form-select w-full ${formData.country !== "India" ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  <option value="">Select a state</option>
                  {states.map((s: any) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {renderFieldErrors("state_id")}
              </div>

              {/* City */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  City
                </label>
                <select
                  name="city_id"
                  value={
                    formData.city_id !== undefined && formData.city_id !== null
                      ? String(formData.city_id)
                      : ""
                  }
                  onChange={handleChange}
                  disabled={formData.country !== "India"}
                  className={`form-select w-full ${formData.country !== "India" ? "opacity-50 cursor-not-allowed" : ""}`}
                >
                  <option value="">Select a city</option>
                  {cities.length === 0 && (
                    <option value="" disabled>
                      No cities available
                    </option>
                  )}
                  {cities.map((c: any) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name || c.city || c.id}
                    </option>
                  ))}
                </select>
                {renderFieldErrors("city_id")}
              </div>

              {/* Postal Code */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Postal Code
                </label>
                <input
                  type="text"
                  name="postal_code"
                  value={formData.postal_code || ""}
                  onChange={handleChange}
                  className="form-input w-full"
                  placeholder="PIN / ZIP code"
                />
                {renderFieldErrors("postal_code")}
              </div>

              {/* Address Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                  Address Type
                </label>
                <select
                  name="address_type"
                  value={formData.address_type || "home"}
                  onChange={handleChange}
                  className="form-select w-full"
                >
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
                {renderFieldErrors("address_type")}
              </div>
            </div>
          </div>
        </div>

        {/* ─── Action Buttons Bar ──────────────────────────────────────────── */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={userLoading}
              className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
            >
              {userLoading && (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              )}
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

export default UserEdit;
