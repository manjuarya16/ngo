import React, { useState, useEffect } from "react";
import { PageBreadcrumb, PaginationControls } from "../../../components";
import api from "../../../config";


const formatCurrency = (val: number | null) => {
  if (val === null) return "—";
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val).replace("₹", "₹");
};

const formatDate = (dateStr: string) => {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date).replace(/ /g, ' ');
};

const getDefaultDates = () => {
  const today = new Date();
  const month = today.getMonth();
  const year = today.getFullYear();
  const startYear = month >= 3 ? year : year - 1;
  const formatDateString = (d: Date) => d.toISOString().split('T')[0];
  return {
    start: `${startYear}-04-01`,
    end: formatDateString(today)
  };
};

const TransactionLedger = () => {
  const [ledgerData, setLedgerData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const defaultDates = getDefaultDates();
  const [filters, setFilters] = useState({
    startDate: defaultDates.start,
    endDate: defaultDates.end,
    paymentMode: 'All'
  });

  const fetchLedger = async () => {
    setLoading(true);
    setCurrentPage(1);
    try {
      const queryParams = new URLSearchParams();
      if (filters.startDate) queryParams.append('startDate', filters.startDate);
      if (filters.endDate) queryParams.append('endDate', filters.endDate);
      if (filters.paymentMode && filters.paymentMode !== 'All') queryParams.append('paymentMode', filters.paymentMode);
      
      const response = await api.get(`/finance/transaction-ledger?${queryParams.toString()}`);
      setLedgerData(response.data);
    } catch (error) {
      console.error("Failed to fetch transaction ledger:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleApplyFilters = () => {
    fetchLedger();
  };

  const handleResetFilters = () => {
    const dates = getDefaultDates();
    setFilters({ startDate: dates.start, endDate: dates.end, paymentMode: 'All' });
    // setTimeout to ensure state is updated before fetching if we don't want to use useEffect for filters
    setTimeout(() => {
      setLoading(true);
      setCurrentPage(1);
      const queryParams = new URLSearchParams();
      queryParams.append('startDate', dates.start);
      queryParams.append('endDate', dates.end);
      api.get(`/finance/transaction-ledger?${queryParams.toString()}`)
        .then(response => setLedgerData(response.data))
        .catch(error => console.error(error))
        .finally(() => setLoading(false));
    }, 0);
  };

  const totalPages = Math.ceil(ledgerData.length / itemsPerPage) || 1;
  const paginatedData = ledgerData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div>
      <PageBreadcrumb
        title="Transaction Ledger"
        name="Reports"
        breadCrumbItems={["Apps", "Finance & Accounts", "Transaction Ledger"]}
      />

      <div className="card mb-6 mt-4">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="card-title">Transaction Ledger</h4>
            <button
              disabled={loading || ledgerData.length === 0}
              className="btn bg-emerald-600 text-white"
            >
              <i className="mgc_download_line me-2" />
              Export Data
            </button>
          </div>
          
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">From Date</label>
              <input 
                name="startDate" 
                value={filters.startDate} 
                onChange={handleFilterChange} 
                type="date" 
                className="form-input w-full sm:w-40" 
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">To Date</label>
              <input 
                name="endDate" 
                value={filters.endDate} 
                onChange={handleFilterChange} 
                type="date" 
                className="form-input w-full sm:w-40" 
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Payment Mode</label>
              <select 
                name="paymentMode" 
                value={filters.paymentMode} 
                onChange={handleFilterChange} 
                className="form-select w-full sm:w-40"
              >
                <option value="All">All</option>
                <option value="Cash">Cash</option>
                <option value="Online">Online</option>
              </select>
            </div>
            <div>
              <button 
                onClick={handleResetFilters}
                className="btn bg-gray-500 text-white mr-2"
              >
                Reset Filters
              </button>
              <button 
                onClick={handleApplyFilters}
                className="btn bg-primary text-white"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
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
              <table className="w-full table-fixed divide-y divide-gray-300 dark:divide-gray-700 text-sm">
              <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800 text-gray-900 dark:text-gray-200 uppercase text-xs tracking-wider">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Date</th>
                  <th className="px-6 py-4 text-left font-semibold">Type</th>
                  <th className="px-6 py-4 text-left font-semibold">Particulars</th>
                  <th className="px-6 py-4 text-left font-semibold">Payment Mode</th>
                  <th className="px-6 py-4 text-right font-semibold">Debit</th>
                  <th className="px-6 py-4 text-right font-semibold">Credit</th>
                  <th className="px-6 py-4 text-right font-semibold">Balance</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">No transactions found</td>
                  </tr>
                ) : (
                  paginatedData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4 text-gray-500 whitespace-nowrap">{formatDate(row.txn_date)}</td>
                      <td className="px-6 py-4 text-gray-600 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 py-1 px-2 rounded text-xs font-medium bg-gray-100 text-gray-800">
                          {row.txn_type || "N/A"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{row.description}</td>
                      <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 py-1 px-2 rounded text-xs font-medium ${row.payment_mode === 'Cash' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>
                          {row.payment_mode || "Online"}
                        </span>
                      </td>
                      <td className={`px-6 py-4 text-right whitespace-nowrap font-medium ${row.debit ? 'text-red-500' : 'text-gray-400'}`}>
                        {row.debit ? row.debit : '—'}
                      </td>
                      <td className={`px-6 py-4 text-right whitespace-nowrap font-medium ${row.credit ? 'text-green-500' : 'text-gray-400'}`}>
                        {row.credit ? row.credit : '—'}
                      </td>
                      <td className="px-6 py-4 text-gray-900 font-bold text-right whitespace-nowrap">
                        {formatCurrency(row.balance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-slate-800 border-t border-gray-200 dark:border-gray-700">
                <tr>
                  <td colSpan={6} className="px-6 py-3 text-xs text-gray-500">Running balance shown in rightmost column</td>
                  <td className="px-6 py-3 text-xs text-gray-500 text-right">Closing balance carried forward</td>
                </tr>
              </tfoot>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {!loading && ledgerData.length > 0 && (
            <PaginationControls
              currentPage={currentPage}
              totalPages={Math.ceil(ledgerData.length / itemsPerPage)}
              startIndex={(currentPage - 1) * itemsPerPage}
              totalItems={ledgerData.length}
              itemsOnPage={Math.min(
                itemsPerPage,
                ledgerData.length - (currentPage - 1) * itemsPerPage
              )}
              onPageChange={setCurrentPage}
            />
          )}
          </>
        )}
      </div>
    </div>
  );
};

export default TransactionLedger;
