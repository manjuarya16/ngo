import React, { useEffect, useState } from "react";
import { API } from "@/config";
import { format } from "date-fns";
import { PageBreadcrumb, PaginationControls } from "../../../components";

const ProgramEnrollmentReport = () => {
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
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    setCurrentPage(1);
    fetchReportData();
  }, []);

  const handleFilterChange = (e: any) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleResetFilters = () => {
    const defaultF = {
      fromDate: getDefaultDates().start,
      toDate: getDefaultDates().end,
    };
    setFilters(defaultF);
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
      queryParams.append("type", "program-enrollment-report");
      Object.entries(activeFilters).forEach(([key, val]) => {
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
    if (!reportData || reportData.length === 0) return;

    const dataToExport = reportData.map((row, idx) => ({
      "Sl No": idx + 1,
      "Enrollment ID": row.enrollment_id || "-",
      Beneficiary: row.beneficiary_name || "-",
      Program: row.program_name || "-",
      Project: row.project_name || "-",
      "Enrollment Date": row.enrollment_date
        ? format(new Date(row.enrollment_date), "dd/MM/yyyy")
        : "-",
      Status: row.status || "-",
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
    link.download = `program-enrollment-report_${format(new Date(), "yyyyMMdd")}.csv`;
    link.click();
  };

  return (
    <div>
      <PageBreadcrumb
        title="Program Enrollment Report"
        name="Reports"
        breadCrumbItems={["Apps", "Beneficiary Reports", "Program Enrollment Report"]}
      />

      <div className="card mb-6">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="card-title">Filters &amp; Options</h4>
            <button
              onClick={exportToCSV}
              disabled={reportLoading || reportData.length === 0}
              className="btn bg-emerald-600 text-white"
            >
              <i className="mgc_download_line me-2" />
              Export Data
            </button>
          </div>
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="mb-2 block">From Date</label>
              <input
                name="fromDate"
                value={filters.fromDate}
                onChange={handleFilterChange}
                type="date"
                className="form-input w-full sm:w-40"
              />
            </div>
            <div>
              <label className="mb-2 block">To Date</label>
              <input
                name="toDate"
                value={filters.toDate}
                onChange={handleFilterChange}
                type="date"
                className="form-input w-full sm:w-40"
              />
            </div>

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
                  <th className="px-6 py-4 text-left font-semibold">Enrollment ID</th>
                  <th className="px-6 py-4 text-left font-semibold">Beneficiary</th>
                  <th className="px-6 py-4 text-left font-semibold">Program</th>
                  <th className="px-6 py-4 text-left font-semibold">Project</th>
                  <th className="px-6 py-4 text-left font-semibold">Enrollment Date</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {reportData
                  .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                  .map((row: any, idx: number) => (
                    <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-4 text-gray-900 text-center">
                        {(currentPage - 1) * itemsPerPage + idx + 1}
                      </td>
                      <td className="px-6 py-4 text-gray-900">{row.enrollment_id || "-"}</td>
                      <td className="px-6 py-4 text-gray-900 font-medium">
                        {row.beneficiary_name || "-"}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{row.program_name || "-"}</td>
                      <td className="px-6 py-4 text-gray-600">{row.project_name || "-"}</td>
                      <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                        {row.enrollment_date
                          ? format(new Date(row.enrollment_date), "dd/MM/yyyy")
                          : "-"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium ${
                            row.status === "Enrolled"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-gray-50 text-gray-600 border border-gray-200"
                          }`}
                        >
                          {row.status || "-"}
                        </span>
                      </td>
                    </tr>
                  ))}
                {reportData.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      No data found for this report.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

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
            onPageChange={setCurrentPage}
          />
        )}
      </div>
    </div>
  );
};

export default ProgramEnrollmentReport;
