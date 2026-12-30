import React, { useState, useEffect } from 'react';
import { PageBreadcrumb, PaginationControls } from '../../../components';
import { API } from '@/config';
import { format } from 'date-fns';

export default function VolunteerAttendance(): JSX.Element {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fromDate, setFromDate] = useState<string>(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1); return format(d, 'yyyy-MM-01');
  });
  const [toDate, setToDate] = useState<string>(() => format(new Date(), 'yyyy-MM-dd'));
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/dashboard/reports/volunteers?from=${fromDate}&to=${toDate}`);
      // Map to attendance summary per volunteer if backend returns detailed rows
      const data = (res.data || []).map((r: any) => ({
        id: r.volunteer_id || r.id,
        name: r.full_name || r.name,
        dept: r.dept || r.department || '-',
        present: r.present_count || r.total_attendance || 0,
        working: r.working_days || r.working || 0,
        absent: r.absent || 0,
        leave: r.leave || 0,
      }));
      setRows(data);
      setCurrentPage(1);
    } catch (err) {
      console.error('Failed to fetch attendance', err);
    } finally { setLoading(false); }
  };

  const exportCSV = () => {
    if (!rows.length) return;
    const headers = ['Name', 'Department', 'Present', 'Absent', 'Leave', 'Working', 'Engagement%'];
    const csv = [headers.join(',')].concat(rows.map(r => [r.name, r.dept, r.present, r.absent, r.leave, r.working, Math.round((r.present / (r.working || 1)) * 100)].join(','))).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `volunteer_attendance_${fromDate}_to_${toDate}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageBreadcrumb title="Volunteer Attendance" name="Reports" breadCrumbItems={["Apps", "Volunteers", "Attendance"]} />

      <div className="card mb-6 p-6">
        <div className="flex justify-between items-center mb-4">
          <h4 className="card-title">Filters & Options</h4>
          <div>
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

      <div className="card min-h-[200px]">
        <div className="overflow-x-auto w-full">
          <table className="w-full table-fixed divide-y divide-gray-300 text-sm">
            <thead className="bg-slate-300 bg-opacity-20 text-gray-900 uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">Volunteer</th>
                <th className="px-6 py-4 text-left font-semibold">Department</th>
                <th className="px-6 py-4 text-left font-semibold">Present</th>
                <th className="px-6 py-4 text-left font-semibold">Absent</th>
                <th className="px-6 py-4 text-left font-semibold">Leave</th>
                <th className="px-6 py-4 text-left font-semibold">Engagement</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(r => {
                const pct = Math.round((r.present / (r.working || 1)) * 100);
                const low = pct < 60;
                return (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-gray-900">{r.name}</td>
                    <td className="px-6 py-4 text-gray-500">{r.dept}</td>
                    <td className="px-6 py-4 text-gray-500">{r.present}/{r.working}</td>
                    <td className="px-6 py-4 text-gray-500">{r.absent}</td>
                    <td className="px-6 py-4 text-gray-500">{r.leave}</td>
                    <td className="px-6 py-4 text-gray-500">
                      <div style={{ display: 'inline-block', width: 100, background: '#ece8dc', height: 8, borderRadius: 3, verticalAlign: 'middle', marginRight: 8 }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: low ? '#a4471f' : '#1f4a44' }} />
                      </div>
                      <span className={`px-2.5 py-1 text-xs rounded-full font-medium ${low ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{pct}%</span>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">No records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationControls
          currentPage={currentPage}
          totalPages={Math.ceil(rows.length / itemsPerPage)}
          startIndex={(currentPage - 1) * itemsPerPage}
          totalItems={rows.length}
          itemsOnPage={Math.min(itemsPerPage, rows.length - (currentPage - 1) * itemsPerPage)}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
