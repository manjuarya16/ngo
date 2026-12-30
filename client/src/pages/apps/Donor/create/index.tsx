import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";

import { PageBreadcrumb, Preloader } from "../../../../components";
import CreateShell from "./CreateShell";
import { useDonationStore } from "@/store/donationStore";
import { useDonationMasterStore } from "@/store/donationMasterStore";
import {
  useLocationDropdowns,
  createHandleChange,
  createHandleNestedChange,
} from "./formUtils";
import {
  showErrorAlert,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import { tabSchemas, validateBankAccountDraft, validateDocumentDraft } from "@/schemas/donorSchema";
import {
  validateDonorTab,
  getDonorTabData,
  mergeDropdownOptions,
  buildMasterOptions,
} from "./donorUILogic";
import type { Donation } from "@/interface/donationInterface";
import DonorProfileTab from "./components/tabs/DonorProfileTab";
import ContactComplianceTab from "./components/tabs/ContactComplianceTab";
import BankFinancialTab from "./components/tabs/BankFinancialTab";
import DocumentsTab from "./components/tabs/DocumentsTab";
import CSRDetailsTab from "./components/tabs/CSRDetailsTab";
import DonorViewPage from "./components/DonorViewPage";
import {
  TABS,
  emptyBankDraft,
  emptyDocumentDraft,
  emptyForm,
  normalizeBankDetailsForForm,
} from "./components/constants";

const DonorCreate = () => {
  const navigate = useNavigate();
  const { id: editId } = useParams<{ id?: string }>();
  const location = useLocation();
  const isView = window.location.pathname.includes("/detail/");
  // Stay in create mode if: no editId on mount OR navigated here via create flow
  const [isCreateMode] = useState(() => !editId || location.state?.isCreate === true);

  const {
    selectedDonation,
    loading,
    dropdowns,
    getDonorById,
    saveTab,
    fetchAllDropdowns,
    resetSelectedDonation,
    getNextDonorCode,
  } = useDonationStore();

  const { masters: donationMasters, getAllMasters } = useDonationMasterStore();

  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState<Donation>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [bankDraft, setBankDraft] = useState<any>(emptyBankDraft());
  const [editingBankIndex, setEditingBankIndex] = useState<number | null>(null);
  const [documentDraft, setDocumentDraft] = useState<any>(emptyDocumentDraft());
  const [editingDocumentIndex, setEditingDocumentIndex] = useState<number | null>(null);
  const [donorId, setDonorId] = useState<number | string | null>(editId || null);

  const {
    states,
    cities,
    selectedStateId,
    setSelectedStateId,
  } = useLocationDropdowns();

  useEffect(() => {
    fetchAllDropdowns();
    getAllMasters();
    resetSelectedDonation();
    if (editId) {
      setIsFetching(true);
      getDonorById(editId)
        .then(() => setIsFetching(false))
        .catch(() => setIsFetching(false));
    } else {
      // New donor — fetch and display the next sequential code as preview
      getNextDonorCode().then((code) => {
        if (code) {
          setFormData((prev) => ({
            ...prev,
            donor_profile: { ...prev.donor_profile, donor_id: code },
          }));
        }
      });
    }
  }, [editId]);

  useEffect(() => {
    if (selectedDonation && editId) {
      setFormData((prev) => {
        if (location.state?.isCreate) {
          return {
            ...prev,
            donor_name: selectedDonation.donor_name || prev.donor_name,
            source_acquisition: selectedDonation.source_acquisition || prev.source_acquisition,
            preferred_cause: selectedDonation.preferred_cause || prev.preferred_cause,
            industry_sector: selectedDonation.industry_sector || prev.industry_sector,
            donor_profile: {
              ...prev.donor_profile,
              ...(selectedDonation.donor_profile || {}),
            },
          };
        }
        return {
          ...emptyForm(),
          ...selectedDonation,
          donor_profile: {
            ...emptyForm().donor_profile,
            ...(selectedDonation.donor_profile || {}),
          },
          contact_kyc: {
            ...emptyForm().contact_kyc,
            ...(selectedDonation.contact_kyc || {}),
          },
          bank_details: {
            ...normalizeBankDetailsForForm(selectedDonation.bank_details || {}),
          },
          documents: selectedDonation.documents || [],
          csr_details: {
            ...emptyForm().csr_details,
            ...(selectedDonation.csr_details || {}),
          },
          mou_details: {
            ...emptyForm().mou_details,
            ...(selectedDonation.mou_details || {}),
          },
        };
      });
      setBankDraft(emptyBankDraft());
      setEditingBankIndex(null);
      setDocumentDraft(emptyDocumentDraft());
      setEditingDocumentIndex(null);

      if (selectedDonation.contact_kyc?.state_id) {
        setSelectedStateId(String(selectedDonation.contact_kyc.state_id));
      } else if (selectedDonation.contact_kyc?.state && states.length > 0) {
        const matchingState = states.find(
          (s) =>
            s.label.toLowerCase() ===
            selectedDonation.contact_kyc?.state?.toLowerCase(),
        );
        if (matchingState) {
          setSelectedStateId(String(matchingState.id));
          setFormData((prev) => ({
            ...prev,
            contact_kyc: {
              ...(prev.contact_kyc || {}),
              state_id: String(matchingState.id),
              state: matchingState.label,
            },
          }));
        }
      }
    }
  }, [selectedDonation, editId, states]);

  useEffect(() => {
    const contact = formData.contact_kyc;
    if (!contact?.city || contact.city_id || cities.length === 0) return;
    const matchingCity = cities.find(
      (city) => city.label.toLowerCase() === contact.city?.toLowerCase(),
    );
    if (matchingCity) {
      setFormData((prev) => ({
        ...prev,
        contact_kyc: {
          ...(prev.contact_kyc || {}),
          city_id: String(matchingCity.id),
          city: matchingCity.label,
        },
      }));
    }
  }, [cities, formData.contact_kyc?.city, formData.contact_kyc?.city_id]);

  const handleChange = createHandleChange(setFormData, errors, setErrors);
  const handleNestedChange = createHandleNestedChange(
    setFormData,
    errors,
    setErrors,
  );

  const handleStateSelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedId = e.target.value;
      setSelectedStateId(selectedId);
      const selectedState = states.find((s) => String(s.id) === selectedId);
      setFormData((prev) => ({
        ...prev,
        contact_kyc: {
          ...(prev.contact_kyc || {}),
          state: selectedState?.label ?? "",
          state_id: selectedId,
          city: "",
          city_id: "",
        },
      }));
    },
    [states, setSelectedStateId],
  );

  const handleCitySelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const cityId = e.target.value;
      const selectedCity = cities.find((city) => String(city.id) === cityId);
      setFormData((prev) => ({
        ...prev,
        contact_kyc: {
          ...(prev.contact_kyc || {}),
          city_id: cityId,
          city: selectedCity?.label ?? "",
        },
      }));
    },
    [cities],
  );

  const sourceAcquisitionOptions = useMemo(
    () => buildMasterOptions(donationMasters || [], "Source Acquisition"),
    [donationMasters],
  );

  const industrySectorOptions = useMemo(
    () => buildMasterOptions(donationMasters || [], "Industry Sector"),
    [donationMasters],
  );

  const preferredCauseOptions = useMemo(
    () => buildMasterOptions(donationMasters || [], "Preferred Cause"),
    [donationMasters],
  );

  const donationTypeOptions = useMemo(
    () => buildMasterOptions(donationMasters || [], "Donation Type"),
    [donationMasters],
  );

  const mergeOpts = (staticOpts: any[], key: string) => {
    const dbItems = dropdowns[key as keyof typeof dropdowns] || [];
    return mergeDropdownOptions(staticOpts, dbItems);
  };

  const validateTab = (): { valid: boolean; firstError: string | null } =>
    validateDonorTab(activeTab, formData, setErrors);

  const getTabData = (tabIndex: number) => getDonorTabData(tabIndex, formData);

  const handleSaveAndNext = async () => {
    if (activeTab === 0 || activeTab === 1 || activeTab === 4) {
      const { valid, firstError } = validateTab();
      if (!valid) {
        showErrorAlert("Validation Error", firstError ?? "Please fill all required fields");
        return;
      }
    }
    const success = await handleSave(false);
    if (success && activeTab < TABS.length - 1) {
      setActiveTab((t) => t + 1);
    }
  };

  const handleSave = async (navigateAfter = true) => {
    if (activeTab === 0 || activeTab === 1 || activeTab === 4) {
      const { valid, firstError } = validateTab();
      if (!valid) {
        showErrorAlert("Validation Error", firstError ?? "Please fill all required fields");
        return false;
      }
    }

    if (activeTab === 2) {
      const accounts = formData.bank_details?.bank_accounts || [];
      const hasDraftValues = [
        "bank_name", "branch", "account_holder_name", "account_number", "ifsc_code",
      ].some((field) => String(bankDraft?.[field] || "").trim() !== "");

      if (accounts.length === 0 || hasDraftValues) {
        const { valid, errors: draftErrors } = validateBankAccountDraft(bankDraft);
        if (!valid) {
          const firstMsg = Object.values(draftErrors)[0] || "Please fill all required fields correctly.";
          showErrorAlert("Bank Details", firstMsg);
          return false;
        }
        if (hasDraftValues) {
          showErrorAlert("Bank Details", "Please click 'Save Account' to add your bank details before proceeding.");
          return false;
        }
      }
    }

    if (activeTab === 3) {
      const docs = formData.documents || [];
      const hasDraftValues = !!documentDraft.file_name;

      if (docs.length === 0 || hasDraftValues) {
        const { valid, errors: draftErrors } = validateDocumentDraft(documentDraft);
        if (!valid) {
          const firstMsg = Object.values(draftErrors)[0] || "Please upload a document.";
          showErrorAlert("Documents", firstMsg);
          return false;
        }
        if (hasDraftValues) {
          showErrorAlert("Documents", "Please click 'Save Document' to add your document before proceeding.");
          return false;
        }
      }
    }

    // If CSR donor, enforce CSR required fields before final save from any tab
    const isCsr = formData.donor_profile?.donor_type === "CSR";
    if (isCsr && navigateAfter) {
      const csrValidation = validateDonorTab(4, formData, setErrors);
      if (!csrValidation.valid) {
        showErrorAlert(
          "CSR Details Required",
          `CSR donor requires CSR Details to be filled. ${csrValidation.firstError ?? "Please complete the CSR Details tab."}`,
        );
        setActiveTab(4);
        return false;
      }
    }

    if (activeTab > 0 && !donorId) {
      showErrorAlert("Save Error", "Please save the Donor Profile first.");
      return false;
    }

    setIsSubmitting(true);
    try {
      let ids: { donorId: number | string | null; donationId: number | string | null } | null = null;

      if (activeTab <= 3) {
        ids = await saveTab(activeTab, donorId, null, getTabData(activeTab));
      } else if (activeTab === 4) {
        ids = await saveTab(4, donorId, null, formData.csr_details || {});
        if (ids) {
          await saveTab(5, ids.donorId || donorId, null, formData.mou_details || {});
        }
      }

      if (ids) {
        if (ids.donorId) setDonorId(ids.donorId);
        await handleSuccessResponse("Tab details", "saved", null);
        if (ids.donorId && !donorId) {
          navigate(`/apps/donor/edit/${ids.donorId}`, { replace: true, state: { isCreate: true } });
        }
        if (navigateAfter) navigate("/apps/donor");
        return true;
      }
      return false;
    } catch (error) {
      handleErrorResponse("Tab details", "save", error);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Loading state ── */
  if (isFetching) {
    return (
      <div className="flex justify-center items-center h-64">
        <Preloader />
      </div>
    );
  }

  /* ── View mode: rich read-only UI ── */
  if (isView) {
    return (
      <>
        <PageBreadcrumb
          title="Donor Details"
          name="Donor Details"
          breadCrumbItems={["Home", "Donors", "Donor Details"]}
        />
        <div className="mt-6">
          <DonorViewPage formData={formData} editId={editId} />
        </div>
      </>
    );
  }

  /* ── Edit / Create mode ── */
  const isCsrDonor = formData.donor_profile?.donor_type === "CSR";
  const visibleTabs = TABS.filter((tab) => (tab.id === 4 ? isCsrDonor : true));

  const tabProps = {
    formData,
    setFormData,
    errors,
    isView: false,
    handleChange,
    handleNestedChange,
    mergeOpts,
    sourceAcquisitionOptions,
    industrySectorOptions,
    preferredCauseOptions,
    donationTypeOptions,
    selectedStateId,
    handleStateSelect,
    states,
    handleCitySelect,
    cities,
    bankDraft,
    setBankDraft,
    editingBankIndex,
    setEditingBankIndex,
    documentDraft,
    setDocumentDraft,
    editingDocumentIndex,
    setEditingDocumentIndex,
    setErrors,
  };

  const renderTab = () => {
    switch (activeTab) {
      case 0: return <DonorProfileTab {...tabProps} />;
      case 1: return <ContactComplianceTab {...tabProps} />;
      case 2: return <BankFinancialTab {...tabProps} />;
      case 3: return <DocumentsTab {...tabProps} />;
      case 4: return <CSRDetailsTab {...tabProps} />;
      default: return null;
    }
  };

  const breadcrumbName = isCreateMode ? "Create Donor" : "Edit Donor";

  return (
    <CreateShell
      title={breadcrumbName}
      breadCrumbItems={["Home", "Donors", breadcrumbName]}
      isFetching={isFetching}
    >
      {/* Tab navigation card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200/80 dark:border-gray-700 shadow-sm overflow-hidden mt-6 mb-6">
        <div className="flex border-b border-gray-200/80 dark:border-gray-700 px-6 pt-3 bg-gray-50/50 dark:bg-gray-900/30 gap-1 overflow-x-auto">
          {visibleTabs.map((tab) => {
            const isCurrent = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all rounded-t-xl relative whitespace-nowrap ${
                  isCurrent
                    ? "border-primary text-primary bg-white dark:bg-gray-800 shadow-2xs -mb-px"
                    : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                <i className={`${tab.icon} text-base`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <form onSubmit={(e) => e.preventDefault()} className="space-y-6 pb-10">
        {renderTab()}

        {/* Actions bar */}
        <div className="flex justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200/80 dark:border-gray-700 mt-6">
          <button
            type="button"
            onClick={() => navigate("/apps/donor")}
            className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
          >
            Cancel
          </button>
          <div className="flex items-center gap-3">
            {activeTab > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab((t) => t - 1)}
                className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs flex items-center gap-1.5"
              >
                <i className="mgc_arrow_left_line text-base" />
                <span>Previous</span>
              </button>
            )}
            {activeTab < visibleTabs.length - 1 ? (
              <button
                type="button"
                onClick={handleSaveAndNext}
                disabled={isSubmitting}
                className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
              >
                {isSubmitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                )}
                <span>Save & Next</span>
                <i className="mgc_arrow_right_line text-base" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={isSubmitting}
                className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
              >
                {isSubmitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                )}
                <i className="mgc_save_line text-base" />
                <span>Save Changes</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </CreateShell>
  );
};

export default DonorCreate;
