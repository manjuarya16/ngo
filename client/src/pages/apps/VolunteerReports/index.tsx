import React, { useEffect, useState } from 'react';
import { API } from '@/config';
import { format } from 'date-fns';
import { PageBreadcrumb, PaginationControls } from '../../../components';
import { Link } from 'react-router-dom';

const VolunteerReports = () => {
  const [fromDate, setFromDate] = useState<string>(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 5); return format(d, 'yyyy-MM-01');
  });
  const [toDate, setToDate] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/dashboard/reports/volunteers?from=${fromDate}&to=${toDate}`);
      setRows(res.data || []);
      setCurrentPage(1);
    } catch (err) { console.error('Volunteer report fetch failed', err); }
    finally { setLoading(false); }
  };

  const exportCSV = () => {
    if (!rows.length) return;
    const headers = ['ID', 'Name', 'Joined Date', 'Total Attendance', 'Last Activity', 'Contact'];
    const csv = [headers.join(',')].concat(rows.map(r => [r.volunteer_id, `"${(r.full_name || '').replace(/"/g, '""')}"`, r.joined_date, r.total_attendance, r.last_activity, `"${(r.contact || '').replace(/"/g, '""')}"`].join(','))).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `volunteer_report_${fromDate}_to_${toDate}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageBreadcrumb title="Volunteer Reports" name="Reports" breadCrumbItems={["Apps", "Volunteers", "Reports"]} />

      <div className="card mb-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <h4 className="card-title">Filters & Options</h4>
          <div className="flex items-center gap-2">
            <Link to="/apps/volunteers/reports/roster" className="btn bg-gray-100">Listing</Link>
            <Link to="/apps/volunteers/reports/attendance-summary" className="btn bg-gray-100">Attendance Summary</Link>
            <Link to="/apps/volunteers/reports/daily-log" className="btn bg-gray-100">Daily Log</Link>
            <Link to="/apps/volunteers/reports/assignments" className="btn bg-gray-100">Task Report</Link>
            <button onClick={exportCSV} disabled={loading || rows.length === 0} className="btn bg-green-600 text-white">Export CSV</button>
          </div>
        </div>
        <div className="flex gap-3 items-end">
          <div>
            <label className="mb-2 block">From</label>
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="form-input" />
          </div>
          <div>
            <label className="mb-2 block">To</label>
            <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="form-input" />
          </div>
          <div className="flex gap-2">
            <button onClick={fetchData} className="btn bg-primary text-white">Apply</button>
          </div>
        </div>
      </div>

      <div className="card min-h-[300px]">
        {loading ? (
          <div className="flex justify-center items-center h-64 text-gray-500">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Generating report...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto w-full">
              <table className="w-full table-fixed divide-y divide-gray-300 text-sm">
                <thead className="bg-slate-300 bg-opacity-20 text-gray-900 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold">ID</th>
                    <th className="px-6 py-4 text-left font-semibold">Name</th>
                    <th className="px-6 py-4 text-left font-semibold">Joined</th>
                    <th className="px-6 py-4 text-left font-semibold">Attendance</th>
                    <th className="px-6 py-4 text-left font-semibold">Last Activity</th>
                    <th className="px-6 py-4 text-left font-semibold">Contact</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {rows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((r: any) => (
                    <tr key={r.volunteer_id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">{r.volunteer_id}</td>
                      <td className="px-6 py-4 text-gray-900">{r.full_name}</td>
                      <td className="px-6 py-4 text-gray-500">{r.joined_date}</td>
                      <td className="px-6 py-4 text-gray-500">{r.total_attendance}</td>
                      <td className="px-6 py-4 text-gray-500">{r.last_activity}</td>
                      <td className="px-6 py-4 text-gray-500">{r.contact}</td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-gray-500">No records found matching your filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {rows.length > 0 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={Math.ceil(rows.length / itemsPerPage)}
                startIndex={(currentPage - 1) * itemsPerPage}
                totalItems={rows.length}
                itemsOnPage={Math.min(itemsPerPage, rows.length - (currentPage - 1) * itemsPerPage)}
                onPageChange={(page) => setCurrentPage(page)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VolunteerReports;
