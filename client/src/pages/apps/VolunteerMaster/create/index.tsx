import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "@/components";
import { useVolunteerMasterStore } from "@/store/volunteerMasterStore";
import { handleSuccessResponse, handleErrorResponse } from "@/utils/swalAlert";
import { getDynamicConfigs, TYPE_CONFIG } from "../index";

const blockNonAlpha = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key.length === 1 && !/^[a-zA-Z0-9 -]$/.test(e.key) && !e.ctrlKey && !e.metaKey)
    e.preventDefault();
};

const sanitizeAlpha = (val: string) => val.replace(/[^a-zA-Z0-9 -]/g, "");
const sanitizeSlug = (val: string) => val.replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase();

const VolunteerMasterAdd = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const typeParam = searchParams.get("type");

  const {
    volunteerMasters,
    fetchAllVolunteerMaster,
    addVolunteerMaster,
    updateVolunteerMaster,
  } = useVolunteerMasterStore();

  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  
  // Custom category fields
  const [masterType, setMasterType] = useState<string>(typeParam || TYPE_CONFIG[0].key);
  const [customMasterName, setCustomMasterName] = useState("");

  const [nameError, setNameError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (volunteerMasters.length === 0) {
        setLoading(true);
        await fetchAllVolunteerMaster();
        setLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (typeParam && !id) {
      setMasterType(typeParam);
    }
  }, [typeParam, id]);

  useEffect(() => {
    if (id && volunteerMasters.length > 0) {
      const existing = volunteerMasters.find((m) => m.id === Number(id));
      if (existing) {
        setName(existing.name);
        setIsActive(existing.is_active);
        setMasterType(existing.master_type);
      }
    }
  }, [id, volunteerMasters]);

  const handleNameChange = (val: string) => {
    const clean = sanitizeAlpha(val);
    setName(clean);
    setNameError(clean.trim() ? "" : "Option Name is required");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalMasterType = masterType;
    let finalName = name.trim();

    if (masterType === "custom" && !id) {
      if (!customMasterName.trim()) {
        setNameError("Main Category Name is required");
        return;
      }
      if (!finalName) {
        setNameError("Option Name is required");
        return;
      }
      finalMasterType = sanitizeSlug(customMasterName.trim());
    } else {
      if (!finalName) {
        setNameError("Option Name is required");
        return;
      }
    }

    setSaving(true);
    try {
      if (id) {
        await updateVolunteerMaster({
          id: Number(id),
          master_type: finalMasterType,
          name: finalName,
          is_active: isActive,
        });
        await handleSuccessResponse("Volunteer Master", "updated", null);
        navigate(`/apps/volunteer-master?type=${encodeURIComponent(finalMasterType)}`);
      } else {
        await addVolunteerMaster({
          master_type: finalMasterType,
          name: finalName,
          is_active: isActive,
        });
        await handleSuccessResponse("Volunteer Master", "created", null);
        navigate(`/apps/volunteer-master?type=${encodeURIComponent(finalMasterType)}`);
      }
    } catch (error) {
      handleErrorResponse("Volunteer Master", id ? "update" : "add", error);
      setSaving(false);
    }
  };

  const allConfigs = getDynamicConfigs(volunteerMasters || []);
  let selectedConfig = allConfigs.find((c) => c.key === masterType);
  if (masterType === "custom") {
    selectedConfig = {
      key: "custom",
      label: customMasterName || "New Custom Category",
      badge: "Custom",
      border: "border-gray-500",
      badgeBg: "bg-gray-100 text-gray-700",
      hoverBg: ""
    } as any;
  }

  return (
    <>
      <PageBreadcrumb
        title={id ? "Edit Master Option" : "Add Master Option"}
        name={id ? "Edit Master Option" : "Add Master Option"}
        breadCrumbItems={["Apps", "Volunteer Master", id ? "Edit" : "Add"]}
      />

      <div className="mt-6">
        {/* Form Container */}
        <div className="card shadow-sm w-full">
            <div className="border-b border-gray-200 dark:border-gray-700 px-6 py-5 flex items-center justify-between">
              <h5 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                {id ? "Edit Option Details" : "New Option Details"}
              </h5>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center p-20 h-[300px]">
                <Preloader />
              </div>
            ) : (
              <form onSubmit={handleSave} className="p-6">
                <div className="space-y-6">
                  
                  {/* Category Field */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                      Category Type <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={masterType}
                        onChange={(e) => setMasterType(e.target.value)}
                        className="form-select w-full rounded-lg border-gray-300 dark:border-gray-700 focus:border-primary focus:ring-primary pl-4 py-2.5 bg-gray-50 dark:bg-slate-800"
                        disabled={!!id}
                      >
                        {allConfigs.map((config: any) => (
                          <option key={config.key} value={config.key}>
                            {config.label}
                          </option>
                        ))}
                        {!id && (
                          <option value="custom">+ Create New Custom Category</option>
                        )}
                      </select>
                      {!!id && (
                        <div className="absolute right-10 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                          (Locked)
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Custom Category Input */}
                  {masterType === "custom" && !id && (
                    <div className="animate-fade-in-up bg-primary/5 p-4 rounded-xl border border-primary/20">
                      <label className="mb-2 block text-sm font-semibold text-primary dark:text-primary-300">
                        New Category Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={customMasterName}
                        onChange={(e) => setCustomMasterName(e.target.value)}
                        className="form-input w-full rounded-lg border-primary/30 focus:border-primary focus:ring-primary bg-white dark:bg-slate-900 px-4 py-2.5"
                        placeholder="e.g. Special Skills, Certifications, Shift Types..."
                      />
                      <p className="text-xs text-slate-500 mt-2">
                        This will create a new Main Category grouping on the listing page.
                      </p>
                    </div>
                  )}

                  {/* Option Name Field */}
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                      {masterType === "custom" && !id ? "First Option Name" : "Option Name"}{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onKeyDown={blockNonAlpha}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className={`form-input w-full rounded-lg px-4 py-2.5 transition-colors ${
                        nameError 
                          ? "border-red-500 focus:border-red-500 focus:ring-red-500" 
                          : "border-gray-300 dark:border-gray-700 focus:border-primary focus:ring-primary bg-white dark:bg-slate-900"
                      }`}
                      placeholder={
                        masterType === "custom" 
                          ? "e.g. First sub-option under this category..."
                          : "e.g. Option name..."
                      }
                    />
                    {nameError && (
                      <p className="mt-2 text-sm text-red-500 flex items-center">
                        <i className="mgc_close_circle_line mr-1" /> {nameError}
                      </p>
                    )}
                  </div>

                  {/* Active Toggle Field */}
                  <div>
                    <label className="mb-3 block text-sm font-medium text-slate-700 dark:text-slate-300">
                      Status
                    </label>
                    <div className="flex items-center">
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={(e) => setIsActive(e.target.checked)}
                          className="peer sr-only"
                        />
                        <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 dark:border-gray-600 dark:bg-gray-700 dark:peer-focus:ring-primary/80"></div>
                        <span className="ms-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                          {isActive ? "Active (Visible to users)" : "Inactive (Hidden)"}
                        </span>
                      </label>
                    </div>
                  </div>

                </div>

                <div className="mt-10 flex items-center justify-end gap-3 border-t border-gray-200 dark:border-gray-700 pt-5">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => navigate("/apps/volunteer-master")}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-gray-700 border border-gray-300 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-gray-200 disabled:opacity-50 transition-all dark:bg-slate-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-slate-700 dark:focus:ring-gray-700"
                  >
                    <i className="mgc_close_line" />
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      saving || 
                      !!nameError || 
                      (masterType === "custom" && !id ? !customMasterName.trim() : !name.trim())
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-dark focus:outline-none focus:ring-4 focus:ring-primary/30 disabled:opacity-50 transition-all"
                  >
                    {saving ? (
                      <>
                        <i className="mgc_loading_4_line animate-spin text-lg" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <i className="mgc_check_line text-lg" />
                        {id ? "Update Option" : "Save Option"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
    </>
  );
};

export default VolunteerMasterAdd;
