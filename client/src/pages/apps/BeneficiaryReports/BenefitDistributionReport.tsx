import React, { useEffect, useState, useRef, useCallback } from "react";
import { API } from "@/config";
import { format } from "date-fns";
import { PageBreadcrumb, PaginationControls } from "../../../components";


/* ─── Searchable Dropdown Component ─── */
interface SearchableDropdownProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allLabel?: string;
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  label,
  value,
  options,
  onChange,
  placeholder = "Search...",
  disabled = false,
  allLabel = "All",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const allOptions = [{ value: "All", label: allLabel }, ...options];
  const filtered = allOptions.filter((o) =>
    o.label.toLowerCase().includes(search.toLowerCase())
  );

  const selectedLabel =
    allOptions.find((o) => o.value === value)?.label || allLabel;

  return (
    <div ref={wrapperRef} className="relative">
      <label className="mb-2 block">{label}</label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setIsOpen(!isOpen);
            setSearch("");
            setTimeout(() => inputRef.current?.focus(), 50);
          }
        }}
        className={`form-select w-full sm:w-52 text-left flex items-center justify-between ${
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        <span className="truncate">{selectedLabel}</span>
        <i className={`mgc_down_line text-xs transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1 w-full sm:w-52 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-gray-200 dark:border-gray-700">
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={placeholder}
              className="form-input w-full text-sm"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          {/* Options list */}
          <div className="overflow-y-auto max-h-44">
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-400">No results found</div>
            ) : (
              filtered.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => {
                    onChange(o.value);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors ${
                    o.value === value
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-gray-700 dark:text-gray-200"
                  }`}
                >
                  {o.label}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};


/* ─── Benefit Distribution Report ─── */
const BenefitDistributionReport = () => {
  const [reportData, setReportData] = useState<any[]>([]);
  const [reportLoading, setReportLoading] = useState(false);

  const getDefaultDates = () => {
    const today = new Date();
    const month = today.getMonth();
    const year = today.getFullYear();
    const startYear = month >= 3 ? year : year - 1;
    return {
      start: `${startYear}-04-01`,
      end: format(today, "yyyy-MM-dd"),
    };
  };

  const [filters, setFilters] = useState({
    fromDate: getDefaultDates().start,
    toDate: getDefaultDates().end,
    category: "All",
    subcategory: "All",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Dropdown state
  const [categoryList, setCategoryList] = useState<any[]>([]);
  const [subcategoryList, setSubcategoryList] = useState<any[]>([]);

  useEffect(() => {
    fetchFilterOptions();
    fetchReportData();
  }, []);

  const fetchFilterOptions = async () => {
    try {
      // Fetch benefit categories from stock master
      const res = await API.get("/stock/master-categories");
      if (res.data?.data) {
        const categories = (res.data.data as any[]).map((c: any) => ({
          id: c.id,
          label: c.type_name || c.name,
        }));
        setCategoryList(categories);
      }
    } catch (error) {
      console.error("Error fetching filter options:", error);
    }


  };

  // When category changes, load subcategories
  const handleCategoryChange = async (categoryLabel: string) => {
    setFilters((prev) => ({ ...prev, category: categoryLabel, subcategory: "All" }));
    setSubcategoryList([]);
    if (categoryLabel === "All") return;
    try {
      const selectedCategory = categoryList.find((c) => c.label === categoryLabel);
      if (selectedCategory) {
        const res = await API.get(`/stock/master-items?category_id=${selectedCategory.id}`);
        if (res.data?.data) {
          const subs = (res.data.data as any[]).map((s: any) => ({
            id: s.id,
            label: s.name || s.type_name,
          }));
          setSubcategoryList(subs);
        }
      }
    } catch (error) {
      console.error("Error fetching subcategories:", error);
    }
  };

  const handleResetFilters = () => {
    const defaultF = {
      fromDate: getDefaultDates().start,
      toDate: getDefaultDates().end,
      category: "All",
      subcategory: "All",
    };
    setFilters(defaultF);
    setSubcategoryList([]);
    setCurrentPage(1);
    fetchReportData(defaultF);
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    fetchReportData();
  };

  const fetchReportData = async (overrideF?: any) => {
    const activeFilters = overrideF || filters;
    try {
      setReportLoading(true);
      const queryParams = new URLSearchParams();
      queryParams.append("type", "benefit-distribution-report");
      if (activeFilters.fromDate) queryParams.append("fromDate", activeFilters.fromDate);
      if (activeFilters.toDate) queryParams.append("toDate", activeFilters.toDate);

      const res = await API.get(`/beneficiary-reports?${queryParams.toString()}`);
      if (res.data?.success) {
        setReportData(res.data.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch report data", error);
    } finally {
      setReportLoading(false);
    }
  };

  // Client-side filtering by category, subcategory, and program
  const filteredData = reportData.filter((row) => {
    // Category filter - match against item_name or benefit_type
    if (filters.category !== "All") {
      const categoryMatch =
        (row.benefit_type || "").toLowerCase() === filters.category.toLowerCase() ||
        (row.item_name || "").toLowerCase().includes(filters.category.toLowerCase());
      if (!categoryMatch) return false;
    }

    // Subcategory filter - match against item_name
    if (filters.subcategory !== "All") {
      const subcategoryMatch =
        (row.item_name || "").toLowerCase() === filters.subcategory.toLowerCase();
      if (!subcategoryMatch) return false;
    }

    return true;
  });

  const exportToCSV = () => {
    if (!filteredData || filteredData.length === 0) return;

    const dataToExport = filteredData.map((row, idx) => ({
      "Sl No": idx + 1,
      "Dist. Date": row.issue_date ? format(new Date(row.issue_date), "dd/MM/yyyy") : "-",
      Beneficiary: row.beneficiary_name || "-",
      "Benefit Type": row.benefit_type || "-",
      Item: row.item_name || "-",
      Qty: row.qty || 0,
      Unit: row.unit || "-",
      "Est. Value": row.est_value || 0,
      "Provided By": row.provided_by || "-",
    }));

    const headers = Object.keys(dataToExport[0]);
    const rows = dataToExport.map((r) => Object.values(r));

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row.map((cell: any) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `benefit-distribution-report_${format(new Date(), "yyyyMMdd")}.csv`;
    link.click();
  };

  const pagedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Build dropdown options
  const categoryOptions = categoryList.map((c) => ({
    value: c.label,
    label: c.label,
  }));

  const subcategoryOptions = subcategoryList.map((s) => ({
    value: s.label,
    label: s.label,
  }));

  return (
    <div>
      <PageBreadcrumb
        title="Benefit Distribution Report"
        name="Reports"
        breadCrumbItems={["Apps", "Beneficiary Reports", "Benefit Distribution Report"]}
      />

      <div className="card mb-6">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="card-title">Filters &amp; Options</h4>
            <button
              onClick={exportToCSV}
              disabled={reportLoading || filteredData.length === 0}
              className="btn bg-emerald-600 text-white"
            >
              <i className="mgc_download_line me-2" />
              Export Data
            </button>
          </div>
          <div className="flex flex-wrap gap-3 items-end">
            {/* Date filters */}
            <div>
              <label className="mb-2 block">From Date</label>
              <input
                name="fromDate"
                value={filters.fromDate}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, fromDate: e.target.value }))
                }
                type="date"
                className="form-input w-full sm:w-40"
              />
            </div>
            <div>
              <label className="mb-2 block">To Date</label>
              <input
                name="toDate"
                value={filters.toDate}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, toDate: e.target.value }))
                }
                type="date"
                className="form-input w-full sm:w-40"
              />
            </div>

            {/* Category searchable dropdown */}
            <SearchableDropdown
              label="Category"
              value={filters.category}
              options={categoryOptions}
              onChange={(val) => handleCategoryChange(val)}
              placeholder="Search categories..."
              allLabel="All Categories"
            />

            {/* Subcategory searchable dropdown */}
            <SearchableDropdown
              label="Subcategory"
              value={filters.subcategory}
              options={subcategoryOptions}
              onChange={(val) =>
                setFilters((prev) => ({ ...prev, subcategory: val }))
              }
              placeholder="Search subcategories..."
              allLabel="All Subcategories"
              disabled={subcategoryList.length === 0}
            />


            <div>
              <button
                onClick={handleResetFilters}
                className="btn bg-gray-500 text-white mr-2"
              >
                Reset Filters
              </button>
              <button onClick={handleApplyFilters} className="btn bg-primary text-white">
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        {reportLoading ? (
          <div className="flex justify-center items-center h-64 text-gray-500">
            <svg
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-500"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            Generating report...
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full table-fixed divide-y divide-gray-300 dark:divide-gray-700 text-sm">
              <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800 text-gray-900 dark:text-gray-200 uppercase text-xs tracking-wider">
                <tr>
                  <th className="px-4 py-4 text-left font-semibold w-16">Sl No</th>
                  <th className="px-6 py-4 text-left font-semibold">Dist. Date</th>
                  <th className="px-6 py-4 text-left font-semibold">Beneficiary</th>
                  <th className="px-6 py-4 text-left font-semibold">Benefit Type</th>
                  <th className="px-6 py-4 text-left font-semibold">Item</th>
                  <th className="px-6 py-4 text-right font-semibold">Qty</th>
                  <th className="px-6 py-4 text-left font-semibold">Unit</th>
                  <th className="px-6 py-4 text-right font-semibold">Est. Value</th>
                  <th className="px-6 py-4 text-left font-semibold">Provided By</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {pagedData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-4 py-4 text-gray-900 text-center">
                      {(currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                      {row.issue_date ? format(new Date(row.issue_date), "dd/MM/yyyy") : "-"}
                    </td>
                    <td className="px-6 py-4 text-gray-900 font-medium">
                      {row.beneficiary_name || "-"}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{row.benefit_type || "-"}</td>
                    <td className="px-6 py-4 text-gray-600">{row.item_name || "-"}</td>
                    <td className="px-6 py-4 text-right text-gray-900 font-medium">
                      {row.qty || "0"}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{row.unit || "-"}</td>
                    <td className="px-6 py-4 text-right text-gray-600">
                      ₹{parseFloat(row.est_value || "0").toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{row.provided_by || "-"}</td>
                  </tr>
                ))}
                {filteredData.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                      No data found for this report.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {!reportLoading && filteredData.length > 0 && (
          <PaginationControls
            currentPage={currentPage}
            totalPages={Math.ceil(filteredData.length / itemsPerPage)}
            startIndex={(currentPage - 1) * itemsPerPage}
            totalItems={filteredData.length}
            itemsOnPage={Math.min(
              itemsPerPage,
              filteredData.length - (currentPage - 1) * itemsPerPage
            )}
            onPageChange={setCurrentPage}
          />
        )}
      </div>
    </div>
  );
};

export default BenefitDistributionReport;
