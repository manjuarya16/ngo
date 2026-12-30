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
  if (fileName) return /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
  return false;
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

  useEffect(() => {
    dropdownService.getDropdownsByCategory("Entity Type").then(setEntityTypes);
    dropdownService
      .getDropdownsByCategory("Organization Type")
      .then(setOrgTypes);
    dropdownService
      .getDropdownsByCategory("Occupation Status")
      .then(setOccupations);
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
            // non-fatal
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
            <i className="mgc_loading_line text-4xl animate-spin mb-2"></i>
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
    `${beneficiary.first_name} ${beneficiary.middle_name || ""} ${beneficiary.last_name}`.trim();

  const isEmptyValue = (value: any) =>
    value === null || value === undefined || value === "";

  const toTitle = (key: string) =>
    key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

  const formatDateValue = (value: any) => {
    if (!value) return "-";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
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
    if (isEmptyValue(value)) return "-";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (key.includes("date") || key.endsWith("_at"))
      return formatDateValue(value);
    if (Array.isArray(value)) return value.length ? value.join(", ") : "-";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

  const renderFieldGrid = (
    fields: { label: string; value: any; key?: string }[],
  ) => (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-px overflow-hidden rounded border border-slate-200">
      {fields.map((field) => (
        <div
          key={field.key || field.label}
          className="bg-white p-4 dark:bg-slate-800"
        >
          <p className="text-xs font-medium uppercase text-gray-500">
            {field.label}
          </p>
          <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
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

  const renderRecordsTable = (
    records: any[],
    emptyMessage: string,
    hiddenColumns: string[] = [],
  ) => {
    if (!records.length) {
      return <p className="text-gray-500 text-center py-8">{emptyMessage}</p>;
    }

    const columns = Array.from(
      records.reduce((set: Set<string>, record) => {
        Object.keys(record || {}).forEach((key) => set.add(key));
        return set;
      }, new Set<string>()),
    ).filter((column) => !hiddenColumns.includes(column));

    return (
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-slate-700">
                Sr No
              </th>
              {columns.map((column) => (
                <th
                  key={column}
                  className="whitespace-nowrap px-4 py-3 text-left font-semibold text-slate-700"
                >
                  {column === "relation" && isOrg
                    ? "Designation"
                    : toTitle(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {records.map((record, index) => (
              <tr key={record?.id ?? record?.uuid ?? index}>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {index + 1}
                </td>
                {columns.map((column) => (
                  <td
                    key={column}
                    className="max-w-xs break-words px-4 py-3 text-slate-800"
                  >
                    {column === "file_path" || column === "file_url" ? (
                      record?.[column] ? (
                        <div className="flex items-center gap-2">
                          {isImageFile(record?.file_name, record[column]) ? (
                            <img
                              src={record[column]}
                              alt={record?.file_name || "preview"}
                              className="h-10 w-10 object-cover rounded border border-gray-200 cursor-pointer"
                              onClick={() =>
                                openFileInNewTab(
                                  record[column],
                                  record?.file_name || "",
                                )
                              }
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                openFileInNewTab(
                                  record[column],
                                  record?.file_name || "",
                                )
                              }
                              className="h-10 w-10 rounded border border-gray-200 flex items-center justify-center text-primary bg-primary/5"
                            >
                              <i className="mgc_file_line text-lg" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              openFileInNewTab(
                                record[column],
                                record?.file_name || "",
                              )
                            }
                            className="text-primary hover:underline text-sm font-medium"
                          >
                            {record?.file_name || "View File"}
                          </button>
                        </div>
                      ) : (
                        "-"
                      )
                    ) : (
                      formatValue(record?.[column], column)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const orderedPersonalKeys = [
    "id",
    "beneficiary_id",
    "beneficiary_code",
    "first_name",
    "middle_name",
    "last_name",
    "entity_type",
    "registration_no",
    "registration_date",
    "organization_type",
    "occupation_id",
    "dob",
    "date_of_birth",
    "gender_id",
    "gender_name",
    "blood_group_id",
    "blood_group_name",
    "marital_status_id",
    "marital_status_name",
    "religion",
    "caste_category_id",
    "caste_category_name",
    "mother_tongue",
    "mother_tongue_name",
    "languages_known",
    "nationality",
    "nationality_name",
    "vulnerability_type_id",
    "vulnerability_type_name",
    "id_type_id",
    "id_type_name",
    "id_number",
    "mobile_no",
    "email",
    "address_line1",
    "address_line2",
    "village",
    "taluka",
    "state_id",
    "state_name",
    "city_id",
    "city_name",
    "pincode",
    "status",
    "created_at",
    "updated_at",
  ];

  const hiddenPersonalKeys = [
    "id",
    "beneficiary_id",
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

  const hiddenFamilyColumns = [
    "id",
    "beneficiary_id",
    "income",
    "education",
    "health_condition",
    "is_dependent",
    "dependent_status",
    "created_at",
    "updated_at",
  ];

  const hiddenDocumentColumns = [
    "id",
    "document_uuid",
    "beneficiary_id",
    "thumbnail_url",
    "pf",
    "status",
    "created_at",
    "updated_at",
    "created_by",
    "updated_by",
    "file_url",
  ];

  const hiddenEducationColumns = [
    "id",
    "beneficiary_id",
    "current_class_grade",
    "distance_from_home_km",
    "dropout_reason",
    "scholarship_received",
    "scholarship_amount",
    "education_notes",
    "monthly_income",
    "skill_training_received",
    "skill_type",
    "land_owned_acres",
    "schemes_availing",
    "bank_account_linked",
    "bank_name",
    "account_number_masked",
    "status",
    "created_at",
    "updated_at",
  ];

  const hiddenBankColumns = [
    "id",
    "bank_uuid",
    "beneficiary_id",
    "pf",
    "image_url",
    "image_path",
    "status",
    "created_at",
    "updated_at",
    "created_by",
    "updated_by",
  ];

  const beneficiaryRecord = beneficiary as any;
  const personalFieldKeys = [
    ...orderedPersonalKeys.filter(
      (key) => key in beneficiaryRecord && !hiddenPersonalKeys.includes(key),
    ),
    ...Object.keys(beneficiaryRecord).filter(
      (key) =>
        !orderedPersonalKeys.includes(key) && !hiddenPersonalKeys.includes(key),
    ),
  ];

  const allFields = personalFieldKeys.map((key) => ({
    key,
    label:
      key === "dob" || key === "date_of_birth"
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

  const groupedPersonalKeys = [
    "id",
    "beneficiary_id",
    "beneficiary_code",
    "first_name",
    "middle_name",
    "last_name",
    "dob",
    "date_of_birth",
    "gender_id",
    "gender_name",
    "blood_group_id",
    "blood_group_name",
    "marital_status_id",
    "marital_status_name",
    "religion",
    "caste_category_id",
    "caste_category_name",
    "mother_tongue",
    "mother_tongue_name",
    "languages_known",
    "nationality",
    "nationality_name",
    "vulnerability_type_id",
    "vulnerability_type_name",
    "id_type_id",
    "id_type_name",
    "id_number",
    "mobile_no",
    "email",
    "address_line1",
    "address_line2",
    "village",
    "taluka",
    "state_id",
    "state_name",
    "city_id",
    "city_name",
    "pincode",
    "status",
    "created_at",
    "updated_at",
  ];

  const additionalPersonalFields = allFields.filter(
    (field) => field.key && !groupedPersonalKeys.includes(field.key),
  );

  return (
    <div>
      <PageBreadcrumb
        title="Beneficiary Details"
        name={fullName}
        breadCrumbItems={["Apps", "Beneficiary", "Details"]}
      />

      {/* Header Card */}
      <div className="card mt-6">
        <div className="flex flex-wrap justify-between items-start p-6 border-b">
          <div className="flex items-center gap-4">
            {beneficiary.photo_url ? (
              <img
                src={beneficiary.photo_url}
                alt={fullName}
                className="w-20 h-20 rounded-full object-contain bg-gray-100"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
                <i className="mgc_user_3_line text-4xl text-primary"></i>
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold">{fullName}</h2>
              <p className="text-gray-500">
                ID: {beneficiary.beneficiary_code || beneficiary.id}
              </p>
              <div className="mt-2 flex gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 py-1 px-3 rounded text-xs text-white font-medium ${(beneficiary.status || "active").toLowerCase() === "active"
                    ? "bg-success/90"
                    : (beneficiary.status || "").toLowerCase() === "inactive"
                      ? "bg-warning/90"
                      : "bg-dark/80"
                    }`}
                >
                  {["pending", "under review", "underview"].includes(
                    (beneficiary.status || "").toLowerCase(),
                  )
                    ? "Under Review"
                    : beneficiary.status || "Active"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {/* {can_update && (
              <button
                onClick={handleEdit}
                className="btn bg-amber-600 text-white"
              >
                <i className="mgc_edit_line me-2"></i> Edit
              </button>
            )} */}
            <button
              onClick={() => navigate("/apps/beneficiary")}
              className="btn bg-gray-400 text-white"
            >
              <i className="mgc_arrow_left_line me-2"></i> Back
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab("personal")}
            className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "personal"
              ? "border-b-2 border-primary text-primary"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            {isOrg ? "Organization Info" : "Personal Info"}
          </button>
          <button
            onClick={() => setActiveTab("family")}
            className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "family"
              ? "border-b-2 border-primary text-primary"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            {isOrg ? "Key Personnel" : "Family Members"}
          </button>
          <button
            onClick={() => setActiveTab("documents")}
            className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "documents"
              ? "border-b-2 border-primary text-primary"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            Documents
          </button>
          <button
            onClick={() => setActiveTab("education")}
            className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "education"
              ? "border-b-2 border-primary text-primary"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            Education
          </button>
          <button
            onClick={() => setActiveTab("bank")}
            className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "bank"
              ? "border-b-2 border-primary text-primary"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            Bank Details
          </button>
          <button
            onClick={() => setActiveTab("programs")}
            className={`flex-1 py-3 px-4 text-center font-medium ${activeTab === "programs"
              ? "border-b-2 border-primary text-primary"
              : "text-gray-600 hover:text-gray-900"
              }`}
          >
            Program Enrollment
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "personal" && (
            <div className="space-y-8">
              {renderPersonalSection(
                "Identity",
                getPersonalFields([
                  "id",
                  "beneficiary_id",
                  "beneficiary_code",
                  "first_name",
                  "middle_name",
                  "last_name",
                  "date_of_birth",
                ]),
              )}

              {renderPersonalSection(
                "Demographics",
                getPersonalFields([
                  "gender_name",
                  "gender_id",
                  "blood_group_name",
                  "blood_group_id",
                  "marital_status_name",
                  "marital_status_id",
                  "religion",
                  "caste_category_name",
                  "caste_category_id",
                  "mother_tongue",
                  "languages_known",
                  "nationality",
                  "vulnerability_type_name",
                  "vulnerability_type_id",
                ]),
              )}

              {renderPersonalSection(
                "Contact",
                getPersonalFields([
                  "mobile_no",
                  "email",
                  "id_type_name",
                  "id_type_id",
                  "id_number",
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
                  "state_id",
                  "city_name",
                  "city_id",
                  "pincode",
                ]),
              )}

              {renderPersonalSection(
                "Record",
                getPersonalFields(["status", "created_at", "updated_at"]),
              )}
            </div>
          )}

          {activeTab === "family" &&
            renderRecordsTable(
              familyMembers,
              isOrg ? "No key personnel added" : "No family members added",
              hiddenFamilyColumns,
            )}

          {activeTab === "documents" &&
            renderRecordsTable(
              documents,
              "No documents added",
              hiddenDocumentColumns,
            )}

          {activeTab === "education" &&
            renderRecordsTable(
              educationDetails,
              "No education details added",
              hiddenEducationColumns,
            )}

          {activeTab === "bank" &&
            renderRecordsTable(
              bankDetails,
              "No bank details added",
              hiddenBankColumns,
            )}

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
