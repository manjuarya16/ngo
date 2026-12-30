import React, { useState, useEffect, useMemo } from 'react';
import { PageBreadcrumb, PaginationControls } from '../../../components';
import Select from 'react-select';
import { API } from '@/config';
import { format } from 'date-fns';
import { useVolunteerMasterStore } from '@/store/volunteerMasterStore';

const getFinancialYearRange = (): { startDate: string; endDate: string } => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const month = now.getMonth() + 1;
  const fyStartYear = month >= 4 ? currentYear : currentYear - 1;
  const startDate = `${fyStartYear}-04-01`;
  const endDate = format(now, 'yyyy-MM-dd');
  return { startDate, endDate };
};

const formatDisplayDate = (value?: string): string => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : format(date, 'dd MMM yyyy');
};

const STATUS_LABELS: Record<string, string> = {
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  pending: 'Pending',
  completed: 'Completed',
  cancelled: 'Cancelled',
  active: 'Active',
  inactive: 'Inactive',
};

const getStatusBadgeClass = (status?: string): string => {
  const normalized = (status || '').toLowerCase();
  return {
    active: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    inactive: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
    on_hold: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    exited: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  }[normalized] || 'bg-slate-100 text-slate-700';
};

export default function VolunteerRoster(): JSX.Element {
  const { volunteerMasters, fetchAllVolunteerMaster } = useVolunteerMasterStore();
  const financialRange = getFinancialYearRange();
  const [rows, setRows] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fromDateInput, setFromDateInput] = useState<string>(financialRange.startDate);
  const [toDateInput, setToDateInput] = useState<string>(financialRange.endDate);
  const [selectedVolunteer, setSelectedVolunteer] = useState<{ value: string; label: string } | null>(null);
  const [branchFilter, setBranchFilter] = useState<string | number | ''>('');
  const [sourceFilter, setSourceFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const volunteerOptions = useMemo(() => Array.from(
    new Map(rows.map((r: any) => {
      const id = r.id || r.volunteer_id;
      const label = (r.user_name || `${r.first_name || ''} ${r.last_name || ''}` || '').trim() || `Volunteer ${id}`;
      return [String(id), { value: String(id), label }];
    })).values(),
  ).sort((a: any, b: any) => a.label.localeCompare(b.label)), [rows]);

  const sourceOptions = useMemo(() => {
    const fromMaster = volunteerMasters
      .filter((m: any) => m.master_type === 'referral_source' && m.is_active)
      .map((m: any) => m.name);
    const fromRows = rows
      .map((r: any) => (r.referral_source || r.source || r.source_name || '').trim())
      .filter(Boolean);
    return Array.from(new Set([...fromMaster, ...fromRows])).sort();
  }, [rows, volunteerMasters]);

  const statusOptions = useMemo(() => Array.from(
    new Set(rows.map((r: any) => (r.status || '').trim()).filter(Boolean)),
  ).sort((a, b) => (STATUS_LABELS[a.toLowerCase()] || a).localeCompare(STATUS_LABELS[b.toLowerCase()] || b)), [rows]);

  useEffect(() => {
    fetchData();
    fetchBranches();
    if (volunteerMasters.length === 0) {
      fetchAllVolunteerMaster();
    }
  }, []);

  const fetchBranches = async () => {
    try {
      const res = await API.get('/branch');
      setBranches(res.data?.data || []);
    } catch (err) { console.error('Failed to load branches', err); }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get('/volunteer');
      setRows(res.data?.data || []);
      setCurrentPage(1);
    } catch (err) { console.error('Failed to fetch volunteers', err); }
    finally { setLoading(false); }
  };

  const resetFilters = () => {
    const defaultRange = getFinancialYearRange();
    setSelectedVolunteer(null);
    setBranchFilter('');
    setSourceFilter('');
    setStatusFilter('');
    setFromDateInput(defaultRange.startDate);
    setToDateInput(defaultRange.endDate);
    setCurrentPage(1);
  };

  const filtered = useMemo(() => rows.filter((r: any) => {
    const volunteerId = String(r.id || r.volunteer_id);
    const source = (r.referral_source || r.source || r.source_name || '').toLowerCase();
    if (selectedVolunteer && volunteerId !== selectedVolunteer.value) return false;
    if (branchFilter && String(r.branch_id) !== String(branchFilter)) return false;
    if (sourceFilter && source !== sourceFilter.toLowerCase()) return false;
    if (statusFilter && String((r.status || '')).toLowerCase() !== statusFilter.toLowerCase()) return false;
    if (fromDateInput && r.joining_date && new Date(r.joining_date) < new Date(fromDateInput)) return false;
    if (toDateInput && r.joining_date && new Date(r.joining_date) > new Date(toDateInput)) return false;
    return true;
  }), [rows, selectedVolunteer, branchFilter, sourceFilter, statusFilter, fromDateInput, toDateInput]);

  const exportCSV = () => {
    if (!filtered.length) return;
    const headers = ['ID', 'Name', 'Branch', 'Joining Date', 'Contact', 'Status'];
    const rowsCsv = filtered.map(r => [
      r.id || r.volunteer_id,
      `"${((r.user_name) || (r.first_name + ' ' + (r.last_name || '')).trim()).replace(/"/g, '""')}"`,
      `"${(r.branch_name || '').replace(/"/g, '""')}"`,
      `"${formatDisplayDate(r.joining_date)}"`,
      `"${(r.mobile || '').replace(/"/g, '""')}"`,
      `"${(STATUS_LABELS[String(r.status || '').toLowerCase()] || r.status || '').replace(/"/g, '""')}"`
    ].join(','));
    const csv = [headers.join(','), ...rowsCsv].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `volunteer_listing_${fromDateInput}_to_${toDateInput}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageBreadcrumb title="Volunteer Report" name="Reports" breadCrumbItems={["Apps", "Volunteers", "Volunteer Report"]} />

      <div className="card mb-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <h4 className="card-title">Filters & Options</h4>
          <div>
            <button onClick={exportCSV} disabled={loading || filtered.length === 0} className="btn bg-green-600 text-white">Export CSV</button>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="mb-2 block">Volunteer</label>
            <Select
              options={volunteerOptions}
              value={selectedVolunteer}
              onChange={(option) => setSelectedVolunteer(option as { value: string; label: string } | null)}
              placeholder="Search volunteer..."
              isClearable
              isSearchable
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </div>
          <div>
            <label className="mb-2 block">Branch</label>
            <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)} className="form-select w-full">
              <option value="">All</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-2 block">Source</label>
            <select value={sourceFilter} onChange={e => setSourceFilter(e.target.value)} className="form-select w-full">
              <option value="">All</option>
              {sourceOptions.map(source => <option key={source} value={source}>{source}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-2 block">Status</label>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-select w-full">
              <option value="">All</option>
              {statusOptions.map(status => (
                <option key={status} value={status}>{STATUS_LABELS[status.toLowerCase()] || status}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block">From (Joining)</label>
            <input type="date" value={fromDateInput} onChange={e => setFromDateInput(e.target.value)} className="form-input w-full" />
          </div>
          <div>
            <label className="mb-2 block">To (Joining)</label>
            <input type="date" value={toDateInput} onChange={e => setToDateInput(e.target.value)} className="form-input w-full" />
          </div>
          <div className="flex gap-2 md:col-span-3">
            <button onClick={resetFilters} className="btn bg-gray-200 text-gray-800 w-full md:w-auto">Reset Filter</button>
          </div>
        </div>
      </div>

      <div className="card min-h-[200px]">
        <div className="overflow-x-auto w-full">
          <table className="w-full table-fixed divide-y divide-gray-300 text-sm">
            <thead className="bg-slate-300 bg-opacity-20 text-gray-900 uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">S.No</th>
                <th className="px-6 py-4 text-left font-semibold">Name</th>
                <th className="px-6 py-4 text-left font-semibold">Branch</th>
                <th className="px-6 py-4 text-left font-semibold">Joining Date</th>
                <th className="px-6 py-4 text-left font-semibold">Contact</th>
                <th className="px-6 py-4 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((r: any, idx: number) => (
                <tr key={r.id || r.volunteer_id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-500">{(currentPage - 1) * itemsPerPage + idx + 1}</td>
                  <td className="px-6 py-4 font-medium text-gray-900">{r.user_name || `${r.first_name || ''} ${r.last_name || ''}`}</td>
                  <td className="px-6 py-4 text-gray-500">{r.branch_name}</td>
                  <td className="px-6 py-4 text-gray-500">{formatDisplayDate(r.joining_date)}</td>
                  <td className="px-6 py-4 text-gray-500">{r.mobile}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusBadgeClass(r.status)}`}>
                      {STATUS_LABELS[String(r.status || '').toLowerCase()] || r.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={currentPage}
          totalPages={Math.ceil(filtered.length / itemsPerPage)}
          startIndex={(currentPage - 1) * itemsPerPage}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
