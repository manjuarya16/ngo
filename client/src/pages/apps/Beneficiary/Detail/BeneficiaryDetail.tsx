import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { PageBreadcrumb } from "../../../../components";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import { beneficiaryService } from "@/store/beneficiaryStore";
import { dropdownService } from "../services/dropdownService";
import { DropdownOption, getDropdownLabel } from "./helpers";
import { Beneficiary } from "@/interface/beneficiaryInterface";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
} from "@/utils/swalAlert";
import useModuleAccess from "@/hooks/useModuleAccess";
import ProgramEnrollmentTab from "../components/tabs/ProgramEnrollmentTab";

const downloadFile = (dataUrl: string, fileName: string) => {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName || "document";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const openFileInNewTab = (filePath: string, fileName: string) => {
  if (!filePath) return;
  try {
    if (filePath.startsWith("data:")) {
      const commaIdx = filePath.indexOf(",");
      const meta = filePath.substring(0, commaIdx);
      const base64str = filePath.substring(commaIdx + 1);
      const mimeMatch = meta.match(/data:([^;]+)/);
      const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
      const binStr = atob(base64str);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const blob = new Blob([bytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, "_blank");
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      if (!win) downloadFile(filePath, fileName);
    } else {
      window.open(filePath, "_blank");
    }
  } catch {
    downloadFile(filePath, fileName);
  }
};

const isImageFile = (fileName?: string, fileUrl?: string) => {
  if (fileUrl && /^data:image\//i.test(fileUrl)) return true;
  if (fileName) return /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileName);
  return false;
};

const formatFileSize = (bytes?: number | null) => {
  if (!bytes || bytes <= 0) return "—";
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
};

export default function BeneficiaryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [entityTypes, setEntityTypes] = useState<DropdownOption[]>([]);
  const [orgTypes, setOrgTypes] = useState<DropdownOption[]>([]);
  const [occupations, setOccupations] = useState<DropdownOption[]>([]);
  const [genders, setGenders] = useState<DropdownOption[]>([]);

  useEffect(() => {
    dropdownService.getDropdownsByCategory("Entity Type").then(setEntityTypes);
    dropdownService
      .getDropdownsByCategory("Organization Type")
      .then(setOrgTypes);
    dropdownService
      .getDropdownsByCategory("Occupation Status")
      .then(setOccupations);
    dropdownService
      .getDropdownsByCategory("Gender")
      .then(setGenders);
  }, []);

  const isOrg = beneficiary
    ? entityTypes.find(
      (opt) => String(opt.id) === String(beneficiary.entity_type),
    )?.label === "Organization"
    : false;
  const [documents, setDocuments] = useState<any[]>([]);
  const [educationDetails, setEducationDetails] = useState<any[]>([]);
  const [bankDetails, setBankDetails] = useState<any[]>([]);
  const [programEnrollments, setProgramEnrollments] = useState<any[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DropdownOption[]>([]);
  const [accountTypes, setAccountTypes] = useState<DropdownOption[]>([]);
  const [educationStatuses, setEducationStatuses] = useState<DropdownOption[]>(
    [],
  );
  const [schoolTypes, setSchoolTypes] = useState<DropdownOption[]>([]);
  const [occupationStatuses, setOccupationStatuses] = useState<
    DropdownOption[]
  >([]);
  const [occupationWorkTypes, setOccupationWorkTypes] = useState<
    DropdownOption[]
  >([]);
  const [relationTypes, setRelationTypes] = useState<DropdownOption[]>([]);
  const [activeTab, setActiveTab] = useState("personal");
  const { can_update } = useModuleAccess("beneficiary-item");
  const { dropdowns, fetchAllDropdowns, projects, getAllProjects } =
    useProjectManagementStore();

  useEffect(() => {
    loadBeneficiaryDetails();
    loadDropdownOptions();
    fetchAllDropdowns().catch((err) => {
      console.error(
        "Error loading project dropdowns in BeneficiaryDetail:",
        err,
      );
    });
    getAllProjects().catch((err) => {
      console.error("Error loading project list in BeneficiaryDetail:", err);
    });
  }, [id, fetchAllDropdowns, getAllProjects]);

  const loadDropdownOptions = async () => {
    try {
      const [
        docTypes,
        acctTypes,
        eduStatuses,
        schoolTypesData,
        occStatuses,
        occWorkTypes,
        relTypes,
      ] = await Promise.all([
        dropdownService.getDropdownsByCategory("Document Type"),
        dropdownService.getDropdownsByCategory("Account Type"),
        dropdownService.getDropdownsByCategory("Education Status"),
        dropdownService.getDropdownsByCategory("School Type"),
        dropdownService.getDropdownsByCategory("Occupation Status"),
        dropdownService.getDropdownsByCategory("Occupation Type"),
        dropdownService.getDropdownsByCategory("Relation Type"),
      ]);
      setDocumentTypes(docTypes);
      setAccountTypes(acctTypes);
      setEducationStatuses(eduStatuses);
      setSchoolTypes(schoolTypesData);
      setOccupationStatuses(occStatuses);
      setOccupationWorkTypes(occWorkTypes);
      setRelationTypes(relTypes);
    } catch (error) {
      handleErrorResponse("Dropdown Options", "load", error);
    }
  };

  const loadBeneficiaryDetails = async () => {
    setIsLoading(true);
    try {
      const locationBeneficiary = location.state?.beneficiary;
      let loadedBeneficiary = null;

      if (id) {
        try {
          loadedBeneficiary = await beneficiaryService.getBeneficiaryById(id);
        } catch {
          // fall back to location state
        }
      }

      if (!loadedBeneficiary && locationBeneficiary) {
        loadedBeneficiary = locationBeneficiary;
      }

      if (loadedBeneficiary) {
        setBeneficiary(loadedBeneficiary);
      }

      // Load related data if beneficiary_id exists
      const beneficiaryIdNum =
        loadedBeneficiary?.beneficiary_id ||
        locationBeneficiary?.beneficiary_id ||
        beneficiary?.beneficiary_id;
      if (beneficiaryIdNum) {
        try {
          const [families, docs, education, bank] = await Promise.all([
            beneficiaryService.getFamilyDetailsByBeneficiaryId(
              beneficiaryIdNum,
            ),
            beneficiaryService.getDocumentDetailsByBeneficiaryId(
              beneficiaryIdNum,
            ),
            beneficiaryService.getEducationDetailsByBeneficiaryId(
              beneficiaryIdNum,
            ),
            beneficiaryService.getBankDetailsByBeneficiaryId(beneficiaryIdNum),
          ]);
          setFamilyMembers(Array.isArray(families) ? families : []);
          setDocuments(Array.isArray(docs) ? docs : []);
          setEducationDetails(Array.isArray(education) ? education : []);
          setBankDetails(Array.isArray(bank) ? bank : []);
          try {
            const enrollments =
              await beneficiaryService.getProgramEnrollmentsByBeneficiaryId(
                beneficiaryIdNum,
              );
            setProgramEnrollments(
              Array.isArray(enrollments) ? enrollments : [],
            );
          } catch (err) {
            console.warn("Failed to load program enrollments", err);
          }
        } catch (error) {
          handleErrorResponse("Related Data", "load", error);
        }
      }
    } catch (error: any) {
      handleErrorResponse("Beneficiary details", "load", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = () => {
    if (beneficiary?.id) {
      navigate(`/apps/beneficiary/edit/${beneficiary.id}`, {
        state: { beneficiary },
      });
    }
  };

  const handleDelete = async () => {
    const result = await showConfirmDialog(
      "Are you sure?",
      `Delete beneficiary ${beneficiary?.first_name} ${beneficiary?.last_name}?`,
    );

    if (result.isConfirmed) {
      try {
        if (beneficiary?.id) {
          await beneficiaryService.deleteBeneficiary(beneficiary.id);
          handleSuccessResponse("Beneficiary", "deleted", null).then(() => {
            navigate("/apps/beneficiary");
          });
        }
      } catch (error: any) {
        handleErrorResponse("Beneficiary", "delete", error);
      }
    }
  };

  if (isLoading) {
    return (
      <div>
        <PageBreadcrumb
          title="Beneficiary Details"
          name="Beneficiary Details"
          breadCrumbItems={["Apps", "Beneficiary", "Details"]}
        />
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <i className="mgc_loading_line text-4xl animate-spin mb-2 text-primary"></i>
            <p className="text-gray-500">Loading beneficiary details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!beneficiary) {
    return (
      <div>
        <PageBreadcrumb
          title="Beneficiary Details"
          name="Beneficiary Details"
          breadCrumbItems={["Apps", "Beneficiary", "Details"]}
        />
        <div className="card p-6 text-center">
          <p className="text-gray-500">Beneficiary not found</p>
          <button
            onClick={() => navigate("/apps/beneficiary")}
            className="btn bg-primary text-white mt-4"
          >
            Back to List
          </button>
        </div>
      </div>
    );
  }

  const fullName =
    `${beneficiary.first_name || ""} ${beneficiary.middle_name || ""} ${beneficiary.last_name || ""}`.trim() ||
    "Beneficiary Details";

  const isEmptyValue = (value: any) =>
    value === null || value === undefined || value === "";

  const toTitle = (key: string) =>
    key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

  const formatDateValue = (value: any) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
  };

  const getDropdownValue = (key: string, value: any) => {
    if (key === "document_type") return getDropdownLabel(documentTypes, value);
    if (key === "account_type") return getDropdownLabel(accountTypes, value);
    if (key === "education_status")
      return getDropdownLabel(educationStatuses, value);
    if (key === "school_type") return getDropdownLabel(schoolTypes, value);
    if (key === "occupation_status" || key === "occupation_id")
      return getDropdownLabel(
        occupationStatuses.length ? occupationStatuses : occupations,
        value,
      );
    if (key === "occupation_work_type" || key === "occupation_type") {
      return getDropdownLabel(occupationWorkTypes, value);
    }
    if (key === "relation" || key === "relation_type") {
      return getDropdownLabel(relationTypes, value);
    }
    if (key === "gender" || key === "gender_id") {
      return getDropdownLabel(genders, value);
    }
    if (key === "entity_type") {
      return getDropdownLabel(entityTypes, value);
    }
    if (key === "organization_type") {
      return getDropdownLabel(orgTypes, value);
    }
    return null;
  };

  const formatValue = (value: any, key = "") => {
    const dropdownValue = getDropdownValue(key, value);
    if (dropdownValue) return dropdownValue;
    if (isEmptyValue(value)) return "—";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (key.includes("date") || key.endsWith("_at") || key === "dob")
      return formatDateValue(value);
    if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

  const renderFieldGrid = (
    fields: { label: string; value: any; key?: string }[],
  ) => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-px overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-200 dark:bg-slate-700">
      {fields.map((field) => (
        <div
          key={field.key || field.label}
          className="bg-white p-4 dark:bg-slate-800"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
            {field.label}
          </p>
          <p className="break-words text-sm font-medium text-gray-900 dark:text-gray-100">
            {formatValue(field.value, field.key)}
          </p>
        </div>
      ))}
    </div>
  );

  const renderPersonalSection = (
    title: string,
    fields: { label: string; value: any; key?: string }[],
  ) => {
    if (!fields.length) return null;

    return (
      <section>
        <div className="mb-3 flex items-center gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            {title}
          </h3>
          <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        </div>
        {renderFieldGrid(fields)}
      </section>
    );
  };

  // Strictly hide internal numeric IDs / UUIDs from all views
  const hiddenPersonalKeys = [
    "id",
    "beneficiary_id",
    "organization_id",
    "gender_id",
    "blood_group_id",
    "marital_status_id",
    "caste_category_id",
    "vulnerability_type_id",
    "id_type_id",
    "city_id",
    "state_id",
    "photo_url",
    "latitude",
    "longitude",
    "bpl_holder",
    "bpl_card_number",
    "housing_type",
    "water_source",
    "toilet_facility",
    "monthly_income",
    "education_id",
    isOrg ? "" : "occupation_id",
    "religion_name",
    "alternate_mobile",
    "nationality_name",
    "mother_tongue_name",
    "nationality",
    "mother_tongue",
    "address_line2",
    "dob",
    ...(isOrg
      ? [
        "dob",
        "date_of_birth",
        "gender_name",
        "blood_group_name",
        "marital_status_name",
        "religion",
        "caste_category_name",
        "mother_tongue",
        "middle_name",
        "last_name",
      ]
      : []),
  ].filter(Boolean);

  const beneficiaryRecord = beneficiary as any;

  const allFields = Object.keys(beneficiaryRecord)
    .filter((key) => !hiddenPersonalKeys.includes(key))
    .map((key) => ({
      key,
      label:
        key === "beneficiary_code"
          ? "Beneficiary Code"
          : key === "dob" || key === "date_of_birth"
            ? "Date of Birth"
            : key === "first_name"
              ? isOrg
                ? "Organization Name"
                : "First Name"
              : key === "mobile_no"
                ? isOrg
                  ? "Contact Person Mobile No."
                  : "Mobile No."
                : key === "occupation_id"
                  ? isOrg
                    ? "Sector / Focus Area"
                    : "Occupation"
                  : key === "entity_type"
                    ? "Entity Type"
                    : key === "registration_no"
                      ? "Registration / Reg. No."
                      : key === "registration_date"
                        ? "Date of Registration"
                        : key === "organization_type"
                          ? "Organization Type"
                          : toTitle(key),
      value:
        key === "dob" && isEmptyValue(beneficiaryRecord[key])
          ? beneficiaryRecord.date_of_birth
          : key === "status" &&
            ["pending", "under review", "underview"].includes(
              (beneficiaryRecord[key] || "").toLowerCase(),
            )
            ? "Under Review"
            : beneficiaryRecord[key],
    }));

  const personalFieldMap = allFields.reduce(
    (map, field) => ({ ...map, [field.key || field.label]: field }),
    {} as Record<string, { label: string; value: any; key?: string }>,
  );

  const getPersonalFields = (keys: string[]) =>
    keys.map((key) => personalFieldMap[key]).filter(Boolean);

  return (
    <div className="space-y-6 pb-12">
      <PageBreadcrumb
        title="Beneficiary Details"
        name={fullName}
        breadCrumbItems={["Apps", "Beneficiary", "Details"]}
      />

      {/* Header Card */}
      <div className="card p-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm rounded-xl">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="flex items-center gap-4">
            {beneficiary.photo_url ? (
              <img
                src={beneficiary.photo_url}
                alt={fullName}
                className="w-20 h-20 rounded-2xl object-cover border border-gray-200 dark:border-gray-700 shadow-sm"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <i className="mgc_user_heart_line text-4xl text-primary"></i>
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                {fullName}
              </h2>
              <p className="text-sm font-semibold text-primary mt-0.5">
                Beneficiary Code: {beneficiary.beneficiary_code || "—"}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-semibold ${(beneficiary.status || "active").toLowerCase() === "active"
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                    : (beneficiary.status || "").toLowerCase() === "inactive"
                      ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                    }`}
                >
                  {["pending", "under review", "underview"].includes(
                    (beneficiary.status || "").toLowerCase(),
                  )
                    ? "Under Review"
                    : beneficiary.status || "Active"}
                </span>
                {isOrg && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                    Organization
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleEdit}
              className="btn btn-sm bg-primary text-white hover:bg-primary-600 flex items-center gap-1.5 px-3 py-1.5"
            >
              <i className="mgc_edit_line text-base"></i> Edit
            </button>
            <button
              onClick={() => navigate("/apps/beneficiary")}
              className="btn btn-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 flex items-center gap-1.5 px-3 py-1.5"
            >
              <i className="mgc_arrow_left_line text-base"></i> Back to List
            </button>
          </div>
        </div>
      </div>

      {/* Main Tabs Container */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Tab Navigation */}
        <div className="flex flex-wrap border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 px-6 pt-2 gap-1">
          {[
            { id: "personal", label: isOrg ? "Organization Info" : "Personal Info", icon: "mgc_user_line" },
            { id: "family", label: isOrg ? "Key Personnel" : "Family Members", icon: "mgc_home_line", count: familyMembers.length },
            { id: "documents", label: "Documents", icon: "mgc_file_line", count: documents.length },
            { id: "education", label: "Education", icon: "mgc_book_line", count: educationDetails.length },
            { id: "bank", label: "Bank Details", icon: "mgc_bank_line", count: bankDetails.length },
            { id: "programs", label: "Program Enrollment", icon: "mgc_list_check_3_line", count: programEnrollments.length },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all rounded-t-lg ${
                activeTab === tab.id
                  ? "border-primary text-primary bg-white dark:bg-slate-800 shadow-xs -mb-px"
                  : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <i className={`${tab.icon} text-base`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === tab.id
                    ? "bg-primary/10 text-primary"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* ── Personal / Org Info Tab ── */}
          {activeTab === "personal" && (
            <div className="space-y-8">
              {renderPersonalSection(
                "Identity",
                getPersonalFields([
                  "beneficiary_code",
                  "first_name",
                  "middle_name",
                  "last_name",
                  "date_of_birth",
                  "entity_type",
                  "registration_no",
                  "registration_date",
                  "organization_type",
                ]),
              )}

              {!isOrg &&
                renderPersonalSection(
                  "Demographics",
                  getPersonalFields([
                    "gender_name",
                    "blood_group_name",
                    "marital_status_name",
                    "religion",
                    "caste_category_name",
                    "mother_tongue",
                    "languages_known",
                    "nationality",
                    "vulnerability_type_name",
                  ]),
                )}

              {renderPersonalSection(
                "Contact",
                getPersonalFields([
                  "mobile_no",
                  "email",
                  "id_type_name",
                  "id_number",
                  "occupation_id",
                ]),
              )}

              {renderPersonalSection(
                "Address",
                getPersonalFields([
                  "address_line1",
                  "address_line2",
                  "village",
                  "taluka",
                  "state_name",
                  "city_name",
                  "pincode",
                ]),
              )}

              {renderPersonalSection(
                "Record Details",
                getPersonalFields(["status", "created_at", "updated_at"]),
              )}
            </div>
          )}

          {/* ── Family Members Tab ── */}
          {activeTab === "family" && (
            <div>
              {familyMembers.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase font-semibold text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 text-left">#</th>
                        <th className="px-4 py-3 text-left">Name</th>
                        <th className="px-4 py-3 text-left">{isOrg ? "Designation" : "Relation"}</th>
                        <th className="px-4 py-3 text-left">Age</th>
                        <th className="px-4 py-3 text-left">Gender</th>
                        <th className="px-4 py-3 text-left">Mobile</th>
                        <th className="px-4 py-3 text-left">Occupation</th>
                        <th className="px-4 py-3 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                      {familyMembers.map((m, idx) => (
                        <tr key={m.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                          <td className="px-4 py-3 text-slate-400 text-xs">{idx + 1}</td>
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                            {m.member_name || m.name || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {getDropdownValue("relation", m.relation || m.relation_type) || m.relation || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.age ?? "—"}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {getDropdownValue("gender", m.gender_id || m.gender) || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.mobile || "—"}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.occupation || "—"}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                              {m.status || "Active"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <i className="mgc_home_line text-4xl mb-2 inline-block"></i>
                  <p>{isOrg ? "No key personnel added" : "No family members added"}</p>
                </div>
              )}
            </div>
          )}

          {/* ── Documents Tab ── */}
          {activeTab === "documents" && (
            <div>
              {documents.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase font-semibold text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 text-left">#</th>
                        <th className="px-4 py-3 text-left">Document Type</th>
                        <th className="px-4 py-3 text-left">Document Number</th>
                        <th className="px-4 py-3 text-left">File Preview / Attachment</th>
                        <th className="px-4 py-3 text-left">File Name</th>
                        <th className="px-4 py-3 text-left">File Size</th>
                        <th className="px-4 py-3 text-left">Uploaded On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                      {documents.map((doc, idx) => {
                        const fileTarget = doc.file_path || doc.file_url;
                        const isImg = isImageFile(doc.file_name, fileTarget);

                        return (
                          <tr key={doc.id || doc.document_uuid || idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                            <td className="px-4 py-3 text-slate-400 text-xs">{idx + 1}</td>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                              {getDropdownValue("document_type", doc.document_type) || "Document"}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                              {doc.document_number || "—"}
                            </td>
                            <td className="px-4 py-3">
                              {fileTarget ? (
                                <div className="flex items-center gap-3">
                                  {isImg ? (
                                    <img
                                      src={fileTarget}
                                      alt={doc.file_name || "Document preview"}
                                      className="h-10 w-10 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:opacity-80 transition"
                                      onClick={() => openFileInNewTab(fileTarget, doc.file_name || "document")}
                                      title="Click to view full image"
                                    />
                                  ) : (
                                    <div
                                      onClick={() => openFileInNewTab(fileTarget, doc.file_name || "document")}
                                      className="h-10 w-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-primary/10 flex items-center justify-center text-primary cursor-pointer hover:bg-primary/20 transition"
                                      title="Click to view file"
                                    >
                                      <i className="mgc_file_line text-xl"></i>
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openFileInNewTab(fileTarget, doc.file_name || "document")}
                                    className="btn btn-xs bg-primary/10 hover:bg-primary/20 text-primary font-semibold flex items-center gap-1 px-2.5 py-1 rounded"
                                  >
                                    <i className="mgc_eye_line text-xs"></i> View File
                                  </button>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-xs">No file attached</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {doc.file_name || "—"}
                            </td>
                            <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                              {formatFileSize(doc.file_size)}
                            </td>
                            <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                              {formatDateValue(doc.created_at)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <i className="mgc_file_line text-4xl mb-2 inline-block"></i>
                  <p>No documents attached for this beneficiary</p>
                </div>
              )}
            </div>
          )}

          {/* ── Education Tab ── */}
          {activeTab === "education" && (
            <div>
              {educationDetails.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase font-semibold text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 text-left">#</th>
                        <th className="px-4 py-3 text-left">Education Status</th>
                        <th className="px-4 py-3 text-left">Class / Grade</th>
                        <th className="px-4 py-3 text-left">School / Institution</th>
                        <th className="px-4 py-3 text-left">School Type</th>
                        <th className="px-4 py-3 text-left">Medium</th>
                        <th className="px-4 py-3 text-left">Annual Expenses</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                      {educationDetails.map((edu, idx) => (
                        <tr key={edu.id || idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                          <td className="px-4 py-3 text-slate-400 text-xs">{idx + 1}</td>
                          <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                            {getDropdownValue("education_status", edu.education_status) || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{edu.current_class_grade || "—"}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{edu.school_institution_name || "—"}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {getDropdownValue("school_type", edu.school_type) || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{edu.medium_of_instruction || "—"}</td>
                          <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                            {edu.annual_education_expenses ? `₹${Number(edu.annual_education_expenses).toLocaleString("en-IN")}` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <i className="mgc_book_line text-4xl mb-2 inline-block"></i>
                  <p>No education details recorded</p>
                </div>
              )}
            </div>
          )}

          {/* ── Bank Details Tab ── */}
          {activeTab === "bank" && (
            <div>
              {bankDetails.length > 0 ? (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900 text-xs uppercase font-semibold text-slate-600 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 text-left">#</th>
                        <th className="px-4 py-3 text-left">Bank Name</th>
                        <th className="px-4 py-3 text-left">Account Number</th>
                        <th className="px-4 py-3 text-left">IFSC Code</th>
                        <th className="px-4 py-3 text-left">Branch</th>
                        <th className="px-4 py-3 text-left">Account Type</th>
                        <th className="px-4 py-3 text-left">Passbook / Cheque Copy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                      {bankDetails.map((b, idx) => {
                        const bankImg = b.image_path || b.image_url;
                        return (
                          <tr key={b.id || b.bank_uuid || idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/40">
                            <td className="px-4 py-3 text-slate-400 text-xs">{idx + 1}</td>
                            <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{b.bank_name || "—"}</td>
                            <td className="px-4 py-3 font-mono font-semibold text-slate-800 dark:text-slate-200">{b.account_number || "—"}</td>
                            <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{b.ifsc_code || "—"}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{b.branch_name || "—"}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {getDropdownValue("account_type", b.account_type) || b.account_type || "—"}
                            </td>
                            <td className="px-4 py-3">
                              {bankImg ? (
                                <button
                                  type="button"
                                  onClick={() => openFileInNewTab(bankImg, `passbook_${b.account_number || "doc"}`)}
                                  className="btn btn-xs bg-primary/10 hover:bg-primary/20 text-primary font-semibold flex items-center gap-1 px-2.5 py-1 rounded"
                                >
                                  <i className="mgc_attachment_line text-xs"></i> View Attachment
                                </button>
                              ) : (
                                <span className="text-slate-400 text-xs">No attachment</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <i className="mgc_bank_line text-4xl mb-2 inline-block"></i>
                  <p>No bank details recorded</p>
                </div>
              )}
            </div>
          )}

          {/* ── Program Enrollment Tab ── */}
          {activeTab === "programs" && (
            <ProgramEnrollmentTab
              enrollments={programEnrollments}
              projects={projects || []}
              programs={dropdowns.programs || []}
              volunteers={dropdowns.volunteers || []}
              canEdit={false}
              onAdd={async (draft: any) => {
                try {
                  const payload = {
                    ...draft,
                    beneficiary_id: beneficiary.beneficiary_id,
                  };
                  const created =
                    await beneficiaryService.createProgramEnrollment(payload);
                  setProgramEnrollments((prev) => [
                    ...prev,
                    created && created.id ? created : payload,
                  ]);
                } catch (err: any) {
                  if (err?.response?.data?.errors) throw err;
                  handleErrorResponse("Program Enrollments", "create", err);
                }
              }}
              onUpdate={async (index: number, data: any) => {
                try {
                  if (data.id) {
                    await beneficiaryService.updateProgramEnrollment(
                      data.id,
                      data,
                    );
                    setProgramEnrollments((prev) =>
                      prev.map((p, i) => (i === index ? { ...p, ...data } : p)),
                    );
                  } else {
                    const created =
                      await beneficiaryService.createProgramEnrollment({
                        ...data,
                        beneficiary_id: beneficiary.beneficiary_id,
                      });
                    setProgramEnrollments((prev) =>
                      prev.map((p, i) =>
                        i === index
                          ? created && created.id
                            ? created
                            : data
                          : p,
                      ),
                    );
                  }
                } catch (err: any) {
                  if (err?.response?.data?.errors) throw err;
                  handleErrorResponse("Program Enrollments", "update", err);
                }
              }}
              onDelete={async (index: number) => {
                const item = programEnrollments[index];
                if (item?.id) {
                  try {
                    await beneficiaryService.deleteProgramEnrollment(item.id);
                  } catch (err) {
                    handleErrorResponse("Program Enrollments", "delete", err);
                    return;
                  }
                }
                setProgramEnrollments((prev) =>
                  prev.filter((_: any, i: number) => i !== index),
                );
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
