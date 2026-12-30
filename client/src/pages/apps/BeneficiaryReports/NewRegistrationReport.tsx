import React, { useEffect, useState } from "react";
import { API } from "@/config";
import { format } from "date-fns";
import { PageBreadcrumb, PaginationControls } from "../../../components";
import { dropdownService } from "../Beneficiary/services/dropdownService";

const NewRegistrationReport = () => {
  const [reportData, setReportData] = useState<any[]>([]);
  const [reportLoading, setReportLoading] = useState(false);

  const getDefaultDates = () => {
    const today = new Date();
    return {
      start: "", // No from-date restriction by default — show all beneficiaries
      end: format(today, "yyyy-MM-dd"),
    };
  };

  const [filters, setFilters] = useState({
    fromDate: getDefaultDates().start,
    toDate: getDefaultDates().end,
    entity_type: "All",
    vulnerability: "All",
    status: "All",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Dropdown lists
  const [vulnerabilityTypeList, setVulnerabilityTypeList] = useState<any[]>([]);

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  const fetchFilterOptions = async () => {
    try {
      const vulnerabilities = await dropdownService.getDropdownsByCategory("Vulnerability Type");
      setVulnerabilityTypeList(vulnerabilities);
    } catch (error) {
      console.error("Error fetching filter options:", error);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchReportData();
  }, []); // Initial load only

  const handleFilterChange = (e: any) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    fetchReportData();
  };

  const handleResetFilters = () => {
    const defaultF = {
      fromDate: getDefaultDates().start,
      toDate: getDefaultDates().end,
      entity_type: "All",
      vulnerability: "All",
      status: "All",
    };
    setFilters(defaultF);
    setCurrentPage(1);
    fetchReportData(defaultF);
  };

  const fetchReportData = async (overrideF?: any) => {
    setReportLoading(true);
    try {
      const activeF = overrideF || filters;
      const queryParams = new URLSearchParams();
      queryParams.append("type", "new-registration-report");
      Object.entries(activeF).forEach(([key, val]) => {
        if (val) queryParams.append(key, val as string);
      });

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

  const exportToCSV = () => {
    if (reportData.length === 0) return;

    const csvHeaders = [
      "Sl No",
      "Beneficiary ID",
      "Type",
      "Name",
      "Gender",
      "Mobile",
      "Registration Date",
      "Category",
      "Vulnerability Type",
      "Status",
    ];

    const csvContent = [
      csvHeaders.join(","),
      ...reportData.map((row: any, idx: number) => {
        const rowData = [
          idx + 1,
          row.beneficiary_code,
          row.entity_type_name,
          row.name,
          row.gender,
          row.mobile_no,
          row.registration_date
            ? format(new Date(row.registration_date), "dd/MM/yyyy")
            : "-",
          row.category,
          row.vulnerability_type,
          row.status,
        ];
        return rowData
          .map((cell: any) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `new-registration-report_${format(new Date(), "yyyyMMdd")}.csv`;
    link.click();
  };

  return (
    <div>
      <PageBreadcrumb
        title="Beneficiary Registration Report"
        name="Reports"
        breadCrumbItems={["Apps", "Beneficiary Reports", "Beneficiary Registration Report"]}
      />

      <div className="card mb-6">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="card-title">Filters &amp; Options</h4>
            <button
              onClick={exportToCSV}
              disabled={reportLoading || reportData.length === 0}
              className="btn bg-green-600 text-white disabled:opacity-50"
            >
              <i className="ri-file-excel-2-line mr-1"></i> Export to CSV
            </button>
          </div>
          <div className="flex flex-wrap gap-3 items-end mb-4">
            <div>
              <label className="mb-2 block">Beneficiary Type</label>
              <select
                name="entity_type"
                value={filters.entity_type}
                onChange={handleFilterChange}
                className="form-select w-full sm:w-40"
              >
                <option value="All">All</option>
                <option value="Person">Person</option>
                <option value="Organization">Organization</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block">Vulnerability Type</label>
              <select
                name="vulnerability"
                value={filters.vulnerability}
                onChange={handleFilterChange}
                className="form-select w-full sm:w-40"
              >
                <option value="All">All</option>
                {vulnerabilityTypeList.map((v) => (
                  <option key={v.id} value={v.label}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block">Status</label>
              <select
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                className="form-select w-full sm:w-40"
              >
                <option value="All">All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Under Review">Under Review</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block">From Date</label>
              <input
                name="fromDate"
                value={filters.fromDate}
                onChange={handleFilterChange}
                type="date"
                className="form-input w-full sm:w-32"
              />
            </div>
            <div>
              <label className="mb-2 block">To Date</label>
              <input
                name="toDate"
                value={filters.toDate}
                onChange={handleFilterChange}
                type="date"
                className="form-input w-full sm:w-32"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleResetFilters} className="btn bg-gray-500 text-white">
              Reset Filters
            </button>
            <button onClick={handleApplyFilters} className="btn bg-primary text-white">
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      <div className="card min-h-[500px]">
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
          <>
            <div className="overflow-x-auto w-full">
              <table className="w-full divide-y divide-gray-300 dark:divide-gray-700 text-sm">
                <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800 text-gray-900 dark:text-gray-200 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-4 py-4 text-left font-semibold w-16">Sl No</th>
                    <th className="px-6 py-4 text-left font-semibold">Beneficiary ID</th>
                    <th className="px-6 py-4 text-left font-semibold">Type</th>
                    <th className="px-6 py-4 text-left font-semibold">Name</th>
                    <th className="px-6 py-4 text-left font-semibold">Gender</th>
                    <th className="px-6 py-4 text-left font-semibold">Mobile</th>
                    <th className="px-6 py-4 text-left font-semibold">Registration Date</th>
                    <th className="px-6 py-4 text-left font-semibold">Category</th>
                    <th className="px-6 py-4 text-left font-semibold">Vulnerability Type</th>
                    <th className="px-6 py-4 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                  {reportData
                    .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                    .map((row: any, idx: number) => (
                      <tr
                        key={row.beneficiary_uuid || idx}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                      >
                        <td className="px-4 py-4 text-gray-500 text-center">
                          {(currentPage - 1) * itemsPerPage + idx + 1}
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">
                          {row.beneficiary_code || "-"}
                        </td>
                        <td className="px-6 py-4 text-gray-500">{row.entity_type_name || "-"}</td>
                        <td className="px-6 py-4 text-gray-900 dark:text-gray-100">{row.name || "-"}</td>
                        <td className="px-6 py-4 text-gray-500">{row.gender || "-"}</td>
                        <td className="px-6 py-4 text-gray-500">{row.mobile_no || "-"}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                          {row.registration_date
                            ? format(new Date(row.registration_date), "dd/MM/yyyy")
                            : "-"}
                        </td>
                        <td className="px-6 py-4 text-gray-500">{row.category || "-"}</td>
                        <td className="px-6 py-4 text-gray-500">{row.vulnerability_type || "-"}</td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`inline-block whitespace-nowrap px-2.5 py-1 text-xs rounded-full font-medium ${row.status?.toLowerCase() === "active"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : row.status?.toLowerCase() === "inactive"
                                ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                : row.status?.toLowerCase() === "under review"
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                  : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                              }`}
                          >
                            {row.status || "Active"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  {reportData.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-6 py-8 text-center text-gray-500">
                        No records found matching your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {!reportLoading && reportData.length > 0 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={Math.ceil(reportData.length / itemsPerPage)}
                startIndex={(currentPage - 1) * itemsPerPage}
                totalItems={reportData.length}
                itemsOnPage={Math.min(
                  itemsPerPage,
                  reportData.length - (currentPage - 1) * itemsPerPage
                )}
                onPageChange={(page) => setCurrentPage(page)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default NewRegistrationReport;
