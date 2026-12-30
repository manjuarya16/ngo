import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import CreateShell from "./CreateShell";
import { useDonationStore } from "@/store/donationStore";
import { useDonationMasterStore } from "@/store/donationMasterStore";
import { useStockMasterStore } from "@/store/stockMasterStore";
import { useStockStore } from "@/store/stockStore";
import { useAssetStore } from "@/store/assetStore";
import { useProjectManagementStore } from "@/store/projectManagementStore";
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
import type { Donation } from "@/interface/donationInterface";
import {
  downloadTextFile,
  convertNumberToWords,
  downloadReportPdf as downloadReportPdfUtil,
  downloadReceiptPdf as downloadReceiptPdfUtil,
  generateReceiptPdfBase64,
  exportDonationData,
  shareDonorProfile as shareDonorProfileUtil,
} from "./donationExportUtils";
import { validateTab as validateTabUtil } from "./validation";
import {
  clearDonationTabFields,
  buildPaymentRemarks,
  buildCurrentPaymentRow,
  getPrimaryDonationSnapshot as getPrimaryDonationSnapshotUtil,
  buildPaymentRows as buildPaymentRowsUtil,
  getReceiptAmount,
  isCsrDonation as isCsrDonationUtil,
  getDonationAmount as getDonationAmountUtil,
  buildReceiptRows as buildReceiptRowsUtil,
  getTabData as getTabDataUtil,
} from "./donationBusinessLogic";
import {
  masterName,
  buildDonationMasterHierarchy,
  buildDonationCategoryOptions,
  buildDonationTypeOptions,
  buildMasterOptionsByCategory,
  isInKindDonationType,
  isMonetaryDonationType,
  filterInKindItems,
  isConsumableStockItem,
  buildConsumableItemsFromStockMaster,
  buildNonConsumableItemsFromAssetCategories,
  dbOpts,
  mergeOpts,
} from "./donationUILogic";
import {
  addDonationRow,
  editDonationPaymentRow,
  removeDonationPaymentRow,
  addReceiptRow,
} from "./donationRowOperations";
import DonationsPaymentsTab from "./components/tabs/DonationsPaymentsTab";
import ReceiptsReportsTab from "./components/tabs/ReceiptsReportsTab";
import {
  DONATION_CATEGORY_FALLBACK,
  TABS,
  emptyForm,
  statusColor,
} from "./components/constants";

