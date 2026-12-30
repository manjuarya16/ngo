import { FormEvent, useEffect, useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { useStockMasterStore } from "@/store/stockMasterStore";
import { useAuthStore } from "@/store";
import type {
  StockItem,
  StockUnit,
  StockInBatch,
  StockInSource,
} from "@/interface/stockInterface";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { units, emptyItem, Input, Select, fmtNumber } from "./components";
import { getFirstValidationMessage } from "./validation";
import { detectInputType } from "@/helpers";
import { API } from "@/config";
import { isConsumableStockItem } from "@/pages/apps/Donations/create/donationUILogic";

// Fetch donation master item types under "In-Kind" (ID=20)
// Consumable ID=39, Non-Consumable ID=40
const IN_KIND_ID = 20;

const SOURCES_EXISTING: { value: StockInSource; label: string }[] = [
  { value: "Purchase", label: "Purchase" },
  { value: "Self Entry", label: "Self Entry" },
];

const StockEntry = () => {
  const navigate = useNavigate();
  const {
    items,
    getItems,
    addItem,
    addStockInBatch,
    benefitCategories,
    fetchBenefitCategories,
  } = useStockStore();

  const { masters, getAllMasters } = useStockMasterStore();

  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [selectedItemsCategoryId, setSelectedItemsCategoryId] = useState<
    number | null
  >(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCustomVendor, setIsCustomVendor] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [vendorNames, setVendorNames] = useState<string[]>([]);

const DEFAULT_STOCK_ENTRY_TYPES = [
  { id: 1, donation_name: "Consumable", type_name: "Consumable" },
  { id: 2, donation_name: "Non-Consumable", type_name: "Non-Consumable" },
  { id: 3, donation_name: "Finance", type_name: "Finance" },
];

  // Item type state (Consumable/Non-Consumable) — fetched from donation master
  const [itemTypes, setItemTypes] = useState<
    { id: number; donation_name: string; type_name?: string }[]
  >(DEFAULT_STOCK_ENTRY_TYPES);
  const [selectedItemType, setSelectedItemType] = useState<number | null>(null);

  // Asset categories for non-consumable items
  const [assetCategories, setAssetCategories] = useState<
    { id: number; name: string }[]
  >([]);

  // Determine if currently selected item type is non-consumable
  const isSelectedTypeNonConsumable = (() => {
    if (!selectedItemType) return false;
    const entry = itemTypes.find((t) => t.id === selectedItemType);
    const name = entry?.donation_name?.toLowerCase() || "";
    return name.includes("non-consumable") || name.includes("non consumable");
  })();

  // Determine if currently selected item type is finance
  const isSelectedTypeFinance = (() => {
    if (!selectedItemType) return false;
    const entry = itemTypes.find((t) => t.id === selectedItemType);
    const name = entry?.donation_name?.toLowerCase() || "";
    return name.includes("finance");
  })();

  // Item details state (for New Item)
  const [itemForm, setItemForm] = useState<StockItem>({
    ...emptyItem,
    current_stock: 0,
  });
  // Plain text name for new item
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("");

  // Selected item ID (for Existing Item)
  const [selectedItemId, setSelectedItemId] = useState<string>("");

  // Determine if the currently selected item is a Finance item (new or existing)
  const isCurrentlyFinanceItem = useMemo(() => {
    if (mode === "new") {
      return isSelectedTypeFinance;
    }
    const item = items.find((i) => String(i.id) === String(selectedItemId));
    if (item && item.benefit_item_id) {
      const masterItem = masters.find((m) => String(m.id) === String(item.benefit_item_id));
      return masterItem ? String(masterItem.consumable_type) === "3" : false;
    }
    return false;
  }, [mode, isSelectedTypeFinance, selectedItemId, items, masters]);

  const { user } = useAuthStore();

  // Stock In receipt details state (Existing mode only)
  const [stockForm, setStockForm] = useState({
    source: "Purchase" as StockInSource,
    submitted_source: "Purchase" as StockInSource,
    received_date: new Date().toISOString().slice(0, 10),
    vendor_donor_name: "",
    invoice_no: "",
    serial_no: "",
    remarks: "",
    qty: "",
    unit_cost: "0",
    payment_mode: "",
    invoice_file: null as string | null,
    added_by: user?.name || "",
    expiry_date: "",
    entry_reason: "",
  });

  useEffect(() => {
    if (user?.name && !stockForm.added_by) {
      setStockForm((prev) => ({ ...prev, added_by: user.name }));
    }
  }, [user]);

  useEffect(() => {
    if (selectedItemType && itemTypes.length > 0) {
      const entry = itemTypes.find((t) => t.id === selectedItemType);
      const name = entry?.donation_name?.toLowerCase() || "";
      if (name.includes("finance")) {
        setStockForm((prev) => ({ ...prev, source: "Self Entry" }));
      }
    }
  }, [selectedItemType, itemTypes]);

  const [itemSearch, setItemSearch] = useState("");
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const itemDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        itemDropdownRef.current &&
        !itemDropdownRef.current.contains(e.target as Node)
      ) {
        setShowItemDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Derive stock master sub-types (depth-3 leaf nodes)
  const masterSubTypes = useMemo(() => {
    const topLevelIds = new Set(
      masters.filter((m) => m.parent_id == null).map((m) => Number(m.id)),
    );
    const typeIds = new Set(
      masters
        .filter(
          (m) => m.parent_id != null && topLevelIds.has(Number(m.parent_id)),
        )
        .map((m) => Number(m.id)),
    );
    return masters
      .filter(
        (m) =>
          m.parent_id != null &&
          typeIds.has(Number(m.parent_id)) &&
          String(m.status || "A").toUpperCase() === "A",
      )
      .sort((a, b) => Number(b.id) - Number(a.id));
  }, [masters]);

  useEffect(() => {
    getItems();
    fetchBenefitCategories();
    getAllMasters();
    // Fetch vendor names directly — filter Purchase source, exclude system entries
    const EXCLUDED = ["opening balance", "opening stock"];
    API.get("/stock/in")
      .then((res) => {
        const all = res.data.data || [];
        const names = Array.from(
          new Set(
            all
              .filter((r: any) => r.source === "Purchase")
              .map((r: any) => String(r.vendor_donor_name || "").trim())
              .filter((n: string) => n && !EXCLUDED.includes(n.toLowerCase())),
          ),
        ).sort((a: any, b: any) => a.localeCompare(b));
        setVendorNames(names as string[]);
      })
      .catch(() => setVendorNames([]));
    // Fetch item types (Consumable, Non-Consumable) from donation master under "In-Kind"
    API.get(`/donationmaster/values/${IN_KIND_ID}`)
      .then((res) => {
        const fetchedTypes = res.data.data || [];
        if (fetchedTypes.length > 0) {
          setItemTypes([
            ...fetchedTypes,
            { id: 3, donation_name: "Finance", type_name: "Finance" },
          ]);
        } else {
          setItemTypes(DEFAULT_STOCK_ENTRY_TYPES);
        }
      })
      .catch(() => setItemTypes(DEFAULT_STOCK_ENTRY_TYPES));
    // Fetch asset categories for non-consumable items
    API.get("/asset/categories")
      .then((res) => {
        const cats = (res.data.data || []).filter(
          (c: any) => String(c.status || "A") === "A",
        );
        setAssetCategories(cats);
      })
      .catch(() => setAssetCategories([]));
  }, []);

  // Filter items based on selected item type
  const activeItems = items.filter(
    (i) => i.status !== "Inactive" && i.status !== "I",
  );

  const isItemNonConsumable = (item: any) => {
    if (item.asset_item_id) return true;
    if (String(item.consumable_type) === "2") return true;
    if (item.item_type === "Non-Consumable") return true;
    const cat = (item.category || "").toLowerCase();
    const isAssetCat = assetCategories.some(
      (ac) => ac.name.toLowerCase() === cat,
    );
    if (isAssetCat) return true;
    return false;
  };

  const isItemFinance = (item: any) => {
    if (String(item.consumable_type) === "3") return true;
    const cat = (item.category || "").toLowerCase();
    if (cat.includes("monetory") || cat.includes("financial")) return true;
    if (item.benefit_item_id) {
      const masterItem = masters.find(
        (m) => String(m.id) === String(item.benefit_item_id),
      );
      if (masterItem && String(masterItem.consumable_type) === "3") return true;
    }
    return false;
  };

  const isItemConsumable = (item: any) => {
    return !isItemNonConsumable(item) && !isItemFinance(item);
  };

  const filteredByType = selectedItemType
    ? (() => {
      const typeEntry = itemTypes.find((t) => t.id === selectedItemType);
      const typeName = typeEntry?.donation_name?.toLowerCase() || "";
      const isNonConsumableType =
        typeName.includes("non-consumable") ||
        typeName.includes("non consumable");
      const isFinanceType = typeName.includes("finance");

      return activeItems.filter((item) => {
        if (isNonConsumableType) return isItemNonConsumable(item);
        if (isFinanceType) return isItemFinance(item);
        return isItemConsumable(item);
      });
    })()
    : activeItems;

  // Stock master sub-types filtered by Item Type and search
  const filteredMasterItems = (() => {
    if (!selectedItemType) {
      // No type selected: show all active stock items (excluding Benefit Categories)
      return activeItems
        .filter((item) => item.category !== "Benefit Categories")
        .map((item) => ({
          id: item.id,
          code: item.code,
          type_name: item.name,
          parent_name: item.category,
        }))
        .filter((item) =>
          (item.type_name || "").toLowerCase().includes(itemSearch.toLowerCase()) ||
          (item.code || "").toLowerCase().includes(itemSearch.toLowerCase())
        );
    }

    // Type IS selected — check if it's consumable, non-consumable, or finance
    const typeEntry = itemTypes.find((t) => t.id === selectedItemType);
    const typeName = typeEntry?.donation_name?.toLowerCase() || "";
    const isNonConsumableType =
      typeName.includes("non-consumable") ||
      typeName.includes("non consumable");
    const isFinanceType = typeName.includes("finance");

    return activeItems
      .filter((item) => item.category !== "Benefit Categories")
      .filter((item) => {
        if (isNonConsumableType) return isItemNonConsumable(item);
        if (isFinanceType) return isItemFinance(item);
        return isItemConsumable(item);
      })
      .map((item) => ({
        id: item.id,
        code: item.code,
        type_name: item.name,
        parent_name: item.category,
      }))
      .filter(
        (item) =>
          (item.type_name || "").toLowerCase().includes(itemSearch.toLowerCase()) ||
          (item.code || "").toLowerCase().includes(itemSearch.toLowerCase()),
      );
  })();

  const filteredItems = filteredByType
    .filter((item) => item.category !== "Benefit Categories")
    .filter(
      (item) =>
        item.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
        (item.code ?? "").toLowerCase().includes(itemSearch.toLowerCase()),
    );

  const getQtyLabel = () => {
    if (isCurrentlyFinanceItem) {
      return "Amount *";
    }
    if (mode === "existing") {
      const item = items.find((i) => String(i.id) === String(selectedItemId));
      if (item) {
        let typeName = item.name || "";
        if (item.benefit_item_id) {
          const masterItem = masters.find((m) => String(m.id) === String(item.benefit_item_id));
          if (masterItem) {
            typeName = masterItem.type_name || typeName;
          }
        }
        const type = detectInputType(item.category || "", typeName);
        if (type === "Amount") {
          return "Amount *";
        }
        return `${type} Received *`;
      }
    }
    return "Quantity *";
  };

  // Vendor names from dedicated API (Purchase source only, excludes donors & system entries)
  const vendorNameOptions = vendorNames;

  const currentVendorName = String(stockForm.vendor_donor_name || "").trim();
  const vendorSelectValue =
    currentVendorName && !vendorNameOptions.includes(currentVendorName)
      ? currentVendorName
      : stockForm.vendor_donor_name || "";

  const handleVendorSelectChange = (val: string) => {
    if (val === "__custom") {
      setIsCustomVendor(true);
      setStockForm((prev) => ({ ...prev, vendor_donor_name: "" }));
      return;
    }
    setIsCustomVendor(false);
    setStockForm((prev) => ({ ...prev, vendor_donor_name: val }));
    if (errors.vendor_donor_name) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.vendor_donor_name;
        return next;
      });
    }
  };

  const handleVendorTextChange = (val: string) => {
    const sanitized = val
      .replace(/[^A-Za-z0-9 \-_/()]/g, "")
      .replace(/\./g, "");
    setStockForm((prev) => ({ ...prev, vendor_donor_name: sanitized }));
    if (errors.vendor_donor_name) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.vendor_donor_name;
        return next;
      });
    }
  };

  const handleSourceChange = (val: string) => {
    setIsCustomVendor(false);
    setStockForm((prev) => ({
      ...prev,
      source: val as StockInSource,
      submitted_source: val as StockInSource,
      vendor_donor_name: "",
      unit_cost: "0",
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.source;
      delete next.vendor_donor_name;
      return next;
    });
  };

  const isSelfEntry = stockForm.source === "Self Entry";

  const runValidation = () => {
    const newErrors: Record<string, string> = {};

    if (mode === "new") {
      if (!newItemName.trim()) {
        newErrors.name = "Item name is required";
      }
      if (!selectedItemType) {
        newErrors.item_type = "Item type is required";
      }
      if (!selectedItemsCategoryId) {
        newErrors.benefit_category_id = "Items category is required";
      }
      if (!itemForm.unit) {
        newErrors.unit = "Unit is required";
      }
      if (newItemQty) {
        const qtyVal = Number(newItemQty);
        if (isNaN(qtyVal) || qtyVal <= 0 || !Number.isInteger(qtyVal))
          newErrors.new_qty =
            "Opening quantity must be a positive whole number";
      }
    } else {
      if (!selectedItemId) {
        newErrors.item_id = "Stock item is required";
      }
      if (!stockForm.source) {
        newErrors.source = "Source is required";
      }
      if (!stockForm.received_date) {
        newErrors.received_date = "Received date is required";
      }
      if (!isSelfEntry && !isSelectedTypeFinance && !stockForm.vendor_donor_name.trim()) {
        newErrors.vendor_donor_name = "Vendor name is required";
      }
      if (isSelfEntry && !stockForm.entry_reason?.trim()) {
        newErrors.entry_reason = "Entry reason is required";
      }
      if (!isSelfEntry && !stockForm.payment_mode) {
        newErrors.payment_mode = "Payment mode is required";
      }

      const qtyVal = Number(stockForm.qty);
      if (!stockForm.qty || isNaN(qtyVal) || qtyVal <= 0) {
        newErrors.qty = "Quantity must be a positive number";
      } else if (!Number.isInteger(qtyVal)) {
        newErrors.qty = "Quantity must be a whole number";
      }

      if (!isSelfEntry) {
        const costVal = Number(stockForm.unit_cost);
        if (stockForm.unit_cost === "" || isNaN(costVal) || costVal < 0) {
          newErrors.unit_cost = "Unit cost must be a non-negative number";
        } else if (!Number.isInteger(costVal)) {
          newErrors.unit_cost = "Unit cost must be a whole number";
        }
      }
    }

    return {
      isValid: Object.keys(newErrors).length === 0,
      newErrors,
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const { isValid, newErrors } = runValidation();
    if (!isValid) {
      setErrors(newErrors);
      handleErrorResponse(
        "Stock Entry",
        "save",
        getFirstValidationMessage(
          newErrors,
          "Please check the fields and try again.",
        ),
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (mode === "new") {
        const typeEntry = itemTypes.find((t) => t.id === selectedItemType);
        const typeName = typeEntry?.donation_name?.toLowerCase() || "";
        const isNonConsumable =
          typeName.includes("non-consumable") ||
          typeName.includes("non consumable");

        const openingQty = Number(newItemQty) || 0;

        if (!isNonConsumable) {
          // 1. Register item in stock_master under selected Items Category (stock_master category)
          const stockMasterRes = await API.post("/stock-master/add", {
            parent_id: selectedItemsCategoryId,
            type_name: newItemName.trim(),
            description: "",
            status: "A",
            consumable_type: isSelectedTypeFinance ? "3" : "1",
          });
          const stockMasterItemId: number | null =
            stockMasterRes.data.data?.id ?? null;

          // 2. Derive a stock category string from the selected Items Category name
          const selectedCat = benefitCategories.find(
            (c) => c.id === selectedItemsCategoryId,
          );
          const catName = (selectedCat?.type_name || "").toLowerCase();
          const CONSUMABLE_CATS = [
            "food",
            "medicine",
            "clothing",
            "education",
            "hygiene",
          ];
          const stockCategory =
            CONSUMABLE_CATS.find((c) => catName.includes(c)) || "Food";

          // 3a. Consumable — insert into stock_items only
          const newItemPayload: StockItem = {
            name: newItemName.trim(),
            category: stockCategory,
            unit: itemForm.unit,
            location: itemForm.location || "",
            status: "Active",
            current_stock: 0,
            min_stock: 0,
            benefit_category_id: selectedItemsCategoryId,
            benefit_item_id: stockMasterItemId,
            consumable_type: isSelectedTypeFinance ? "3" : "1",
          };
          const newItemId = await addItem(newItemPayload);
          if (!newItemId) {
            setIsSubmitting(false);
            return;
          }
          if (openingQty > 0) {
            await API.post("/stock/in/add-batch", {
              source: "Purchase",
              vendor_donor_name: "Opening Balance",
              received_date: new Date().toISOString().slice(0, 10),
              remarks: "Opening Balance",
              lines: [{ item_id: newItemId, qty: openingQty, unit_cost: 0 }],
            });
          }
        } else {
          // 3b. Non-Consumable — insert into asset_items; DB auto-creates linked stock_item
          // category_id is selectedItemsCategoryId directly (which is the asset category ID)
          const assetRes = await API.post("/asset/items/add", {
            name: newItemName.trim(),
            category_id: selectedItemsCategoryId,
            unit: itemForm.unit,
            current_qty: 0,
            location: itemForm.location || "",
            status: "A",
            condition: "Good",
          });

          const newAssetId: number | null = assetRes.data.data?.id ?? null;
          if (!newAssetId) {
            setIsSubmitting(false);
            return;
          }
          if (openingQty > 0) {
            await API.post("/asset/in/add", {
              item_id: newAssetId,
              qty: openingQty,
              unit_cost: 0,
              source: "Self_Entry",
              vendor_donor_name: null,
              received_date: new Date().toISOString().slice(0, 10),
              remarks: "Opening Balance",
            });
          }
        }

        handleSuccessResponse("Stock Item", "created", null);
        navigate("/apps/stock-management", { state: { tab: "items" } });
        return;
      }

      // Existing item mode — selectedItemId is ALWAYS a stock item ID
      const matchedStockItem = activeItems.find(
        (i) => String(i.id) === selectedItemId,
      );

      if (!matchedStockItem) {
        handleErrorResponse(
          "Stock Entry",
          "save",
          "No stock item found for the selected item. Please add it first in the Master settings.",
        );
        setIsSubmitting(false);
        return;
      }

      const isNonConsumableItem = !!matchedStockItem.asset_item_id;
      const unitCostVal = isCurrentlyFinanceItem
        ? (stockForm.submitted_source === "Purchase" ? 1 : 0)
        : isSelfEntry
          ? 0
          : stockForm.unit_cost === ""
            ? 0
            : Number(stockForm.unit_cost);

      if (isNonConsumableItem) {
        const assetSrc = stockForm.submitted_source;
        await API.post("/asset/in/add", {
          item_id: matchedStockItem.asset_item_id,
          qty: Number(stockForm.qty),
          unit_cost: unitCostVal,
          source: assetSrc,
          vendor_donor_name: stockForm.vendor_donor_name || null,
          invoice_no: stockForm.invoice_no || null,
          received_date: stockForm.received_date,
          remarks: stockForm.remarks || null,
          payment_mode: stockForm.payment_mode || null,
          invoice_file: stockForm.invoice_file || null,
        });
        handleSuccessResponse("Stock Entry", "created", null);
        navigate("/apps/stock-management", { state: { tab: "in" } });
        return;
      }

      // Consumable: pass the actual stock_items.id to the batch API
      const sourceVal = stockForm.submitted_source;
      const batchPayload: StockInBatch = {
        source: sourceVal,
        vendor_donor_name: stockForm.vendor_donor_name,
        invoice_no: stockForm.invoice_no,
        received_date: stockForm.received_date,
        remarks: stockForm.remarks,
        payment_mode: stockForm.payment_mode,
        invoice_file: stockForm.invoice_file,
        added_by: stockForm.added_by || null,
        entry_reason: stockForm.entry_reason || null,
        lines: [
          {
            item_id: matchedStockItem.id!,
            qty: Number(stockForm.qty),
            unit_cost: unitCostVal,
            expiry_date: stockForm.expiry_date || null,
          },
        ],
      };

      const success = await addStockInBatch(batchPayload);
      if (success) {
        handleSuccessResponse("Stock Entry", "created", null);
        navigate("/apps/stock-management", { state: { tab: "in" } });
      }
    } catch (err: any) {
      handleErrorResponse("Stock Entry", "save", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentCost = isSelfEntry
    ? 0
    : (Number(stockForm.qty) || 0) * (Number(stockForm.unit_cost) || 0);

  return (
    <div>
      <PageBreadcrumb
        title="Stock Entry"
        name="Stock Entry"
        breadCrumbItems={["Apps", "Stock Management", "Stock Entry"]}
      />

      <div className="mt-6">
        <div className="card p-6">
          <form onSubmit={handleSubmit}>
            {/* Fund Balance Banner — only for existing item mode purchase */}
            {mode === "existing" &&
              Number(stockForm.qty) > 0 &&
              Number(stockForm.unit_cost) >= 0 &&
              !isSelfEntry && (
                <div className="mb-6 p-4 rounded border border-slate-200 bg-slate-50 dark:bg-slate-800/50 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <p className="text-sm">
                      Total Cost:{" "}
                      <span className="font-semibold">
                        ₹{fmtNumber(currentCost)}
                      </span>
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      This purchase cost will be recorded as an NGO expense and
                      reduce the fund balance.
                    </p>
                  </div>
                </div>
              )}

            {/* Existing Item Form */}
            {mode === "existing" && (
              <div className="mb-6 p-4 bg-white dark:bg-slate-800/50 rounded border border-slate-200 dark:border-slate-700">
                <h3 className="text-base font-semibold mb-4 text-slate-900 dark:text-white">
                  Select Existing Item
                </h3>
                <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                  {/* Item Type filter */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Stock Entry Type
                    </label>
                    <select
                      className="form-select w-full text-sm"
                      value={selectedItemType ?? ""}
                      onChange={(e) => {
                        setSelectedItemType(
                          e.target.value ? Number(e.target.value) : null,
                        );
                        setSelectedItemId("");
                        setItemSearch("");
                      }}
                    >
                      <option value="">All Types</option>
                      {itemTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.donation_name || t.type_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Autocomplete item search — from Stock Master sub-types */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Stock Item *
                    </label>
                    <div className="relative" ref={itemDropdownRef}>
                      <div
                        className={`form-input w-full text-sm flex items-center justify-between cursor-pointer ${errors.item_id
                            ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                            : ""
                          }`}
                        onClick={() => setShowItemDropdown((prev) => !prev)}
                      >
                        <span
                          className={
                            selectedItemId
                              ? "text-slate-900 dark:text-white"
                              : "text-slate-400"
                          }
                        >
                          {selectedItemId
                            ? (() => {
                              // Check if it's a stock item
                              const stockFound = activeItems.find(
                                (i) => String(i.id) === selectedItemId,
                              );
                              if (stockFound) {
                                return `${stockFound.code ? stockFound.code + " " : ""}${stockFound.name}`;
                              }
                              return "Select item";
                            })()
                            : "Select item"}
                        </span>
                        <i
                          className={`mgc_down_line text-sm text-slate-400 transition-transform ${showItemDropdown ? "rotate-180" : ""}`}
                        />
                      </div>

                      {showItemDropdown && (
                        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg overflow-hidden">
                          <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                            <div className="relative">
                              <i className="mgc_search_line absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                              <input
                                type="text"
                                autoFocus
                                placeholder="Search by name or code..."
                                value={itemSearch}
                                onChange={(e) => setItemSearch(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary"
                              />
                            </div>
                          </div>

                          <ul className="max-h-52 overflow-y-auto">
                            {filteredMasterItems.length > 0 ? (
                              filteredMasterItems.map((item) => (
                                <li
                                  key={item.id}
                                  onClick={() => {
                                    setSelectedItemId(String(item.id));
                                    setItemSearch("");
                                    setShowItemDropdown(false);
                                    if (errors.item_id)
                                      setErrors((prev) => ({
                                        ...prev,
                                        item_id: "",
                                      }));
                                  }}
                                  className={`px-3 py-2.5 text-sm cursor-pointer flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${selectedItemId === String(item.id)
                                      ? "bg-primary/5 text-primary font-medium"
                                      : "text-slate-800 dark:text-slate-200"
                                    }`}
                                >
                                  <div>
                                    {item.code && (
                                      <span className="font-mono text-xs text-slate-400 mr-2">
                                        {item.code}
                                      </span>
                                    )}
                                    <span>{item.type_name}</span>
                                  </div>
                                  {item.parent_name && (
                                    <span className="text-xs text-slate-400 ml-2 shrink-0">
                                      {item.parent_name}
                                    </span>
                                  )}
                                </li>
                              ))
                            ) : (
                              <li className="px-3 py-4 text-sm text-center text-slate-400">
                                No items found
                              </li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                    {errors.item_id && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.item_id}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* New Item Form */}
            {mode === "new" && (
              <div className="mb-6 p-4 bg-white dark:bg-slate-800/50 rounded border border-slate-200 dark:border-slate-700">
                <h3 className="text-base font-semibold mb-4 text-slate-900 dark:text-white">
                  New Item Details
                </h3>
                <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                  {/* Item Type */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Stock Entry Type *
                    </label>
                    <select
                      className={`form-select w-full text-sm ${errors.item_type ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                      value={selectedItemType ?? ""}
                      onChange={(e) => {
                        setSelectedItemType(
                          e.target.value ? Number(e.target.value) : null,
                        );
                        setSelectedItemsCategoryId(null);
                        if (errors.item_type)
                          setErrors((prev) => ({ ...prev, item_type: "" }));
                      }}
                    >
                      <option value="">— Select Type —</option>
                      {itemTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.donation_name || t.type_name}
                        </option>
                      ))}
                    </select>
                    {errors.item_type && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.item_type}
                      </p>
                    )}
                  </div>

                  {/* Items Category — shows different options based on Item Type */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Items Category *
                    </label>
                    <select
                      className={`form-select w-full text-sm ${errors.benefit_category_id ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                      value={selectedItemsCategoryId ?? ""}
                      onChange={(e) => {
                        setSelectedItemsCategoryId(
                          e.target.value ? Number(e.target.value) : null,
                        );
                        if (errors.benefit_category_id)
                          setErrors((prev) => ({
                            ...prev,
                            benefit_category_id: "",
                          }));
                      }}
                    >
                      <option value="">— Select Category —</option>
                      {isSelectedTypeFinance
                        ? benefitCategories
                            .filter((cat) => String((cat as any).consumable_type) === "3")
                            .map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.type_name}
                              </option>
                            ))
                        : isSelectedTypeNonConsumable
                          ? assetCategories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))
                          : benefitCategories
                              .filter((cat) => String((cat as any).consumable_type) !== "3")
                              .map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.type_name}
                                </option>
                              ))}
                    </select>
                    {errors.benefit_category_id && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.benefit_category_id}
                      </p>
                    )}
                  </div>

                  {/* Item Name (plain text) */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Item Name *
                    </label>
                    <input
                      type="text"
                      className={`form-input w-full text-sm ${errors.name ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                      placeholder="Enter item name"
                      value={newItemName}
                      onChange={(e) => {
                        setNewItemName(e.target.value);
                        if (errors.name)
                          setErrors((prev) => ({ ...prev, name: "" }));
                      }}
                    />
                    {errors.name && (
                      <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                    )}
                  </div>

                  {/* Unit */}
                  <Select
                    label="Unit *"
                    value={itemForm.unit}
                    options={units.filter((u) =>
                      [
                        "Kg",
                        "Litre",
                        "Piece",
                        "Box",
                        "Packet",
                        "Bag",
                        "Bottle",
                        "Pair",
                        "INR",
                        "Session",
                      ].includes(u.value),
                    )}
                    error={errors.unit}
                    onChange={(v) => {
                      setItemForm({ ...itemForm, unit: v as StockUnit });
                      if (errors.unit)
                        setErrors((prev) => ({ ...prev, unit: "" }));
                    }}
                  />

                  <Input
                    label="Location"
                    value={itemForm.location || ""}
                    onChange={(v) =>
                      setItemForm({
                        ...itemForm,
                        location: v
                          .replace(/[^A-Za-z0-9 \-_/()]/g, "")
                          .replace(/\./g, ""),
                      })
                    }
                  />

                  <Input
                    label={isSelectedTypeFinance ? "Opening Amount ₹" : "Opening Quantity"}
                    type="number"
                    step="1"
                    value={newItemQty}
                    error={errors.new_qty}
                    onChange={(v) => {
                      setNewItemQty(v);
                      if (errors.new_qty)
                        setErrors((prev) => ({ ...prev, new_qty: "" }));
                    }}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  This item will be added to Stock Master as a sub-type under
                  the selected Item Type category.
                </p>
              </div>
            )}

            {/* Receipt / Stock In Details — only for Existing mode */}
            {mode === "existing" && (
              <div className="mb-6 p-4 bg-white dark:bg-slate-800/50 rounded border border-slate-200 dark:border-slate-700">
                <h3 className="text-base font-semibold mb-4 text-slate-900 dark:text-white">
                  Receipt / Stock In Details
                </h3>
                <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Source *
                    </label>
                    <select
                      className={`form-select w-full text-sm ${errors.source ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                      value={stockForm.source}
                      onChange={(e) => handleSourceChange(e.target.value)}
                    >
                      {SOURCES_EXISTING.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    {errors.source && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.source}
                      </p>
                    )}
                  </div>

                  {/* Serial Number (UI-only) */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Serial Number
                    </label>
                    <input
                      type="text"
                      className={`form-input w-full text-sm ${errors.serial_no ? "border-red-500" : ""}`}
                      value={stockForm.serial_no}
                      onChange={(e) => setStockForm((prev) => ({ ...prev, serial_no: e.target.value }))}
                      placeholder="Optional: serial / batch no"
                    />
                    {errors.serial_no && (
                      <p className="text-red-500 text-sm mt-1">{errors.serial_no}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Received Date *
                    </label>
                    <input
                      type="date"
                      className={`form-input w-full text-sm ${errors.received_date ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                      value={stockForm.received_date}
                      onChange={(e) => {
                        setStockForm({
                          ...stockForm,
                          received_date: e.target.value,
                        });
                        if (errors.received_date)
                          setErrors((prev) => ({
                            ...prev,
                            received_date: "",
                          }));
                      }}
                    />
                    {errors.received_date && (
                      <p className="text-red-500 text-sm mt-1">
                        {errors.received_date}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Added By
                    </label>
                    <input
                      type="text"
                      className="form-input w-full text-sm bg-slate-100 dark:bg-slate-800 cursor-not-allowed"
                      value={stockForm.added_by}
                      onChange={(e) => setStockForm((prev) => ({ ...prev, added_by: e.target.value }))}
                      placeholder="Name of person adding"
                      disabled
                    />
                  </div>

                  {!isCurrentlyFinanceItem && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        className="form-input w-full text-sm"
                        value={stockForm.expiry_date}
                        onChange={(e) => setStockForm((prev) => ({ ...prev, expiry_date: e.target.value }))}
                      />
                    </div>
                  )}

                  {isCurrentlyFinanceItem ? (
                    <Input
                      label="Amount ₹ *"
                      type="number"
                      step="1"
                      value={stockForm.qty}
                      error={errors.qty}
                      onChange={(v) => {
                        setStockForm({ ...stockForm, qty: v, unit_cost: stockForm.submitted_source === "Purchase" ? "1" : "0" });
                        if (errors.qty)
                          setErrors((prev) => ({ ...prev, qty: "" }));
                      }}
                    />
                  ) : (
                    <>
                      <Input
                        label={getQtyLabel()}
                        type="number"
                        step="1"
                        value={stockForm.qty}
                        error={errors.qty}
                        onChange={(v) => {
                          setStockForm({ ...stockForm, qty: v });
                          if (errors.qty)
                            setErrors((prev) => ({ ...prev, qty: "" }));
                        }}
                      />

                      {!isSelfEntry && (
                        <div>
                          <Input
                            label="Unit Cost ₹"
                            type="number"
                            step="1"
                            value={stockForm.unit_cost}
                            error={errors.unit_cost}
                            onChange={(v) => {
                              setStockForm({ ...stockForm, unit_cost: v });
                              if (errors.unit_cost)
                                setErrors((prev) => ({ ...prev, unit_cost: "" }));
                            }}
                          />
                          {Number(stockForm.qty) > 0 && Number(stockForm.unit_cost) >= 0 && (
                            <p className="text-sm mt-1 text-slate-500 dark:text-slate-400">
                              Total Expense: <span className="font-semibold text-slate-700 dark:text-slate-300">₹{fmtNumber(currentCost)}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {!isSelfEntry && !isSelectedTypeFinance && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Vendor Name *
                      </label>
                      <select
                        className={`form-select w-full text-sm ${errors.vendor_donor_name ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                        value={isCustomVendor ? "__custom" : vendorSelectValue}
                        onChange={(e) => handleVendorSelectChange(e.target.value)}
                      >
                        <option value="">Select vendor</option>
                        {currentVendorName &&
                          !vendorNameOptions.includes(currentVendorName) &&
                          !isCustomVendor && (
                            <option value={currentVendorName}>
                              {currentVendorName}
                            </option>
                          )}
                        {vendorNameOptions.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                        <option value="__custom">Other / New</option>
                      </select>
                      {errors.vendor_donor_name && (
                        <p className="text-red-500 text-sm mt-1">
                          {errors.vendor_donor_name}
                        </p>
                      )}
                      {isCustomVendor && (
                        <input
                          type="text"
                          className={`form-input w-full text-sm mt-2 ${errors.vendor_donor_name ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                          placeholder="Vendor name"
                          value={stockForm.vendor_donor_name}
                          onChange={(e) => handleVendorTextChange(e.target.value)}
                        />
                      )}
                    </div>
                  )}

                  {isSelfEntry && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Entry Reason *
                      </label>
                      <input
                        type="text"
                        className={`form-input w-full text-sm ${errors.entry_reason ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                        value={stockForm.entry_reason}
                        onChange={(e) => {
                          setStockForm({ ...stockForm, entry_reason: e.target.value });
                          if (errors.entry_reason)
                            setErrors((prev) => ({ ...prev, entry_reason: "" }));
                        }}
                        placeholder="Reason for self entry"
                      />
                      {errors.entry_reason && (
                        <p className="text-red-500 text-sm mt-1">{errors.entry_reason}</p>
                      )}
                    </div>
                  )}

                  <Input
                    label="Invoice / Reference No"
                    value={stockForm.invoice_no}
                    onChange={(v) =>
                      setStockForm({
                        ...stockForm,
                        invoice_no: v
                          .replace(/[^A-Za-z0-9 \-_/()]/g, "")
                          .replace(/\./g, ""),
                      })
                    }
                  />

                  {!isSelfEntry && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Payment Mode <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={`form-select w-full text-sm ${errors.payment_mode ? "border-red-500 focus:border-red-500 focus:ring-red-500" : ""}`}
                        value={stockForm.payment_mode}
                        onChange={(e) => setStockForm({ ...stockForm, payment_mode: e.target.value })}
                      >
                        <option value="">Select Payment Mode</option>
                        <option value="Cash">Cash</option>
                        <option value="Online">Online</option>
                      </select>
                      {errors.payment_mode && (
                        <p className="text-red-500 text-sm mt-1">{errors.payment_mode}</p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Upload Invoice
                    </label>
                    <input
                      type="file"
                      className="form-input w-full text-sm"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setStockForm({ ...stockForm, invoice_file: reader.result as string });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Remarks
                    </label>
                    <textarea
                      className="form-input w-full text-sm"
                      rows={2}
                      value={stockForm.remarks}
                      onChange={(e) =>
                        setStockForm({ ...stockForm, remarks: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-start gap-3 mt-6">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
                onClick={() => navigate("/apps/stock-management")}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default StockEntry;
