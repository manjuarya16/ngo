import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { API } from "@/config";
import { format } from "date-fns";
import { PageBreadcrumb, PaginationControls } from "../../../components";
import Select from "react-select";
import { useStockStore } from "@/store/stockStore";
import { useStockMasterStore } from "@/store/stockMasterStore";

const StockReports = () => {
  const [searchParams] = useSearchParams();
  const initialReport = searchParams.get('type') || 'stock-in';
  
  const [selectedReport, setSelectedReport] = useState(initialReport);
  const [reportData, setReportData] = useState<any[]>([]);
  const [reportLoading, setReportLoading] = useState(false);

  const { items, getItems, getStockIn, stockIn, stockDonors, fetchStockDonors, benefitCategories, fetchBenefitCategories } = useStockStore();
  const { masters, getAllMasters } = useStockMasterStore();

  const getDefaultDates = () => {
    const today = new Date();
    const month = today.getMonth();
    const year = today.getFullYear();
    const startYear = month >= 3 ? year : year - 1;
    return {
      start: `${startYear}-04-01`,
      end: format(today, 'yyyy-MM-dd')
    };
  };

  const [filters, setFilters] = useState({
    fromDate: getDefaultDates().start,
    toDate: getDefaultDates().end,
    project: '',
    beneficiary: '',
    item: '',
    category: '',
    item_type: '',
    source: '',
    vendor: ''
  });

  const [projectList, setProjectList] = useState<any[]>([]);
  const [beneficiaryList, setBeneficiaryList] = useState<any[]>([]);

  useEffect(() => {
    getItems();
    getStockIn();
    fetchStockDonors();
    fetchBenefitCategories();
    if (!masters.length) getAllMasters();
    
    // Fetch options for Project and Beneficiary
    const fetchDropdownData = async () => {
      try {
        const [projRes, benRes] = await Promise.all([
          API.get("/project-management"),
          API.get("/beneficiary/get-list")
        ]);
        if (projRes.data?.data) setProjectList(projRes.data.data);
        if (benRes.data?.data) setBeneficiaryList(benRes.data.data);
      } catch (err) {
        console.error("Failed to fetch projects/beneficiaries", err);
      }
    };
    fetchDropdownData();
  }, []);

  const projectOptions = Array.from(
    new Set(projectList.map((p: any) => p.project_name || p.title).filter(Boolean))
  )
    .sort((a: any, b: any) => a.localeCompare(b))
    .map(name => ({ value: name, label: name }));

  const beneficiaryOptions = Array.from(
    new Set(beneficiaryList.map((b: any) => {
      if (b.personal_info) return `${b.personal_info.first_name} ${b.personal_info.last_name || ''}`.trim();
      if (b.first_name) return `${b.first_name} ${b.last_name || ''}`.trim();
      return b.name || '';
    }).filter(Boolean))
  )
    .sort((a: any, b: any) => a.localeCompare(b))
    .map(name => ({ value: name, label: name }));

  const vendorOptions = Array.from(
    new Set(
      (filters.source === 'Purchase'
        ? stockIn.filter((s: any) => s.source === 'Purchase' || s.source === 'Self Purchase').map((s: any) => s.vendor_donor_name)
        : filters.source === 'Donation'
        ? [
            ...stockIn.filter((s: any) => s.source === 'Donation').map((s: any) => s.vendor_donor_name),
            ...stockDonors.map((d: any) => d.donor_name)
          ]
        : filters.source
        ? stockIn.filter((s: any) => s.source === filters.source).map((s: any) => s.vendor_donor_name)
        : [
            ...stockIn.map((s: any) => s.vendor_donor_name),
            ...stockDonors.map((d: any) => d.donor_name)
          ]
      ).filter(Boolean)
    )
  )
    .sort()
    .map(name => ({ value: name, label: name }));

  const categoryOptions = Array.from(
    new Set([
      ...benefitCategories.map((c: any) => c.type_name),
      ...items
        .filter((i: any) => i.status !== 'Inactive' && i.status !== 'I')
        .map((i: any) => i.category)
    ].filter(Boolean))
  )
    .sort((a: any, b: any) => a.localeCompare(b))
    .map(name => ({ value: name, label: name }));

  const itemOptions = Array.from(
    new Set(
      items
        .filter((i: any) => i.status !== 'Inactive' && i.status !== 'I')
        .map((i: any) => i.name)
        .filter(Boolean)
    )
  )
    .sort((a: any, b: any) => a.localeCompare(b))
    .map(name => ({ value: name, label: name }));
  
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  // Sync state if URL changes
  useEffect(() => {
    const type = searchParams.get('type');
    if (type && type !== selectedReport) {
      setSelectedReport(type);
    }
  }, [searchParams]);

  useEffect(() => {
    setCurrentPage(1); // Reset page on filter or report change
    setReportData([]); // Clear old data to prevent render crashes during fetch
    fetchReportData(selectedReport);
  }, [selectedReport]);

  const handleFilterChange = (e: any) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const handleResetFilters = () => {
    const defaultF = {
      fromDate: getDefaultDates().start,
      toDate: getDefaultDates().end,
      project: '',
      beneficiary: '',
      item: '',
      category: '',
      item_type: '',
      source: '',
      vendor: ''
    };
    setFilters(defaultF);
    setCurrentPage(1);
    fetchReportData(selectedReport, defaultF);
  };

  const handleApplyFilters = () => {
    setCurrentPage(1);
    fetchReportData(selectedReport);
  };

  const fetchReportData = async (type: string, overrideF?: any) => {
    const activeFilters = overrideF || filters;
    try {
      setReportLoading(true);
      const queryParams = new URLSearchParams();
      queryParams.append('type', type);
      Object.entries(activeFilters).forEach(([key, val]) => {
        if (val) queryParams.append(key, val as string);
      });
      
      const res = await API.get(`/stock-dashboard/reports?${queryParams.toString()}`);
      if (res.data?.success) {
        setReportData(res.data.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch report data", error);
    } finally {
      setReportLoading(false);
    }
  };

  const getReportTitle = () => {
    switch (selectedReport) {
      case 'stock-in': return 'Stock In Report (Purchases & CSR)';
      case 'stock-out': return 'Stock Out Report (Issues & Distribution)';
      case 'stock-ledger': return 'Stock Movement (Ledger)';
      case 'consumable-report': return 'Kind Stock Report';
      case 'inventory-valuation': return 'Stock Summary (Available Qty)';
      default: return 'Detailed Stock Reports';
    }
  };

  const exportToCSV = () => {
    if (!reportData || reportData.length === 0) return;
    
    // Extract headers from the first object, or define explicit mapping
    let headers: string[] = [];
    let rows: any[] = [];
    
    if (selectedReport === 'stock-out') {
      headers = ['ISSUE DATE', 'ITEM', 'CATEGORY', 'PURPOSE', 'QUANTITY', 'SOURCE', 'PROJECT / BENEFICIARY', 'APPROVED BY'];
      rows = reportData.map(r => [
        r.issue_date ? format(new Date(r.issue_date), 'dd MMM yyyy') : '',
        r.item_name,
        r.category,
        r.purpose,
        r.qty,
        r.source || 'Internal',
        r.project_beneficiary,
        r.issued_by
      ]);
    } else if (selectedReport === 'consumable-report') {
      headers = ['#', 'ITEM', 'CATEGORY', 'ITEM TYPE', 'CURRENT STOCK', 'UNIT', 'TOTAL ISSUED'];
      rows = reportData.map((r, idx) => [
        idx + 1,
        r.item_name,
        r.category,
        r.item_type,
        Math.round(Number(r.current_stock || 0)),
        r.unit,
        Math.round(Number(r.total_issued || 0))
      ]);
    } else if (selectedReport === 'inventory-valuation') {
      headers = ['ITEM NAME', 'CATEGORY', 'CURRENT STOCK', 'UNIT', 'AVG UNIT COST', 'TOTAL EST. VALUE'];
      rows = reportData.map(r => [
        r.item_name,
        r.category,
        Math.round(Number(r.current_stock || 0)),
        r.unit,
        r.avg_unit_cost,
        Number(r.current_stock) * Number(r.avg_unit_cost)
      ]);
    } else if (selectedReport === 'stock-in') {
      headers = ['DATE', 'ITEM', 'CATEGORY', 'SOURCE', 'VENDOR / DONOR', 'QTY', 'UNIT COST', 'TOTAL COST', 'RECEIVED BY'];
      rows = reportData.map(r => [
        r.received_date ? format(new Date(r.received_date), 'dd MMM yyyy') : '',
        r.item_name,
        r.category,
        r.source,
        r.vendor_donor_name,
        r.qty,
        r.unit_cost,
        r.total_cost
      ]);
    } else if (selectedReport === 'stock-ledger') {
      headers = ['DATE', 'TRANSACTION', 'ITEM', 'OPENING QTY', 'IN', 'OUT', 'CLOSING QTY', 'SOURCE', 'REMARKS'];
      rows = reportData.map(r => [
        r.txn_datetime ? format(new Date(r.txn_datetime), 'dd MMM yyyy HH:mm') : '',
        r.txn_type,
        r.item_name,
        r.opening_qty,
        r.in_qty || '',
        r.out_qty || '',
        r.closing_qty,
        r.source,
        r.remarks
      ]);
    } else {
      // Generic export for other reports
      headers = Object.keys(reportData[0] || {});
      rows = reportData.map(r => Object.values(r));
    }
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map((cell: any) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${selectedReport}_${format(new Date(), 'yyyyMMdd')}.csv`;
    link.click();
  };

  const getColumnCount = () => {
    switch (selectedReport) {
      case 'stock-in': return 9;
      case 'stock-out': return 8;
      case 'stock-ledger': return 9;
      case 'inventory-valuation': return 6;
      case 'consumable-report': return 7;
      default: return 9;
    }
  };

  return (
    <div>
      <PageBreadcrumb
        title={getReportTitle()}
        name="Reports"
        breadCrumbItems={["Apps", "Stock Reports"]}
      />

      <div className="card mb-6">
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="card-title">Filters & Options</h4>
            <button 
              onClick={exportToCSV}
              disabled={reportLoading || reportData.length === 0}
              className="btn bg-emerald-600 text-white"
            >
              <i className="mgc_download_line me-2" />
              Export Data
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {selectedReport === 'stock-out' && (
              <>
                <div className="w-full">
                  <label className="mb-2 block">Project</label>
                  <Select
                    className="react-select-container text-sm w-full"
                    classNamePrefix="react-select"
                    options={projectOptions}
                    isClearable
                    placeholder="Search Project..."
                    value={projectOptions.find(o => o.value === filters.project) || null}
                    onChange={(option: any) => setFilters({ ...filters, project: option ? option.value : '' })}
                  />
                </div>
                <div className="w-full">
                  <label className="mb-2 block">Beneficiary</label>
                  <Select
                    className="react-select-container text-sm w-full"
                    classNamePrefix="react-select"
                    options={beneficiaryOptions}
                    isClearable
                    placeholder="Search Beneficiary..."
                    value={beneficiaryOptions.find(o => o.value === filters.beneficiary) || null}
                    onChange={(option: any) => setFilters({ ...filters, beneficiary: option ? option.value : '' })}
                  />
                </div>
              </>
            )}
            
            {['inventory-valuation', 'stock-ledger'].includes(selectedReport) && (
              <div className="w-full">
                <label className="mb-2 block">Item</label>
                <Select
                  className="react-select-container text-sm w-full"
                  classNamePrefix="react-select"
                  options={itemOptions}
                  isClearable
                  placeholder="Search Item..."
                  value={itemOptions.find(o => o.value === filters.item) || null}
                  onChange={(option: any) => setFilters({ ...filters, item: option ? option.value : '' })}
                />
              </div>
            )}
            <div className="w-full">
              <label className="mb-2 block">From Date</label>
              <input name="fromDate" value={filters.fromDate} onChange={handleFilterChange} type="date" className="form-input w-full" />
            </div>
            <div className="w-full">
              <label className="mb-2 block">To Date</label>
              <input name="toDate" value={filters.toDate} onChange={handleFilterChange} type="date" className="form-input w-full" />
            </div>

            {selectedReport === 'stock-out' && (
              <>
                <div className="w-full">
                  <label className="mb-2 block">Category</label>
                  <Select
                    className="react-select-container text-sm w-full"
                    classNamePrefix="react-select"
                    options={categoryOptions}
                    isClearable
                    placeholder="Search Category..."
                    value={categoryOptions.find(o => o.value === filters.category) || null}
                    onChange={(option: any) => setFilters({ ...filters, category: option ? option.value : '' })}
                  />
                </div>
              </>
            )}
            
            {selectedReport === 'stock-in' && (
              <>
                <div className="w-full">
                  <label className="mb-2 block">Source</label>
                  <select name="source" value={filters.source} onChange={handleFilterChange} className="form-select w-full">
                    <option value="">All</option>
                    <option value="Purchase">Purchase</option>
                    <option value="Donation">Donation</option>
                    <option value="CSR">CSR</option>
                    <option value="Stock Master">Stock Master</option>
                    <option value="Update Master">Update Master</option>
                    <option value="Self Entry">Self Entry</option>
                  </select>
                </div>
                <div className="w-full">
                  <label className="mb-2 block">Vendor / Donor</label>
                  <Select
                    className="react-select-container text-sm w-full"
                    classNamePrefix="react-select"
                    options={vendorOptions}
                    isClearable
                    placeholder="Search..."
                    value={vendorOptions.find(o => o.value === filters.vendor) || null}
                    onChange={(option: any) => setFilters({ ...filters, vendor: option ? option.value : '' })}
                  />
                </div>
                <div className="w-full">
                  <label className="mb-2 block">Category</label>
                  <Select
                    className="react-select-container text-sm w-full"
                    classNamePrefix="react-select"
                    options={categoryOptions}
                    isClearable
                    placeholder="Search..."
                    value={categoryOptions.find(o => o.value === filters.category) || null}
                    onChange={(option: any) => setFilters({ ...filters, category: option ? option.value : '' })}
                  />
                </div>
              </>
            )}


            

            {selectedReport === 'consumable-report' && (
              <div className="w-full">
                <label className="mb-2 block">Item Type</label>
                <select name="item_type" value={filters.item_type} onChange={handleFilterChange} className="form-select w-full">
                  <option value="">All</option>
                  <option value="Consumable">Consumable</option>
                  <option value="Non-Consumable">Non-Consumable</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
            <button 
              onClick={handleResetFilters}
              className="btn bg-slate-500 text-white whitespace-nowrap hover:bg-slate-600 transition-colors"
            >
              Reset Filters
            </button>
            <button 
              onClick={handleApplyFilters}
              className="btn bg-primary text-white whitespace-nowrap hover:bg-primary-600 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      <div className="card min-h-[500px]">
        {reportLoading ? (
          <div className="flex justify-center items-center h-64 text-gray-500">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Generating report...
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full table-fixed divide-y divide-gray-300 dark:divide-gray-700 text-sm">
              <thead className="bg-slate-300 bg-opacity-20 border-t dark:bg-slate-800 text-gray-900 dark:text-gray-200 uppercase text-xs tracking-wider">
                <tr>
                  {selectedReport === 'stock-in' && (
                    <>
                      <th className="px-6 py-4 text-left font-semibold">Date</th>
                      <th className="px-6 py-4 text-left font-semibold">Item</th>
                      <th className="px-6 py-4 text-left font-semibold">Category</th>
                      <th className="px-6 py-4 text-left font-semibold">Source</th>
                      <th className="px-6 py-4 text-left font-semibold">Vendor / Donor</th>
                      <th className="px-6 py-4 text-right font-semibold">Qty</th>
                      <th className="px-6 py-4 text-right font-semibold">Unit Cost</th>
                      <th className="px-6 py-4 text-right font-semibold">Total Cost</th>
                      <th className="px-6 py-4 text-left font-semibold">Received By</th>
                    </>
                  )}
                  {selectedReport === 'stock-out' && (
                    <>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Issue Date</th>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Item</th>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Category</th>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Purpose</th>
                      <th className="px-6 py-4 text-right font-semibold uppercase">Quantity</th>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Source</th>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Project / Beneficiary</th>
                      <th className="px-6 py-4 text-left font-semibold uppercase">Approved By</th>
                    </>
                  )}
                  {selectedReport === 'stock-ledger' && (
                    <>
                      <th className="px-6 py-4 text-left font-semibold">Date</th>
                      <th className="px-6 py-4 text-left font-semibold">Transaction</th>
                      <th className="px-6 py-4 text-left font-semibold">Item</th>
                      <th className="px-6 py-4 text-right font-semibold">Opening Qty</th>
                      <th className="px-6 py-4 text-right font-semibold">In</th>
                      <th className="px-6 py-4 text-right font-semibold">Out</th>
                      <th className="px-6 py-4 text-right font-semibold">Closing Qty</th>
                      <th className="px-6 py-4 text-left font-semibold">Source</th>
                      <th className="px-6 py-4 text-left font-semibold">Remarks</th>
                    </>
                  )}
                  {selectedReport === 'inventory-valuation' && (
                    <>
                      <th className="px-6 py-4 text-left font-semibold">Item Name</th>
                      <th className="px-6 py-4 text-left font-semibold">Category</th>
                      <th className="px-6 py-4 text-right font-semibold">Current Stock</th>
                      <th className="px-6 py-4 text-left font-semibold">Unit</th>
                      <th className="px-6 py-4 text-right font-semibold">Avg Unit Cost</th>
                      <th className="px-6 py-4 text-right font-semibold">Est. Total Value</th>
                    </>
                  )}

                    {selectedReport === 'consumable-report' && (
                    <>
                      <th className="px-6 py-4 text-center font-semibold w-16">#</th>
                      <th className="px-6 py-4 text-left font-semibold">Item</th>
                      <th className="px-6 py-4 text-left font-semibold">Category</th>
                      <th className="px-6 py-4 text-left font-semibold">Item Type</th>
                      <th className="px-6 py-4 text-right font-semibold">Current Stock</th>
                      <th className="px-6 py-4 text-left font-semibold">Unit</th>
                      <th className="px-6 py-4 text-right font-semibold">Total Issued</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {reportData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((row: any, idx: number) => (
                  <tr key={row.id || idx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    {selectedReport === 'stock-in' && (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-500">{row.received_date ? format(new Date(row.received_date), 'dd MMM yyyy') : '-'}</td>
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100 whitespace-normal break-words min-w-[150px]">{row.item_name}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal">{row.category}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal">{row.source}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">{row.vendor_donor_name || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-green-600">+{row.qty}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-gray-600">₹{Number(row.unit_cost || 0).toLocaleString()}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-gray-900 dark:text-gray-100">₹{Number(row.total_cost || 0).toLocaleString()}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">{row.received_by || '-'}</td>
                      </>
                    )}
                    {selectedReport === 'stock-out' && (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-500">{row.issue_date ? format(new Date(row.issue_date), 'dd MMM yyyy') : '-'}</td>
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100 whitespace-normal break-words min-w-[150px]">{row.item_name}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal">{row.category}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">{(row.purpose as string) === "Beneficiary Tracking" ? "Other" : row.purpose}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-gray-900 dark:text-gray-100">{row.qty}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">{row.source || '-'}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">{row.project_beneficiary || '-'}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">{row.issued_by || '-'}</td>
                      </>
                    )}
                    {selectedReport === 'stock-ledger' && (
                      <>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-500">{row.txn_datetime ? format(new Date(row.txn_datetime), 'dd MMM yyyy') : '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-800 dark:text-gray-200">{row.txn_type}</td>
                        <td className="px-6 py-4 text-gray-800 dark:text-gray-200 whitespace-normal break-words min-w-[150px]">{row.item_name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-medium">{row.opening_qty}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-emerald-600 dark:text-emerald-400">
                          {row.in_qty && Number(row.in_qty) > 0 ? `+${row.in_qty}` : '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-red-500 dark:text-red-400">
                          {row.out_qty && Number(row.out_qty) > 0 ? `-${row.out_qty}` : '—'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-gray-900 dark:text-gray-100">{row.closing_qty}</td>
                        <td className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[150px]">
                          {row.source || '—'}
                        </td>
                        <td 
                          className="px-6 py-4 text-gray-500 whitespace-normal break-words min-w-[200px]"
                        >
                          {row.remarks || '—'}
                        </td>
                      </>
                    )}

                  {selectedReport === 'inventory-valuation' && (
                      <>
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">{row.item_name}</td>
                        <td className="px-6 py-4 text-gray-500">{row.category}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-emerald-600">{Math.round(Number(row.current_stock || 0))}</td>
                        <td className="px-6 py-4 text-gray-500">{row.unit}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-gray-600">₹{Number(row.avg_unit_cost || 0).toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-right font-bold text-gray-900 dark:text-gray-100">₹{(Number(row.current_stock) * Number(row.avg_unit_cost || 0)).toLocaleString(undefined, {maximumFractionDigits: 2})}</td>
                      </>
                    )}
                    {selectedReport === 'consumable-report' && (
                      <>
                        <td className="px-6 py-4 text-center text-gray-500">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                        <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">{row.item_name}</td>
                        <td className="px-6 py-4 text-gray-500">{row.category}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-1 rounded text-xs font-medium ${row.item_type === 'Consumable' ? 'bg-blue-100 text-blue-800' : row.item_type === 'Finance' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}`}>
                            {row.item_type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-gray-800 dark:text-gray-200">{Math.round(Number(row.current_stock || 0))}</td>
                        <td className="px-6 py-4 text-gray-500">{row.unit}</td>
                        <td className="px-6 py-4 text-right text-gray-600">{Math.round(Number(row.total_issued || 0))}</td>
                      </>
                    )}
                  </tr>
                ))}
                {reportData.length === 0 && (
                  <tr><td colSpan={getColumnCount()} className="px-6 py-12 text-center text-gray-500">No data found for this report.</td></tr>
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
            itemsOnPage={Math.min(itemsPerPage, reportData.length - (currentPage - 1) * itemsPerPage)}
            onPageChange={setCurrentPage}
          />
        )}
      </div>
    </div>
  );
};

export default StockReports;
