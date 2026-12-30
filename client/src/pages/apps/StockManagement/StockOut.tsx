import { FormEvent, useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { detectInputType } from "@/helpers";
import { PageBreadcrumb } from "../../../components";
import { useStockStore } from "@/store/stockStore";
import { useStockMasterStore } from "@/store/stockMasterStore";
import { useAuthStore } from "@/store";
import type { StockOut, StockOutPurpose } from "@/interface/stockInterface";
import { handleErrorResponse, handleSuccessResponse } from "@/utils/swalAlert";
import { getBeneficiaries } from "@/services/beneficiaryService";
import {
  purposes,
  emptyStockOut,
  fmtNumber,
  Input,
  Select,
} from "./components";
import { validateStockOutForm, getFirstValidationMessage } from "./validation";
import { API } from "@/config";
import { isConsumableStockItem } from "@/pages/apps/Donations/create/donationUILogic";

const IN_KIND_ID = 20;

const StockOutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    items,
    getItems,
    addStockOut,
    benefitCategories,
    benefitItems,
    fetchBenefitCategories,
    fetchBenefitItems,
  } = useStockStore();
  const { masters, getAllMasters } = useStockMasterStore();
  const [form, setForm] = useState<StockOut>(emptyStockOut);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [beneficiary, setBeneficiary] = useState<any>(null);
  const [beneficiaryLoading, setBeneficiaryLoading] = useState(false);
  const [beneficiaryError, setBeneficiaryError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedBenefitItem, setSelectedBenefitItem] = useState<number | null>(
    null,
  );

  // NGO fund balance for Finance type issues
  const [ngoFundBalance, setNgoFundBalance] = useState<number | null>(null);
  const [ngoFundLoading, setNgoFundLoading] = useState(false);

  const DEFAULT_STOCK_ENTRY_TYPES = [
    { id: 1, donation_name: "Consumable", type_name: "Consumable" },
    { id: 2, donation_name: "Non-Consumable", type_name: "Non-Consumable" },
    { id: 3, donation_name: "Finance", type_name: "Finance" },
  ];

  // Item type state
  const [itemTypes, setItemTypes] = useState<
    { id: number; donation_name: string; type_name?: string }[]
  >(DEFAULT_STOCK_ENTRY_TYPES);
  const [selectedItemType, setSelectedItemType] = useState<number | null>(null);

  // Autocomplete state for items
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

  useEffect(() => {
    getItems();
    fetchBenefitCategories();
    getAllMasters();
    // Fetch item types from donation master under "In-Kind"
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
  }, []);

  useEffect(() => {
    if (!selectedCategory) {
      setSelectedBenefitItem(null);
      return;
    }
    fetchBenefitItems(selectedCategory);
  }, [selectedCategory]);

  // Fetch NGO fund balance whenever Finance type is selected
  useEffect(() => {
    const typeEntry = itemTypes.find((t) => t.id === selectedItemType);
    const isFinance = typeEntry?.donation_name?.toLowerCase().includes("finance") || false;
    if (isFinance) {
      setNgoFundLoading(true);
      API.get("/stock/funds/balance")
        .then((res) => {
          setNgoFundBalance(Number(res.data.data?.balance ?? 0));
        })
        .catch(() => setNgoFundBalance(null))
        .finally(() => setNgoFundLoading(false));
    } else {
      setNgoFundBalance(null);
    }
  }, [selectedItemType, itemTypes]);

  const isInactiveStatus = (status?: string | null) =>
    String(status || "")
      .trim()
      .toLowerCase() === "inactive" ||
    String(status || "")
      .trim()
      .toLowerCase() === "i";

  const activeItems = items.filter((i) => !isInactiveStatus(i.status));

  // Filter by item type
  const filteredByType = selectedItemType
    ? (() => {
        const typeEntry = itemTypes.find((t) => t.id === selectedItemType);
        const typeName = typeEntry?.donation_name?.toLowerCase() || "";
        const isNonConsumableType =
          typeName.includes("non-consumable") ||
          typeName.includes("non consumable");

        return activeItems.filter((item) => {
          const masterItem = masters.find(
            (m) => String(m.id) === String(item.benefit_item_id),
          );
          const isFinanceItem = String(masterItem?.consumable_type) === "3";
          const isConsumableItem = !item.asset_item_id;

          if (typeName.includes("finance")) return isFinanceItem;
          if (isNonConsumableType) return !isConsumableItem && !isFinanceItem;
          return isConsumableItem && !isFinanceItem;
        });
      })()
    : activeItems;

  const filteredItems = filteredByType.filter(
    (item) =>
      item.name.toLowerCase().includes(itemSearch.toLowerCase()) ||
      (item.code ?? "").toLowerCase().includes(itemSearch.toLowerCase()),
  );

  // Detect if selected item type is Finance
  const isFinanceTypeSelected = (() => {
    if (selectedItemType) {
      const typeEntry = itemTypes.find((t) => t.id === selectedItemType);
      return typeEntry?.donation_name?.toLowerCase().includes("finance") || false;
    }
    // Also check selected item
    if (form.item_id) {
      const item = items.find((i) => String(i.id) === String(form.item_id));
      if (item) {
        const masterItem = masters.find((m) => String(m.id) === String(item.benefit_item_id));
        return String(masterItem?.consumable_type) === "3";
      }
    }
    return false;
  })();

  // Debounced auto-search for beneficiary
  useEffect(() => {
    const query = String(form.beneficiary_id || "")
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
        const matches = list.filter((b: any) => {
          const code = (b.beneficiary_code || "").toLowerCase();
          const name =
            `${b.first_name || ""} ${b.last_name || ""}`.toLowerCase();
          const mobile = (b.mobile_no || "").toString();
          const beneficiaryId = String(
            b.beneficiary_id || b.id || b.uuid || "",
          ).toLowerCase();
          return (
            code.includes(query) ||
            name.includes(query) ||
            mobile.includes(query) ||
            beneficiaryId.includes(query)
          );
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
    }, 300);
    return () => clearTimeout(timer);
  }, [form.beneficiary_id]);

  const handleSelectBeneficiary = (b: any) => {
    setBeneficiary(b);
    setShowResults(false);
    setBeneficiaryError(null);
  };

  const getCategoryName = (categoryId: number | string | null | undefined) => {
    if (!categoryId) return "";
    const cat = benefitCategories.find(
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!beneficiary) {
      setBeneficiaryError(
        "Please search and select a beneficiary from the search results",
      );
      handleErrorResponse(
        "Validation Error",
        "save",
        "Please search and select a beneficiary from the search results",
      );
      return;
    }

    const selected = items.find((i) => String(i.id) === String(form.item_id));
    const availableStock =
      selected && !isFinanceTypeSelected
        ? Number(selected.current_stock || 0)
        : undefined;

    if (isFinanceTypeSelected && ngoFundBalance !== null && Number(form.qty) > ngoFundBalance) {
      setErrors({ qty: `Amount exceeds available NGO funds (₹${ngoFundBalance})` });
      handleErrorResponse(
        "Insufficient Funds",
        "save",
        `Amount exceeds available NGO funds (₹${ngoFundBalance})`,
      );
      return;
    }

    const validation = validateStockOutForm(form, availableStock);
    if (!validation.isValid) {
      setErrors(validation.errors);
      handleErrorResponse(
        "Validation Error",
        "save",
        getFirstValidationMessage(validation.errors),
      );
      return;
    }

    const finalBenefitCategory =
      selected?.benefit_category_id || selectedCategory || null;
    const finalBenefitItem =
      selected?.benefit_item_id || selectedBenefitItem || null;

    setErrors({});
    const enriched: StockOut = {
      ...form,
      beneficiary_id: String(
        beneficiary.beneficiary_id ||
          beneficiary.id ||
          beneficiary.beneficiary_code,
      ),
      benefit_category_id: finalBenefitCategory,
      benefit_item_id: finalBenefitItem,
      issued_by: user?.name || "",
    };
    const result = await addStockOut(enriched);
    if (result) {
      handleSuccessResponse("Stock", "issued", null);
      navigate("/apps/stock-management");
    }
  };

  const selectedItem = items.find((i) => String(i.id) === String(form.item_id));

  return (
    <div className="bg-white dark:bg-slate-900 min-h-screen">
      <PageBreadcrumb
        title="Issue Stock"
        name="Issue Stock"
        breadCrumbItems={["Apps", "Stock Management", "Issue Stock"]}
      />
      <div className="mt-6">
        <div className="card p-6 bg-white dark:bg-slate-900">
          <form onSubmit={handleSubmit} noValidate>
            <div className="card p-4 mb-6 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 rounded-lg">
              <h4 className="font-semibold mb-3 text-sm text-slate-700 dark:text-slate-300">
                1. Beneficiary Details (for auto-tracking)
              </h4>
              <div className="grid md:grid-cols-2 grid-cols-1 gap-4 items-start">
                <div className="min-w-0">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Beneficiary Search
                  </label>
                  <input
                    type="text"
                    className="form-input w-full text-sm h-12"
                    value={form.beneficiary_id ?? ""}
                    placeholder="Code, Name, Mobile"
                    onChange={(e) => {
                      setForm({ ...form, beneficiary_id: e.target.value });
                      if (beneficiary) setBeneficiary(null);
                      setBeneficiaryError(null);
                    }}
                  />
                  {beneficiaryError && (
                    <p className="text-xs text-danger mt-1">
                      {beneficiaryError}
                    </p>
                  )}
                </div>
                <div className="min-w-0">
                  {beneficiary ? (
                    <div className="h-full">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Selected Beneficiary
                      </label>
                      <div className="flex h-full flex-col justify-between gap-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/50 p-4 shadow-sm">
                        <div className="min-w-0 space-y-2">
                          <h5 className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {beneficiary.first_name} {beneficiary.last_name}
                          </h5>
                          <p className="text-xs text-slate-500 flex flex-wrap gap-2">
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              Code:
                            </span>
                            <span className="truncate">
                              {beneficiary.beneficiary_code || "—"}
                            </span>
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              | Mobile:
                            </span>
                            <span className="truncate">
                              {beneficiary.mobile_no || "—"}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              Category:
                            </span>{" "}
                            <span className="truncate block">
                              {getCategoryName(
                                beneficiary.benefit_category_id,
                              ) ||
                                beneficiary.category ||
                                "—"}
                            </span>
                          </p>
                          <div className="text-xs text-slate-500">
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              Status:
                            </span>{" "}
                            <span
                              className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${(beneficiary.status || "active").toLowerCase() === "active" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"}`}
                            >
                              {beneficiary.status || "Active"}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0">
                          <button
                            type="button"
                            className="btn btn-sm bg-danger/10 text-danger hover:bg-danger hover:text-white w-full md:w-auto"
                            onClick={() => {
                              setBeneficiary(null);
                              setForm({ ...form, beneficiary_id: "" });
                              setSearchResults([]);
                              setShowResults(false);
                            }}
                          >
                            Change
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Found Beneficiary
                      </label>
                      <input
                        type="text"
                        className="form-input w-full h-12 text-sm bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500"
                        value="None selected"
                        readOnly
                      />
                    </div>
                  )}
                </div>

                {showResults && !beneficiary && (
                  <div className="md:col-span-2 mt-2">
                    {searchResults.length > 0 ? (
                      <div className="overflow-x-hidden border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 shadow-sm">
                        <table className="table-fixed w-full divide-y divide-slate-200 dark:divide-slate-700 text-sm text-left">
                          <thead className="bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                              <th className="px-4 py-3 w-12">#</th>
                              <th className="px-4 py-3 w-32">Code</th>
                              <th className="px-4 py-3">Name</th>
                              <th className="px-4 py-3 w-32">Mobile</th>
                              <th className="px-4 py-3 w-32">
                                Benefit Category
                              </th>
                              <th className="px-4 py-3 w-28">Status</th>
                              <th className="px-4 py-3 w-24 text-right">
                                Action
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                            {searchResults.map((b, idx) => (
                              <tr
                                key={b.id || b.uuid || idx}
                                className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                              >
                                <td className="px-4 py-2 align-top">
                                  {idx + 1}
                                </td>
                                <td className="px-4 py-2 font-mono text-xs align-top truncate">
                                  {highlightMatch(
                                    b.beneficiary_code || "",
                                    String(form.beneficiary_id || ""),
                                  )}
                                </td>
                                <td className="px-4 py-2 align-top truncate max-w-[220px]">
                                  {highlightMatch(
                                    `${b.first_name || ""} ${b.last_name || ""}`,
                                    String(form.beneficiary_id || ""),
                                  )}
                                </td>
                                <td className="px-4 py-2 align-top truncate">
                                  {highlightMatch(
                                    String(b.mobile_no || ""),
                                    String(form.beneficiary_id || ""),
                                  )}
                                </td>
                                <td className="px-4 py-2 align-top truncate">
                                  {getCategoryName(b.benefit_category_id) ||
                                    b.category ||
                                    "—"}
                                </td>
                                <td className="px-4 py-2 align-top text-center">
                                  <span
                                    className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full ${(b.status || "active").toLowerCase() === "active" ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"}`}
                                  >
                                    {b.status || "Active"}
                                  </span>
                                </td>
                                <td className="px-4 py-2 text-right align-top">
                                  <button
                                    type="button"
                                    className="btn btn-sm bg-primary text-white text-xs"
                                    onClick={() => handleSelectBeneficiary(b)}
                                  >
                                    Select
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="p-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 text-sm bg-white dark:bg-slate-900">
                        No beneficiaries found.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <h4 className="font-semibold mb-3 text-sm text-slate-700 dark:text-slate-300">
              2. Issue Details
            </h4>

            <div className="grid grid-cols-1 gap-6">
              <div className="grid md:grid-cols-2 grid-cols-1 gap-6 items-start">
                {/* Item Type dropdown */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Item Type
                  </label>
                  <select
                    className="form-select w-full text-sm"
                    value={selectedItemType ?? ""}
                    onChange={(e) => {
                      setSelectedItemType(
                        e.target.value ? Number(e.target.value) : null,
                      );
                      setForm({ ...form, item_id: "" });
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

                {/* Autocomplete Item search */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Item <span className="text-red-500">*</span>
                  </label>
                  <div className="relative" ref={itemDropdownRef}>
                    <div
                      className={`form-input w-full text-sm flex items-center justify-between cursor-pointer ${errors.item_id ? "border-red-500" : ""}`}
                      onClick={() => {
                        setShowItemDropdown((prev) => !prev);
                      }}
                    >
                      <span
                        className={
                          form.item_id
                            ? "text-slate-900 dark:text-white"
                            : "text-slate-400"
                        }
                      >
                        {form.item_id
                          ? (() => {
                              const found = items.find(
                                (i) => String(i.id) === String(form.item_id),
                              );
                              return found
                                ? `${found.code ?? "—"} — ${found.name} (Stock: ${fmtNumber(found.current_stock)} ${found.unit})`
                                : "Select item";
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
                          {filteredItems.length > 0 ? (
                            filteredItems.map((item) => (
                              <li
                                key={item.id}
                                onClick={() => {
                                  // Only block 0-stock for non-Finance items
                                  if (!isFinanceTypeSelected && Number(item.current_stock) < 1) {
                                    handleErrorResponse(
                                      "Out of Stock",
                                      "select",
                                      "This item has 0 available stock and cannot be issued.",
                                    );
                                    return;
                                  }
                                  setForm({
                                    ...form,
                                    item_id: String(item.id),
                                  });
                                  setErrors({ ...errors, item_id: "" });
                                  setItemSearch("");
                                  setShowItemDropdown(false);
                                }}
                                className={`px-3 py-2.5 text-sm cursor-pointer flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                                  String(form.item_id) === String(item.id)
                                    ? "bg-primary/5 text-primary font-medium"
                                    : "text-slate-800 dark:text-slate-200"
                                }`}
                              >
                                <div>
                                  <span className="font-mono text-xs text-slate-400 mr-2">
                                    {item.code ?? "—"}
                                  </span>
                                  <span>{item.name}</span>
                                </div>
                                <span className="text-xs text-slate-400 ml-2 shrink-0">
                                  {isFinanceTypeSelected
                                    ? item.unit
                                    : `${fmtNumber(item.current_stock)} ${item.unit}`}
                                </span>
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

                {/* NGO Fund Balance card — shown when Finance type selected */}
                {isFinanceTypeSelected && (
                  <div className="md:col-span-2">
                    <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide mb-1">
                          Available NGO Fund Balance
                        </p>
                        {ngoFundLoading ? (
                          <p className="text-sm text-slate-400">Loading...</p>
                        ) : ngoFundBalance !== null ? (
                          <p className="text-lg font-bold text-blue-700 dark:text-blue-300">
                            ₹{ngoFundBalance.toLocaleString("en-IN")}
                          </p>
                        ) : (
                          <p className="text-sm text-slate-400">Unable to fetch balance</p>
                        )}
                      </div>
                      <i className="mgc_wallet_3_line text-3xl text-blue-300 dark:text-blue-700" />
                    </div>
                  </div>
                )}

                <div>
                  <Input
                    label={
                      <>
                        {isFinanceTypeSelected
                          ? "Amount (INR)"
                          : selectedItem
                          ? detectInputType(
                              selectedItem.category || "",
                              selectedItem.name || "",
                            )
                          : "Quantity"}{" "}
                        <span className="text-red-500">*</span>
                      </>
                    }
                    type="number"
                    step={isFinanceTypeSelected ? "0.01" : "1"}
                    value={form.qty}
                    required
                    onChange={(v) => {
                      setForm({ ...form, qty: v });
                      setErrors({ ...errors, qty: "" });
                    }}
                    error={errors.qty}
                  />
                </div>
                <div>
                  <Select
                    label="Purpose"
                    value={form.purpose}
                    options={purposes}
                    onChange={(v) =>
                      setForm({ ...form, purpose: v as StockOutPurpose })
                    }
                  />
                </div>
                <div>
                  <Input
                    label="Source"
                    type="text"
                    value="Issue Stock"
                    disabled
                    onChange={() => {}}
                  />
                </div>
                <div>
                  <Input
                    label={
                      <>
                        Issue Date <span className="text-red-500">*</span>
                      </>
                    }
                    type="date"
                    value={form.issue_date}
                    required
                    onChange={(v) => {
                      setForm({ ...form, issue_date: v });
                      setErrors({ ...errors, issue_date: "" });
                    }}
                    error={errors.issue_date}
                  />
                </div>
                <div>
                  <Input
                    label="Issued By"
                    value={user?.name || ""}
                    disabled
                    onChange={() => {}}
                  />
                </div>
                <div>
                  <Input
                    label="Remarks"
                    value={form.remarks || ""}
                    onChange={(v) => setForm({ ...form, remarks: v })}
                  />
                </div>
                {isFinanceTypeSelected && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Payment Mode <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="form-select w-full text-sm"
                      value={form.payment_mode || ""}
                      onChange={(e) => setForm({ ...form, payment_mode: e.target.value })}
                    >
                      <option value="">Select Payment Mode</option>
                      <option value="Cash">Cash</option>
                      <option value="Online">Online</option>
                    </select>
                  </div>
                )}
                {/* Informational Alerts & Benefit Tracking */}
                {form.item_id && selectedItem && !isFinanceTypeSelected && (
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    Available:{" "}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {selectedItem.current_stock ?? 0} {selectedItem.unit || "Pcs"}
                    </strong>
                  </div>
                )}
              </div>

            </div>
            <div className="flex justify-start gap-3 mt-6">
              <button
                type="submit"
                className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!beneficiary}
              >
                Issue Stock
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

export default StockOutPage;
