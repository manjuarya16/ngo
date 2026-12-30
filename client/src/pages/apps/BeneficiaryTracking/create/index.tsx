import React, { useEffect, useState } from "react";
import { PageBreadcrumb } from "@/components";
import {
  getBeneficiaries,
  getBeneficiaryById,
} from "../../../../services/beneficiaryService";
import { useBeneficiaryTrackingStore } from "@/store/beneficiaryTrackingStore";
import { useStockStore } from "@/store/stockStore";
import { useAuthStore } from "@/store";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
  showErrorAlert,
  showWarningAlert,
  showSuccessAlert,
} from "@/utils/swalAlert";
import { useParams, useNavigate } from "react-router-dom";
import { validateBeneficiaryTrackingForm } from "./validation";
import type { BeneficiaryTrackingFormState } from "@/interface/beneficiaryTrackingInterface";
import { detectUnit } from "@/helpers";
import { BeneficiaryTrackingFormFields } from "./fields";

const BeneficiaryTrackingCreate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    createTrackingRecord,
    deleteTrackingRecord,
    getBeneficiaryTrackingHistory,
    updateTrackingRecord,
  } = useBeneficiaryTrackingStore();
  const { user: currentUser } = useAuthStore();
  const [beneficiarySearch, setBeneficiarySearch] = useState("");
  const [beneficiary, setBeneficiary] = useState<any>(null);
  const [beneficiaryLoading, setBeneficiaryLoading] = useState(false);
  const [beneficiaryError, setBeneficiaryError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  const {
    benefitCategories: categories,
    fetchBenefitCategories,
    benefitItems: items,
    fetchBenefitItems,
    items: stockItems,
    getItems: fetchStockItems,
  } = useStockStore();

  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedItem, setSelectedItem] = useState<number | null>(null);
  const [stockEntryType, setStockEntryType] = useState<string>("");
  const [quantity, setQuantity] = useState<number | string | "">("");
  const [unit, setUnit] = useState<string>("");
  const [distributionDate, setDistributionDate] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [remarks, setRemarks] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<string>("Cash");
  const [source, setSource] = useState<string>("Beneficiary");

  const [history, setHistory] = useState<any[]>([]);
  const [editingHistoryIndex, setEditingHistoryIndex] = useState<number | null>(
    null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const inFlightRef = React.useRef(false);

  const filteredCategories = categories;

  useEffect(() => {
    fetchBenefitCategories();
    fetchStockItems();
  }, [fetchBenefitCategories, fetchStockItems]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [historyRes, bres] = await Promise.all([
          getBeneficiaryTrackingHistory(id as string),
          getBeneficiaries(),
        ]);

        const historyData = historyRes.data.data || [];
        if (!historyData.length) return;

        const rec = historyData[0];
        const beneficiaryList = bres.data.data || [];
        const found = beneficiaryList.find(
          (b: any) => String(b.beneficiary_id) === String(id),
        );

        if (found) {
          setBeneficiary(found);
          setBeneficiarySearch(found.beneficiary_code || "");
        } else {
          setBeneficiary({
            beneficiary_id: rec.beneficiary_id,
            beneficiary_code: rec.beneficiary_code || "",
            first_name: rec.first_name || "",
            middle_name: rec.middle_name || "",
            last_name: rec.last_name || "",
            mobile_no: rec.mobile_no || "",
            village: rec.village || "",
          });
          setBeneficiarySearch(rec.beneficiary_code || "");
        }

        setSelectedCategory(
          !isNaN(Number(rec.benefit_category_id))
            ? Number(rec.benefit_category_id)
            : null,
        );
        setSelectedItem(
          !isNaN(Number(rec.benefit_item_id))
            ? Number(rec.benefit_item_id)
            : null,
        );
        setQuantity(
          !isNaN(Number(rec.quantity)) && rec.quantity !== ""
            ? Number(rec.quantity)
            : "",
        );
        setUnit(rec.unit || "");
        setDistributionDate(
          rec.distribution_date
            ? rec.distribution_date.slice(0, 10)
            : new Date().toISOString().slice(0, 10),
        );
        setRemarks(rec.remarks || "");
        setSource(rec.source || "");
        setEditingHistoryIndex(0);

        setHistory(
          historyData.map((item: any) => ({
            category_id: item.benefit_category_id,
            item_id: item.benefit_item_id,
            item_name: item.benefit_item_name || "",
            quantity: item.quantity,
            unit:
              item.unit && item.unit !== "Piece" && item.unit !== "Pcs"
                ? item.unit
                : detectUnit(
                  item.benefit_category_name || "",
                  item.benefit_item_name || "",
                ),
            distribution_date: item.distribution_date
              ? item.distribution_date.slice(0, 10)
              : new Date().toISOString().slice(0, 10),
            remarks: item.remarks,
            tracking_id: item.tracking_id,
            payment_mode: item.payment_mode,
            source: item.source,
          })),
        );
      } catch (err) {
        console.error(err);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (!selectedCategory) {
      setSelectedItem(null);
      return;
    }
    fetchBenefitItems(selectedCategory);
  }, [selectedCategory, fetchBenefitItems]);

  const validateDistributionForm = (): {
    isValid: boolean;
    errors: Record<string, string>;
  } => {
    const formState: BeneficiaryTrackingFormState = {
      beneficiarySearch,
      selectedCategory,
      selectedItem,
      quantity,
      unit,
      distributionDate,
      remarks,
      stockEntryType,
    };

    const result = validateBeneficiaryTrackingForm(formState);
    setErrors(result.errors);
    return result;
  };

  const clearFieldError = (field: string) => {
    if (!errors[field]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  useEffect(() => {
    if (!history.length || !items.length) return;
    const updated = history.map((entry) => {
      if (entry.item_name) return entry;
      const itemObj = items.find(
        (i: any) => Number(i.id) === Number(entry.item_id),
      );
      if (!itemObj?.type_name) return entry;
      return {
        ...entry,
        item_name: itemObj.type_name,
      };
    });
    if (JSON.stringify(updated) !== JSON.stringify(history)) {
      setHistory(updated);
    }
  }, [items, history]);

  const resetDistributionForm = () => {
    setEditingHistoryIndex(null);
    setSelectedCategory(null);
    setSelectedItem(null);
    setStockEntryType("");
    setQuantity("");
    setUnit("");
    setRemarks("");
    setPaymentMode("Cash");
    setSource("Beneficiary");
  };

  const handleEditHistoryItem = (idx: number) => {
    const entry = history[idx];
    if (!entry) return;

    const categoryId = Number(entry.category_id);
    const itemId = Number(entry.item_id);
    const qty = Number(entry.quantity);

    setSelectedCategory(!isNaN(categoryId) ? categoryId : null);
    setSelectedItem(!isNaN(itemId) ? itemId : null);

    const catObj = categories.find((c: any) => c.id === categoryId);
    setStockEntryType(catObj ? String(catObj.category_type) : "");

    setQuantity(!isNaN(qty) ? qty : "");
    setUnit(entry.unit || "");
    setDistributionDate(
      entry.distribution_date || new Date().toISOString().slice(0, 10),
    );
    setRemarks(entry.remarks || "");
    setPaymentMode(entry.payment_mode || "Cash");
    setSource(entry.source || "");
    setEditingHistoryIndex(idx);
  };

  const handleDeleteHistoryItem = async (idx: number) => {
    const entry = history[idx];
    if (!entry) return;

    const confirmed = await showConfirmDialog(
      "Delete benefit",
      "Are you sure you want to remove this benefit from history?",
    );

    if (!confirmed.isConfirmed) return;

    try {
      if (entry.tracking_id) {
        await deleteTrackingRecord(entry.tracking_id);
      }

      setHistory((current) => current.filter((_, index) => index !== idx));
      setEditingHistoryIndex((current) => {
        if (current === null) return null;
        if (current === idx) return null;
        return current > idx ? current - 1 : current;
      });
    } catch (error) {
      await showErrorAlert(
        "Delete failed",
        "Failed to delete benefit history record",
        error,
      );
    }
  };

  // Debounced auto-search
  useEffect(() => {
    const query = String(beneficiarySearch || "")
      .trim()
      .toLowerCase();
    if (!query) {
      setSearchResults([]);
      setShowResults(false);
      setBeneficiaryError(null);
      return;
    }
    setBeneficiaryLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await getBeneficiaries();
        const list = res.data.data || [];
        const matches = list
          .filter((b: any) => {
            const code = (b.beneficiary_code || "").toLowerCase();
            const name =
              `${b.first_name || ""} ${b.last_name || ""}`.toLowerCase();
            const mobile = (b.mobile_no || "").toString();
            return (
              code.includes(query) ||
              name.includes(query) ||
              mobile.includes(query)
            );
          })
          .filter((b: any) => {
            const status = String(
              b.status || b.beneficiary_status || b.status_name || "active",
            )
              .trim()
              .toLowerCase();
            return status === "active" || status === "a";
          });
        setSearchResults(matches);
        setShowResults(true);
        setBeneficiaryError(
          matches.length === 0 ? "No beneficiaries found." : null,
        );
      } catch (err: any) {
        setBeneficiaryError(err?.message || "Error fetching beneficiaries");
        setSearchResults([]);
      } finally {
        setBeneficiaryLoading(false);
      }
    }, 300); // 300ms debounce
    return () => clearTimeout(timer);
  }, [beneficiarySearch]);

  const handleSelectBeneficiary = async (b: any) => {
    try {
      const fres = await getBeneficiaryById(b.id || b.uuid);
      setBeneficiary(fres.data.data || fres.data);
    } catch {
      setBeneficiary(b);
    }
    setShowResults(false);
    clearFieldError("beneficiarySearch");
  };

  const getCategoryName = (categoryId: number | string | null | undefined) => {
    if (!categoryId) return "";
    const cat = categories.find(
      (c: any) => String(c.id) === String(categoryId),
    );
    return cat ? cat.type_name : "";
  };

  const highlightMatch = (text: string, query: string) => {
    if (!query) return <>{text}</>;
    const parts = text.split(
      new RegExp(
        `(${query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&")})`,
        "gi",
      ),
    );
    return (
      <>
        {parts.map((part, index) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark
              key={index}
              className="bg-yellow-200 dark:bg-yellow-800/80 rounded px-0.5 text-slate-950 dark:text-slate-50"
            >
              {part}
            </mark>
          ) : (
            part
          ),
        )}
      </>
    );
  };

  const isBeneficiaryActive = (b: any) => {
    if (!b) return false;
    const status = String(
      b.status || b.beneficiary_status || b.status_name || "active",
    )
      .trim()
      .toLowerCase();
    return status === "active" || status === "a";
  };

  const beneficiaryIsActive = isBeneficiaryActive(beneficiary);

  const addBenefitToHistory = async () => {
    if (inFlightRef.current) {
      return;
    }

    if (!beneficiary) {
      await showWarningAlert(
        "Choose Beneficiary",
        "Please select a beneficiary first before adding benefits.",
      );
      return;
    }

    if (!beneficiaryIsActive) {
      await showWarningAlert(
        "Inactive beneficiary",
        "Benefits can only be issued to active beneficiaries. Please select an active beneficiary.",
      );
      return;
    }

    const validation = validateDistributionForm();
    if (!validation.isValid) {
      const errorFields = Object.keys(validation.errors).join(", ");
      const errorMsg =
        errorFields.length > 0
          ? `Please fill required fields: ${errorFields}`
          : "Please Fill all required fields correctly.";
      showErrorAlert("Validation Error", errorMsg);
      return;
    }

    const isFinancial = stockEntryType === "3";
    const finalPaymentMode = isFinancial ? paymentMode : "-";

    if (!isFinancial) {
      const stockItem = stockItems.find(
        (si: any) => Number(si.benefit_item_id) === Number(selectedItem) || Number(si.asset_item_id) === Number(selectedItem)
      );
      const availableStock = stockItem ? Number(stockItem.current_stock || 0) : 0;
      if (Number(quantity) > availableStock) {
        showErrorAlert("Insufficient Stock", `You cannot distribute ${quantity} items. Only ${availableStock} available in stock.`);
        return;
      }
    }

    const itemObj = items.find(
      (i: any) => Number(i.id) === Number(selectedItem),
    );
    const newEntry = {
      category_id: selectedCategory,
      item_id: selectedItem,
      item_name: itemObj?.type_name || itemObj?.name || "",
      quantity: Number(quantity),
      unit,
      distribution_date: distributionDate,
      remarks,
      payment_mode: finalPaymentMode,
      source,
      tracking_id:
        editingHistoryIndex !== null
          ? history[editingHistoryIndex]?.tracking_id
          : undefined,
    };

    const beneficiaryId = beneficiary.beneficiary_id ?? beneficiary.id;

    // If updating an existing record
    if (editingHistoryIndex !== null && history[editingHistoryIndex]) {
      const existingEntry = history[editingHistoryIndex];

      // If record exists in DB (has tracking_id), update it
      if (existingEntry?.tracking_id) {
        inFlightRef.current = true;
        setIsUpdating(true);
        try {
          const updatePayload = {
            tracking_id: Number(existingEntry.tracking_id),
            beneficiary_id: beneficiaryId,
            benefit_category_id: Number(selectedCategory),
            benefit_item_id: Number(selectedItem),
            quantity: Number(quantity),
            distribution_date: distributionDate,
            distributed_by: currentUser?.id ?? null,
            remarks: remarks || null,
            unit: unit || null,
            payment_mode: finalPaymentMode,
            source: source || null,
          };

          await updateTrackingRecord(updatePayload);

          setHistory((h) =>
            h.map((entry, idx) =>
              idx === editingHistoryIndex ? { ...entry, ...newEntry } : entry,
            ),
          );
          setEditingHistoryIndex(null);
          showSuccessAlert("Success", "Benefit updated successfully");

          // Reset all form fields
          setSelectedCategory(null);
          setSelectedItem(null);
          setStockEntryType("");
          setQuantity("");
          setUnit("");
          setDistributionDate(new Date().toISOString().slice(0, 10));
          setRemarks("");
          setPaymentMode("Cash");
          setSource("Beneficiary");
          setErrors({});
        } catch (err: any) {
          console.error("Update error:", err);
          showErrorAlert(
            "Error",
            err?.response?.data?.message ||
            err?.message ||
            "Failed to update benefit",
          );
        } finally {
          setIsUpdating(false);
          inFlightRef.current = false;
        }
      } else {
        inFlightRef.current = true;
        // If not yet saved to DB, just update local state
        setHistory((h) =>
          h.map((entry, idx) =>
            idx === editingHistoryIndex ? { ...entry, ...newEntry } : entry,
          ),
        );
        setEditingHistoryIndex(null);
        showSuccessAlert("Success", "Benefit updated successfully");

        // Reset all form fields
        setSelectedCategory(null);
        setSelectedItem(null);
        setStockEntryType("");
        setQuantity("");
        setUnit("");
        setDistributionDate(new Date().toISOString().slice(0, 10));
        setRemarks("");
        setRemarks("");
        setPaymentMode("Cash");
        setSource("Beneficiary");
        setErrors({});
        inFlightRef.current = false;
      }
    } else {
      // Adding new entry -> save to DB immediately
      inFlightRef.current = true;
      setIsSubmitting(true);
      try {
        const createPayload = {
          beneficiary_id: beneficiaryId,
          benefit_category_id: Number(selectedCategory),
          benefit_item_id: Number(selectedItem),
          quantity: Number(quantity),
          distribution_date: distributionDate,
          distributed_by: currentUser?.id ?? null,
          issued_by_name: currentUser?.name ?? null,
          remarks: remarks || null,
          unit: unit || null,
          payment_mode: finalPaymentMode,
          source: source || null,
        };

        const response = await createTrackingRecord(createPayload);
        const dbResult = response.data?.data;
        const newTrackingId = dbResult?.tracking_id || dbResult?.id;

        const entryWithId = {
          ...newEntry,
          tracking_id: newTrackingId,
        };

        setHistory((h) => [...h, entryWithId]);
        showSuccessAlert("Success", "Benefit added and saved successfully");

        // Reset all form fields
        setSelectedCategory(null);
        setSelectedItem(null);
        setStockEntryType("");
        setQuantity("");
        setUnit("");
        setDistributionDate(new Date().toISOString().slice(0, 10));
        setRemarks("");
        setPaymentMode("Cash");
        setSource("Beneficiary");
        setErrors({});
      } catch (err: any) {
        console.error("Save error:", err);
        showErrorAlert(
          "Error",
          err?.response?.data?.message ||
          err?.message ||
          "Failed to save benefit",
        );
      } finally {
        setIsSubmitting(false);
        inFlightRef.current = false;
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <div>
      <PageBreadcrumb
        title={id ? "Edit Beneficiary Tracking" : "Create Beneficiary Tracking"}
        name={id ? "Edit Beneficiary Tracking" : "Create Beneficiary Tracking"}
        breadCrumbItems={[
          "Apps",
          "Beneficiary Tracking",
          id ? "Edit" : "Create",
        ]}
      />

      <form onSubmit={handleSubmit}>
        <BeneficiaryTrackingFormFields
          id={id}
          errors={errors}
          beneficiarySearch={beneficiarySearch}
          setBeneficiarySearch={setBeneficiarySearch}
          beneficiary={beneficiary}
          setBeneficiary={setBeneficiary}
          beneficiaryError={beneficiaryError}
          showResults={showResults}
          setShowResults={setShowResults}
          searchResults={searchResults}
          setSearchResults={setSearchResults}
          clearFieldError={clearFieldError}
          getCategoryName={getCategoryName}
          highlightMatch={highlightMatch}
          handleSelectBeneficiary={handleSelectBeneficiary}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          stockEntryType={stockEntryType}
          setStockEntryType={setStockEntryType}
          quantity={quantity}
          setQuantity={setQuantity}
          unit={unit}
          setUnit={setUnit}
          distributionDate={distributionDate}
          setDistributionDate={setDistributionDate}
          remarks={remarks}
          setRemarks={setRemarks}
          paymentMode={paymentMode}
          setPaymentMode={setPaymentMode}
          source={source}
          setSource={setSource}
          selectedItem={selectedItem}
          setSelectedItem={setSelectedItem}
          categories={categories}
          items={items}
          stockItems={stockItems}
          detectUnit={detectUnit}
          addBenefitToHistory={addBenefitToHistory}
          isSubmitting={isSubmitting}
          isUpdating={isUpdating}
          editingHistoryIndex={editingHistoryIndex}
          isBeneficiaryActive={beneficiaryIsActive}
          currentUserName={currentUser?.name || ""}
          history={history}
          handleEditHistoryItem={handleEditHistoryItem}
          handleDeleteHistoryItem={handleDeleteHistoryItem}
          resetDistributionForm={resetDistributionForm}
        />

        {/* <div className="flex justify-start gap-3 mt-6 mb-6">
          <button
            type="button"
            onClick={() => navigate("/apps/beneficiary-tracking")}
            className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
          >
            Cancel
          </button>
        </div> */}
      </form>
    </div>
  );
};

export default BeneficiaryTrackingCreate;