/* ─────────────────────────────────────
   TAB DEFINITIONS for Donations only
───────────────────────────────────── */
const DonationsCreate = () => {
  const navigate = useNavigate();
  const { id: editId } = useParams<{ id?: string }>();
  const location = useLocation();
  const isView = window.location.pathname.includes("/detail/");
  const locationState = (location.state || {}) as {
    donorId?: number;
    donorName?: string;
    organization?: string;
  };

  const {
    selectedDonation,
    donors,
    loading,
    dropdowns,
    dropdownsLoading,
    getDonationById,
    getAllDonors,
    addDonation,
    updateDonation,
    fetchAllDropdowns,
    resetSelectedDonation,
  } = useDonationStore();

  const [activeTab, setActiveTab] = useState(0);
  const [formData, setFormData] = useState<Donation>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [isFetching, setIsFetching] = useState(false);
  const {
    states,
    cities,
    selectedStateId,
    setSelectedStateId,
    setStates,
    setCities,
  } = useLocationDropdowns();
  const { masters: donationMasters, getAllMasters } = useDonationMasterStore();
  const { masters: stockMasters, getAllMasters: getAllStockMasters } =
    useStockMasterStore();
  const {
    items: stockItems,
    getItems: getStockItems,
    benefitCategories,
    fetchBenefitCategories,
  } = useStockStore();
  const { assetItems, fetchAssetItems } = useAssetStore();
  const {
    projects,
    loading: projectsLoading,
    getAllProjects,
  } = useProjectManagementStore();
  const [showItemsModal, setShowItemsModal] = useState(false);
  const [selectedItemsMap, setSelectedItemsMap] = useState<Record<string, any>>(
    {},
  );
  const [itemsFilter, setItemsFilter] = useState("");

  const [donorId, setDonorId] = useState<number | string | null>(
    editId || null,
  );
  const [donationId, setDonationId] = useState<number | string | null>(null);

  /* Sub-tab states */
  const [pledgeSubTab, setPledgeSubTab] = useState(0); // 0=Pledges, 1=Follow-ups, 2=Meetings, 3=Calls, 4=Emails
  const [receiptSubTab, setReceiptSubTab] = useState(0); // 0=Receipts, 1=CSR Reports, 2=CSR Reports
  const [editingDonationIndex, setEditingDonationIndex] = useState<
    number | null
  >(null);

  /* ── load dropdowns + record ── */
  useEffect(() => {
    // Run all essential dropdown/master fetches in parallel — avoids connection pool
    // starvation on Azure PostgreSQL where each request holds one connection.
    // Stock items and asset items are heavy fetches; defer them until the In-Kind tab is opened.
    Promise.all([
      fetchAllDropdowns(),
      getAllMasters(),
      getAllDonors(),
      getAllStockMasters(),
      getAllProjects(),
    ]);

    if (editId) {
      setIsFetching(true);
      resetSelectedDonation();
      getDonationById(editId).finally(() => setIsFetching(false));
    } else {
      resetSelectedDonation();
      const newForm = emptyForm();
      // Pre-populate from donor listing "Add Donation" button
      if (locationState.donorId) {
        setDonorId(locationState.donorId);
        newForm.donor_name = locationState.donorName || "";
        newForm.organization = locationState.organization || "";
      }
      setFormData(newForm);
      if (!locationState.donorId) {
        setDonorId(null);
      }
      setDonationId(null);
      setSelectedStateId("");
      setCities([]);
    }
  }, [editId, isView, navigate]);

  /* ── lazy-load stock/asset items when the in-kind modal is first opened ── */
  const inkindLoadedRef = useRef(false);
  useEffect(() => {
    if (showItemsModal && !inkindLoadedRef.current) {
      inkindLoadedRef.current = true;
      Promise.all([
        getStockItems(),
        fetchAssetItems(),
        fetchBenefitCategories(),
      ]);
    }
  }, [showItemsModal]);

  /* ── populate form on edit ── */
  useEffect(() => {
    if (selectedDonation && editId) {
      const populatedForm: Donation = {
        ...emptyForm(),
        ...selectedDonation,
        branch_id: selectedDonation.branch_id ? String(selectedDonation.branch_id) : "",
        donation_id: (selectedDonation as any).donation_id || editId,
        is_project_specific: Boolean(
          selectedDonation.is_project_specific ||
            selectedDonation.restricted_project_id,
        ),
        anonymous_donor: selectedDonation.donor_name === "Anonymous Donor" ? "Yes" : "No",
        donor_profile: {
          ...(emptyForm().donor_profile || {}),
          ...(selectedDonation.donor_profile || {}),
        },
        contact_kyc: {
          ...(emptyForm().contact_kyc || {}),
          ...(selectedDonation.contact_kyc || {}),
        },
        bank_details: {
          ...(emptyForm().bank_details || {}),
          ...(selectedDonation.bank_details || {}),
        },
        csr_details: {
          ...(emptyForm().csr_details || {}),
          ...(selectedDonation.csr_details || {}),
        },
        mou_details: {
          ...(emptyForm().mou_details || {}),
          ...(selectedDonation.mou_details || {}),
        },
        documents: selectedDonation.documents || [],
        donations: selectedDonation.donations || [],
        pledges: selectedDonation.pledges || [],
        communications: selectedDonation.communications || [],
        donation_items: selectedDonation.donation_items || [],
        payment_transactions: selectedDonation.payment_transactions || [],
        receipts: selectedDonation.receipts || [],
      };

      if (
        (populatedForm.donations && populatedForm.donations.length > 0) ||
        (populatedForm.donation_items && populatedForm.donation_items.length > 0)
      ) {
        setFormData(clearDonationTabFields(populatedForm));
      } else {
        setFormData(populatedForm);
      }

      setDonorId(selectedDonation.id || null);
      setDonationId((selectedDonation as any).donation_id || editId || null);
    }
  }, [selectedDonation, editId]);

  /* ── helpers for building dropdown options ── */
  const dbOptsCallback = (key: keyof typeof dropdowns) =>
    dbOpts(dropdowns, key);

  const mergeOptsCallback = (
    staticOpts: { label: string; value: string }[],
    key: any,
  ) => mergeOpts(dropdowns, staticOpts, key as keyof typeof dropdowns);

  const donationMasterHierarchy = useMemo(
    () => buildDonationMasterHierarchy(donationMasters || []),
    [donationMasters],
  );

  const donationCategoryOptions = useMemo(
    () =>
      buildDonationCategoryOptions(donationMasterHierarchy, mergeOptsCallback),
    [donationMasterHierarchy],
  );

  const donationTypeOptions = useMemo(
    () => buildDonationTypeOptions(donationMasters || [], mergeOptsCallback),
    [donationMasters],
  );

  const sourceAcquisitionOptions = useMemo(
    () =>
      buildMasterOptionsByCategory(donationMasters || [], "Source Acquisition"),
    [donationMasters],
  );

  const industrySectorOptions = useMemo(
    () =>
      buildMasterOptionsByCategory(donationMasters || [], "Industry Sector"),
    [donationMasters],
  );

  const preferredCauseOptions = useMemo(
    () =>
      buildMasterOptionsByCategory(donationMasters || [], "Preferred Cause"),
    [donationMasters],
  );

  const isInKindDonation = useMemo(
    () => isInKindDonationType(formData.donation_category),
    [formData.donation_category],
  );

  const isMonetaryDonation = useMemo(
    () => isMonetaryDonationType(formData.donation_category),
    [formData.donation_category],
  );

  const projectOptions = useMemo(
    () =>
      (projects || [])
        .map((project: any) => ({
          label:
            project.project_name ||
            project.name ||
            project.project_code ||
            `Project ${project.id || project.project_id}`,
          value: String(project.project_id || ""),
        }))
        .filter((project) => project.value),
    [projects],
  );

  const filteredInKindItems = useMemo(
    () => filterInKindItems(donationMasterHierarchy.inKindItems, itemsFilter),
    [donationMasterHierarchy.inKindItems, itemsFilter],
  );

  // Consumable items from Stock Master, including all leaf sub-types.
  const consumableItems = useMemo(
    () => buildConsumableItemsFromStockMaster(stockMasters || []),
    [stockMasters],
  );

  // Non-consumable items from Asset Items (quantity-tracked, under asset_items table)
  const nonConsumableItems = useMemo(
    () => buildNonConsumableItemsFromAssetCategories(assetItems),
    [assetItems],
  );

  useEffect(() => {
    if (states.length > 0 && formData.contact_kyc?.state) {
      const matchedState = states.find(
        (item) => item.label === formData.contact_kyc?.state,
      );
      if (matchedState) {
        setSelectedStateId(matchedState.value);
      }
    }
  }, [states, formData.contact_kyc?.state, setSelectedStateId]);

  /* ────────────────────────────
     CHANGE HANDLERS
  ──────────────────────────── */
  const handleChange = createHandleChange(setFormData, errors, setErrors);

  const handleDonorSelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedId = e.target.value;
      setDonorId(selectedId || null);
      if (selectedId) {
        const selectedDonor = donors.find(
          (donor: any) => String(donor.id) === selectedId,
        );
        if (selectedDonor) {
          setFormData((prev) => ({
            ...prev,
            donor_name: selectedDonor.donor_name || prev.donor_name,
            organization: selectedDonor.organization || prev.organization,
          }));
        }
      }
      if (errors.donor_name)
        setErrors((prev) => {
          const n = { ...prev };
          delete n.donor_name;
          return n;
        });
    },
    [donors, errors],
  );

  const handleNestedChange = createHandleNestedChange(setFormData);

  const handleStateSelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedId = e.target.value;
      const selectedState = states.find((item) => item.value === selectedId);
      setSelectedStateId(selectedId);
      setFormData((prev) => ({
        ...prev,
        contact_kyc: {
          ...(prev.contact_kyc || {}),
          state: selectedState?.label ?? "",
          city: "",
        },
      }));
    },
    [states],
  );

  const handleCitySelect = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const cityName = e.target.value;
      setFormData((prev) => ({
        ...prev,
        contact_kyc: {
          ...(prev.contact_kyc || {}),
          city: cityName,
        },
      }));
    },
    [],
  );

  /* array row helpers */
  const addRow = (section: keyof Donation, template: any) =>
    setFormData((prev) => ({
      ...prev,
      [section]: [...((prev[section] as any[]) || []), { ...template }],
    }));

  const updateRow = (
    section: keyof Donation,
    idx: number,
    field: string,
    value: any,
  ) =>
    setFormData((prev) => {
      const arr = [...((prev[section] as any[]) || [])];
      arr[idx] = { ...arr[idx], [field]: value };
      return { ...prev, [section]: arr };
    });

  const removeRow = (section: keyof Donation, idx: number) =>
    setFormData((prev) => ({
      ...prev,
      [section]: ((prev[section] as any[]) || []).filter(
        (_: any, i: number) => i !== idx,
      ),
    }));

  const clearFormDonationFields = clearDonationTabFields;

  const buildPaymentRemarksFn = (baseRemarks = "") =>
    buildPaymentRemarks(formData, baseRemarks);

  const buildCurrentPaymentRowFn = () => buildCurrentPaymentRow(formData);

  const getPrimaryDonationSnapshot = () =>
    getPrimaryDonationSnapshotUtil(formData);

  const buildPaymentRows = () => buildPaymentRowsUtil(formData);

  const getReceiptAmountFn = (row: any) => getReceiptAmount(row, formData);

  const isCsrDonation = (donation: any) => isCsrDonationUtil(donation);

  const getDonationAmount = (donation: any, payment?: any) =>
    getDonationAmountUtil(donation, formData, payment);

  const buildReceiptRows = () => buildReceiptRowsUtil(formData);

  /* WRAPPER: add donation row to state */
  const addDonationRowToState = () => {
    addDonationRow({
      editingDonationIndex,
      formData,
      setFormData,
      setEditingDonationIndex,
      setErrors,
      clearFormDonationFields,
      buildCurrentPaymentRowFn,
    });
  };

  /* WRAPPER: edit donation payment row */
  const editDonationPaymentRowFn = (idx: number) => {
    editDonationPaymentRow(idx, formData, setFormData, setEditingDonationIndex);
  };

  /* WRAPPER: add receipt row */
  const addReceiptRowFn = () => {
    addReceiptRow(
      formData,
      setFormData,
      addRow,
      getPrimaryDonationSnapshot,
      isCsrDonation,
    );
  };

  /* WRAPPER: validate active tab */
  const validateTabFn = (): { valid: boolean; firstError: string | null } => {
    const errs = validateTabUtil(activeTab, donorId, formData);
    setErrors(errs);
    const firstError = Object.values(errs)[0] ?? null;
    return { valid: Object.keys(errs).length === 0, firstError };
  };

  /* WRAPPER: get tab data */
  const getTabDataFn = (tabIndex: number) =>
    getTabDataUtil(tabIndex, formData, getPrimaryDonationSnapshot);

  /* WRAPPER: remove donation payment row */
  const removeDonationPaymentRowFn = (idx: number) => {
    removeDonationPaymentRow(
      idx,
      formData,
      setFormData,
      setEditingDonationIndex,
    );
  };

  /* ────────────────────────────
     EXPORT & DOWNLOAD WRAPPERS
  ──────────────────────────── */
  const exportDonorData = () => exportDonationData(formData);

  const printDonorProfile = () => window.print();

  const shareDonorProfile = async () => shareDonorProfileUtil(formData);

  const downloadReport = (reportName: string) => {
    const lines = [
      reportName,
      `Donor: ${formData.donor_name || "-"}`,
      `Donation No: ${formData.receipt_no || "-"}`,
      `Donation Date: ${formData.donation_date || "-"}`,
      `Amount: INR ${formData.amount || 0}`,
      `Payment Status: ${formData.payment_status || "-"}`,
      `Receipts: ${(formData.receipts || []).length}`,
      `Pledges: ${(formData.pledges || []).length}`,
      `Communications: ${(formData.communications || []).length}`,
    ];
    downloadTextFile(
      `${reportName.toLowerCase().replace(/\s+/g, "-")}.txt`,
      lines.join("\n"),
    );
  };

  const downloadReportPdf = (reportName: string) =>
    downloadReportPdfUtil(
      formData,
      reportName,
      getPrimaryDonationSnapshot,
      getDonationAmount,
      isCsrDonation,
    );

  const downloadReceiptPdf = (receipt?: any) =>
    downloadReceiptPdfUtil(
      formData,
      receipt,
      getPrimaryDonationSnapshot,
      convertNumberToWords,
    );

  const handleSaveAndNext = async () => {
    const { valid, firstError } = validateTabFn();
    if (!valid) {
      showErrorAlert(
        "Validation Error",
        firstError || "Please fill all required fields",
      );
      return;
    }
    const success = await handleSave(false);
    if (success) {
      if (activeTab < TABS.length - 1) {
        setActiveTab((t) => t + 1);
      }
    }
  };

  const handleSave = async (navigateAfter = true) => {
    if (isSubmittingRef.current) return false;

    if (!donorId) {
      showErrorAlert(
        "Save Error",
        "Please select a donor before saving the donation.",
      );
      return false;
    }

    if (activeTab === 1 && !donationId) {
      showErrorAlert(
        "Save Error",
        "Please save the donation details in the 'Donations & Payments' tab first.",
      );
      return false;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const { saveTab } = useDonationStore.getState();
      let ids: {
        donorId: number | string | null;
        donationId: number | string | null;
      } | null = null;

      if (activeTab === 0) {
        ids = await saveTab(6, donorId, donationId, getTabDataFn(5));
        const nextDonationId = ids?.donationId || donationId;
        if (ids && nextDonationId) {
          const isProj = Boolean(
            formData.is_project_specific ||
              (formData.donations || [])[0]?.is_project_specific,
          );
          const projId =
            (formData.is_project_specific
              ? formData.restricted_project_id
              : null) ||
            (formData.donations || [])[0]?.restricted_project_id ||
            null;

          const items = (formData.donation_items || []).map((item: any) => ({
            ...item,
            is_project_specific: isProj,
            restricted_project_id: isProj ? projId : null,
            estimated_value:
              item.estimated_value === "" ||
              item.estimated_value === undefined ||
              item.estimated_value === null
                ? null
                : Number(item.estimated_value),
          }));
          const payments = buildPaymentRows();
          // Check if there are any MONETARY donations in the list
          const hasMonetaryDonations = (formData.donations || []).some(
            (d: any) =>
              !String(d.donation_category || "")
                .toLowerCase()
                .includes("kind"),
          );

          // Save in-kind items if any exist
          if (items.length > 0) {
            const itemsResult = await saveTab(
              9,
              ids.donorId || donorId,
              nextDonationId,
              items,
            );
            if (!itemsResult) {
              return false;
            }
          }

          // Save payment transactions for ANY monetary donations
          // (don't skip just because in-kind items were added)
          if (hasMonetaryDonations && payments.length > 0) {
            await saveTab(10, ids.donorId || donorId, nextDonationId, payments);
          }

          // Auto-generate and save receipt (Tab 11) to trigger the Thank You email
          const receiptRows = buildReceiptRows();
          // If no receipts in formData yet, create a default receipt from the donation snapshot
          const snapshot = getPrimaryDonationSnapshot();
          const finalReceiptRows = receiptRows.length > 0 ? receiptRows : [{
            donation_no: snapshot?.receipt_no || "",
            receipt_number: `RCPT-${Date.now().toString().slice(-6)}`,
            receipt_date: new Date().toISOString().slice(0, 10),
            amount: snapshot?.amount || formData.amount || 0,
            receipt_for_csr: false,
            notes: "",
            receipt_pdf: "",
            section_80g_ref: "",
          }];
          let pdfBase64 = "";
          try {
            const firstReceipt = finalReceiptRows[0] || {};
            pdfBase64 = generateReceiptPdfBase64(
              formData,
              firstReceipt,
              getPrimaryDonationSnapshot,
              convertNumberToWords
            );
          } catch (err) {
            console.error("Error generating base64 receipt pdf", err);
          }
          await saveTab(11, ids.donorId || donorId, nextDonationId, {
            receipts: finalReceiptRows,
            pdfBase64: pdfBase64,
          });

        }
      } else if (activeTab === 1) {
        // Tab 11 (Receipts) — manual save from Receipts tab
        const receiptRows = buildReceiptRows();
        // If no receipts in formData yet, create a default one
        const snapshot = getPrimaryDonationSnapshot();
        const finalReceiptRows = receiptRows.length > 0 ? receiptRows : [{
          donation_no: snapshot?.receipt_no || "",
          receipt_number: `RCPT-${Date.now().toString().slice(-6)}`,
          receipt_date: new Date().toISOString().slice(0, 10),
          amount: snapshot?.amount || formData.amount || 0,
          receipt_for_csr: false,
          notes: "",
          receipt_pdf: "",
          section_80g_ref: "",
        }];
        let pdfBase64 = "";
        try {
          const firstReceipt = finalReceiptRows[0] || {};
          pdfBase64 = generateReceiptPdfBase64(
            formData,
            firstReceipt,
            getPrimaryDonationSnapshot,
            convertNumberToWords
          );
        } catch (err) {
          console.error("Error generating base64 receipt pdf", err);
        }

        const payload = {
          receipts: finalReceiptRows,
          pdfBase64: pdfBase64,
        };

        ids = await saveTab(11, donorId, donationId, payload);
      }

      if (ids) {
        if (ids.donorId) setDonorId(ids.donorId);
        if (ids.donationId) setDonationId(ids.donationId);

        await handleSuccessResponse("Tab details", "saved", null);

        if (navigateAfter) {
          navigate("/apps/donations");
        } else {
          if (ids && ids.donationId) {
            // Re-fetch donation to get generated IDs (like donation_items ids)
            await getDonationById(ids.donationId);
          }

          if (ids && ids.donationId && !donationId) {
            setDonationId(ids.donationId);
          }
        }
        return true;
      }
      return false;
    } catch (error) {
      handleErrorResponse("Tab details", "save", error);
      return false;
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isFetching) {
    return (
      <div className="flex justify-center items-center h-64">
        <Preloader />
      </div>
    );
  }

  /* ─── TAB RENDERER ─── */
  const tabProps = {
    formData,
    setFormData,
    errors,
    donorId,
    handleDonorSelect,
    isView,
    loading,
    donors,
    handleChange,
    isInKindDonation,
    isMonetaryDonation,
    donationCategoryOptions,
    donationTypeOptions,
    sourceAcquisitionOptions,
    industrySectorOptions,
    preferredCauseOptions,
    dropdownsLoading,
    projectOptions,
    projectsLoading,
    mergeOpts: mergeOptsCallback,
    addDonationRow: addDonationRowToState,
    editingDonationIndex,
    statusColor,
    editDonationPaymentRow: editDonationPaymentRowFn,
    removeDonationPaymentRow: removeDonationPaymentRowFn,
    removeRow,
    showItemsModal,
    setShowItemsModal,
    selectedItemsMap,
    setSelectedItemsMap,
    itemsFilter,
    setItemsFilter,
    filteredInKindItems,
    consumableItems,
    nonConsumableItems,
    addRow,
    donationMasterHierarchy,
    masterName,
    receiptSubTab,
    setReceiptSubTab,
    addReceiptRow: addReceiptRowFn,
    getPrimaryDonationSnapshot,
    isCsrDonation,
    getDonationAmount,
    downloadReceiptPdf,
    downloadReportPdf,
    updateRow,
    exportDonorData,
    printDonorProfile,
    shareDonorProfile,
  };

  const renderTab = () => {
    switch (activeTab) {
      case 0:
        return <DonationsPaymentsTab {...tabProps} />;
      case 1:
        return <ReceiptsReportsTab {...tabProps} />;
      default:
        return null;
    }
  };

  const mode = isView ? "View" : editId ? "Edit" : "Add";

  /* ═══════════════════════════════════════
     RENDER
  ═══════════════════════════════════════ */
  return (
    <CreateShell
      title={`${mode} Donation`}
      breadCrumbItems={["Home", "Donations", `${mode} Donation`]}
    >
      <div className="mt-6">
        {/* ── FLAT NUMBERED TAB BAR ── */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl mb-5 shadow-sm">
          <div className="overflow-x-auto">
            <div className="flex items-center min-w-max">
              {TABS.map((tab, index) => (
                <button
                  key={tab.id}
                  type="button"
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all rounded-t-xl relative whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-primary text-primary bg-white dark:bg-gray-800 shadow-2xs -mb-px"
                      : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-xs font-bold ${
                      activeTab === tab.id
                        ? "bg-primary text-white"
                        : activeTab > tab.id
                          ? "bg-green-500 text-white"
                          : "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400"
                    }`}
                  >
                    {activeTab > tab.id ? (
                      <i className="mgc_check_line text-[10px]" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── TAB CONTENT ── */}
        <div className="mb-6">{renderTab()}</div>

        {/* ── ACTION BUTTONS ── */}
        <div className="bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 rounded-xl p-6 shadow-sm">
          {!isView && (
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => setActiveTab((t) => Math.max(0, t - 1))}
                disabled={activeTab === 0}
                className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <i className="mgc_arrow_left_line text-base" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/apps/donations")}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
                >
                  Cancel
                </button>
                {activeTab === 0 && (
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    disabled={isSubmitting || loading}
                    className="px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm disabled:opacity-60 flex items-center gap-2"
                  >
                    {(isSubmitting || loading) && (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    )}
                    <span>Save & Proceed</span>
                    <i className="mgc_arrow_right_line text-base" />
                  </button>
                )}
              </div>
            </div>
          )}

          {isView && (
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => setActiveTab((t) => Math.max(0, t - 1))}
                disabled={activeTab === 0}
                className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <i className="mgc_arrow_left_line text-base" />
                <span>Previous</span>
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/apps/donations")}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs"
                >
                  Back to List
                </button>
                {editId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/apps/donations/edit/${editId}`)}
                    className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary hover:bg-primary/90 transition shadow-sm flex items-center gap-1.5"
                  >
                    <i className="mgc_edit_line text-base" />
                    <span>Edit Record</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveTab((t) => Math.min(TABS.length - 1, t + 1))
                }
                disabled={activeTab === TABS.length - 1}
                className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <span>Next</span>
                <i className="mgc_arrow_right_line text-base" />
              </button>
            </div>
          )}
        </div>

        {/* ── Footer Note ── */}
        <p className="text-xs text-gray-400 mt-3">
          <span className="text-red-500">*</span> Fields marked with asterisk (
          <span className="text-red-500">*</span>) are mandatory.
        </p>
      </div>
    </CreateShell>
  );
};

export default DonationsCreate;
