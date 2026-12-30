import React, { useEffect, useState } from "react";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";
import { PageBreadcrumb } from "../../components";

interface DemoRequest {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  organization_name: string;
  organization_type: string | null;
  beneficiary_count: string | null;
  user_count: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  message: string | null;
  status: string;
  trial_org_id: number | null;
  trial_org_slug: string | null;
  trial_org_name: string | null;
  trial_org_status?: boolean;
  trial_org_computed_status?: string;
  notes: string | null;
  created_at: string;
}

const SuperAdminDemoRequests = () => {
  const [demos, setDemos] = useState<DemoRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");



  const fetchDemos = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== "All") params.status = statusFilter;
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const response = await adminApi.get("/admin/demos", { params });
      if (response.data && response.data.success) {
        setDemos(response.data.data);
      }
    } catch (err: any) {
      console.error("Error fetching demo requests:", err);
      Swal.fire("Error", "Failed to load demo requests", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDemos();
  }, [statusFilter]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDemos();
  };

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setDateFrom("");
    setDateTo("");
    setTimeout(() => {
      fetchDemos();
    }, 0);
  };

  const [selectedDemo, setSelectedDemo] = useState<DemoRequest | null>(null);
  const [editStatus, setEditStatus] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingNotes, setSavingNotes] = useState(false);

  // Custom Trial Modal State
  const [trialModalDemo, setTrialModalDemo] = useState<DemoRequest | null>(null);
  const [trialDays, setTrialDays] = useState<number>(10);
  const [trialPassword, setTrialPassword] = useState<string>("Password@123");
  const [activatingTrial, setActivatingTrial] = useState(false);

  // Open Custom Trial Modal
  const openTrialModal = (demo: DemoRequest) => {
    setTrialModalDemo(demo);
    setTrialDays(10);
    setTrialPassword("Password@123");
  };

  // Submit Custom Trial Activation
  const handleConfirmActivateTrial = async () => {
    if (!trialModalDemo) return;
    if (trialDays < 1) {
      Swal.fire("Invalid Trial Duration", "Trial duration must be at least 1 day.", "warning");
      return;
    }
    if (!trialPassword || trialPassword.length < 6) {
      Swal.fire("Weak Password", "Temporary password must be at least 6 characters.", "warning");
      return;
    }

    setActivatingTrial(true);
    try {
      const response = await adminApi.post(`/admin/demos/${trialModalDemo.id}/activate-trial`, {
        trial_days: trialDays,
        admin_password: trialPassword,
      });

      if (response.data && response.data.success) {
        const { slug, admin_email, temporary_password, trial_expiry } = response.data.data;
        setTrialModalDemo(null);

        const protocol = window.location.protocol;
        const port = window.location.port ? `:${window.location.port}` : "";
        const host = window.location.hostname;
        let loginUrl = "";
        if (host === "localhost" || host.endsWith(".localhost") || host === "127.0.0.1") {
          loginUrl = `${protocol}//${slug}.localhost${port}/auth/login`;
        } else {
          const parts = host.split(".");
          const rootDomain = parts.length > 2 ? parts.slice(1).join(".") : host;
          loginUrl = `${protocol}//${slug}.${rootDomain}${port}/auth/login`;
        }

        Swal.fire({
          title: `${trialDays}-Day Trial Activated! 🎉`,
          html: `
            <div class="text-left text-sm space-y-2 mt-2 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
              <div>
                <strong>Tenant Login URL:</strong><br/>
                <a href="${loginUrl}" target="_blank" rel="noreferrer" class="text-primary font-semibold underline break-all inline-block mt-0.5">
                  ${loginUrl} <i class="mgc_external_link_line text-xs"></i>
                </a>
              </div>
              <hr class="my-2 border-gray-200 dark:border-gray-700" />
              <div><strong>Organization Slug:</strong> <span class="text-primary font-mono">${slug}</span></div>
              <div><strong>Admin Login Email:</strong> <span class="font-mono">${admin_email}</span></div>
              <div><strong>Temporary Password:</strong> <span class="font-mono font-bold text-amber-600">${temporary_password}</span></div>
              <div><strong>Trial Duration:</strong> ${trialDays} Days</div>
              <div><strong>Trial Expiry Date:</strong> <span class="text-red-500 font-semibold">${new Date(trial_expiry).toLocaleDateString()}</span></div>
              <div class="mt-2 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                <span>✉️ An email with login credentials and subdomain URL has been dispatched to ${admin_email}.</span>
              </div>
            </div>
          `,
          icon: "success",
          confirmButtonText: "OK",
          confirmButtonColor: "#f59e0b",
        });
        fetchDemos();
      }
    } catch (err: any) {
      console.error("Error activating trial:", err);
      Swal.fire("Activation Failed", err.response?.data?.message || "Failed to activate trial", "error");
    } finally {
      setActivatingTrial(false);
    }
  };

  // Open Details Modal
  const openDetailModal = (demo: DemoRequest) => {
    setSelectedDemo(demo);
    setEditStatus(demo.status);
    setEditNotes(demo.notes || "");
  };

  // Save Status & Notes
  const handleSaveStatusNotes = async () => {
    if (!selectedDemo) return;
    setSavingNotes(true);
    try {
      const response = await adminApi.patch(`/admin/demos/${selectedDemo.id}/status`, {
        status: editStatus,
        notes: editNotes,
      });

      if (response.data && response.data.success) {
        Swal.fire("Success", "Demo request updated successfully", "success");
        setSelectedDemo(null);
        fetchDemos();
      }
    } catch (err: any) {
      console.error("Error updating demo status:", err);
      Swal.fire("Error", "Failed to update demo request", "error");
    } finally {
      setSavingNotes(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "Pending":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
            <i className="mgc_time_fill text-xs text-amber-600 dark:text-amber-400"></i> Pending
          </span>
        );
      case "Scheduled":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
            <i className="mgc_calendar_fill text-xs text-blue-600 dark:text-blue-400"></i> Demo Scheduled
          </span>
        );
      case "Trial Activated":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
            <i className="mgc_flashlight_fill text-xs text-emerald-600 dark:text-emerald-400"></i> Trial Active
          </span>
        );
      case "Completed":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
            <i className="mgc_check_circle_fill text-xs text-purple-600 dark:text-purple-400"></i> Completed
          </span>
        );
      case "Cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-300">
            <i className="mgc_close_circle_fill text-xs text-gray-600 dark:text-gray-400"></i> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300">
            {status}
          </span>
        );
    }
  };

  return (
    <>
      <PageBreadcrumb title="Demo Requests" name="Demo Requests" breadCrumbItems={["Super Admin", "Demo Requests"]} />

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h4 className="text-slate-900 dark:text-slate-200 text-xl font-semibold">Demo & Free Trial Requests</h4>
          <p className="text-sm text-gray-500 mt-1">
            Review inbound product demo requests from NGOs and activate 10-day free trials.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card mb-6 p-5">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Search</label>
            <input
              type="text"
              className="form-input text-sm w-full"
              placeholder="Name, email, org..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              className="form-select text-sm w-full"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Trial Activated">Trial Activated</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">From Date</label>
            <input
              type="date"
              className="form-input text-sm w-full"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">To Date</label>
            <input
              type="date"
              className="form-input text-sm w-full"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="btn bg-primary text-white text-sm px-4 py-2 rounded flex-1 hover:bg-primary-600 transition-all"
            >
              Filter
            </button>
            <button
              type="button"
              className="btn border border-gray-300 text-gray-700 text-sm px-3 py-2 rounded hover:bg-gray-100 transition-all"
              onClick={handleResetFilters}
            >
              Reset
            </button>
          </div>
        </form>
      </div>

      {/* Demos Table */}
      <div className="card">
        <div className="card-header border-b border-gray-200 dark:border-gray-700 pb-4">
          <h5 className="card-title text-slate-900 dark:text-slate-200">
            Inbound Demo Inquiries ({demos.length})
          </h5>
        </div>
        <div className="p-0">
          {loading ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : demos.length === 0 ? (
            <div className="text-center p-12 text-gray-500">
              No demo booking requests found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-full inline-block align-middle">
                <div className="border rounded-lg divide-y divide-gray-200 dark:border-gray-700 dark:divide-gray-700">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Organization</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Preferred Schedule</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Scale</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Submitted</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {demos.map((demo) => (
                        <tr key={demo.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                          {/* Contact Info */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{demo.full_name}</div>
                            <div className="text-xs text-gray-500">{demo.email} {demo.phone ? `• ${demo.phone}` : ""}</div>
                          </td>

                          {/* Organization */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{demo.organization_name}</div>
                            <div className="text-xs text-gray-500">{demo.organization_type || "NGO"}</div>
                          </td>

                          {/* Preferred Schedule */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                            {demo.preferred_date ? (
                              <div>
                                <span className="font-medium">
                                  {new Date(demo.preferred_date).toLocaleDateString(undefined, {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  })}
                                </span>
                                {demo.preferred_time && <span className="text-xs text-gray-500"> at {demo.preferred_time}</span>}
                              </div>
                            ) : (
                              <span className="text-gray-400 italic">Flexible</span>
                            )}
                          </td>

                          {/* Scale */}
                          <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-600 dark:text-gray-300">
                            <div>Users: <span className="font-medium">{demo.user_count || "N/A"}</span></div>
                            <div>Beneficiaries: <span className="font-medium">{demo.beneficiary_count || "N/A"}</span></div>
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                            {renderStatusBadge(demo.status)}
                          </td>

                          {/* Submitted Date */}
                          <td className="px-6 py-4 whitespace-nowrap text-right text-xs text-gray-500">
                            {new Date(demo.created_at).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Activate Custom Trial Action */}
                              {!demo.trial_org_id && demo.status !== "Cancelled" && (
                                <button
                                  type="button"
                                  className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-600 hover:text-white dark:text-amber-400 dark:hover:bg-amber-600 transition inline-flex items-center justify-center gap-1 text-xs font-semibold px-2.5"
                                  title="Activate custom free trial for this organization"
                                  onClick={() => openTrialModal(demo)}
                                >
                                  <i className="mgc_flashlight_line text-sm"></i>
                                  <span>Start Trial</span>
                                </button>
                              )}

                              {/* View Details / Update Status */}
                              <button
                                type="button"
                                className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-600 hover:text-white dark:text-sky-400 dark:hover:bg-sky-600 transition inline-flex items-center justify-center gap-1 text-xs font-semibold px-2.5"
                                onClick={() => openDetailModal(demo)}
                                title="View Details & Update Status"
                              >
                                <i className="mgc_eye_2_line text-sm"></i>
                                <span>Details</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Trial Activation Modal */}
      {trialModalDemo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200 border border-amber-200 dark:border-amber-900/50">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
              <h5 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <span className="p-1.5 bg-amber-100 dark:bg-amber-900/50 text-amber-600 rounded-lg">
                  <i className="mgc_flashlight_line text-lg"></i>
                </span>
                Activate Custom Free Trial
              </h5>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                onClick={() => setTrialModalDemo(null)}
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-amber-50 dark:bg-amber-900/20 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                <div className="font-semibold text-sm mb-1">{trialModalDemo.organization_name}</div>
                <div>Admin Contact: <strong>{trialModalDemo.full_name}</strong> ({trialModalDemo.email})</div>
              </div>

              {/* Trial Days Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Trial Duration (Days)
                </label>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {[7, 10, 14, 15, 30, 60].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setTrialDays(d)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-bold transition ${
                        trialDays === d
                          ? "bg-amber-500 text-white shadow-sm"
                          : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200"
                      }`}
                    >
                      {d} Days
                    </button>
                  ))}
                </div>

                {/* Custom Number Input */}
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={trialDays}
                    onChange={(e) => setTrialDays(Math.max(1, parseInt(e.target.value) || 1))}
                    className="form-input w-full text-sm font-semibold pl-3 pr-16"
                    placeholder="Enter custom days..."
                  />
                  <span className="absolute right-3 top-2.5 text-xs font-bold text-gray-400">
                    Days
                  </span>
                </div>

                {/* Computed Expiration Preview */}
                <div className="mt-2 text-xs text-gray-500 flex items-center gap-1.5">
                  <i className="mgc_time_line text-amber-500"></i>
                  <span>
                    Trial will expire on: <strong className="text-gray-800 dark:text-gray-200 font-semibold">
                      {(() => {
                        const d = new Date();
                        d.setDate(d.getDate() + trialDays);
                        return d.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });
                      })()}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Temporary Password */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Initial Admin Password
                </label>
                <input
                  type="text"
                  value={trialPassword}
                  onChange={(e) => setTrialPassword(e.target.value)}
                  className="form-input w-full text-sm font-mono"
                  placeholder="e.g. Password@123"
                />
                <p className="text-xs text-gray-400 mt-1">
                  The admin user will use this password to log in for the first time.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                className="btn border border-gray-300 text-gray-700 text-sm px-4 py-2 rounded-lg hover:bg-gray-100"
                onClick={() => setTrialModalDemo(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn bg-amber-500 text-white text-sm px-5 py-2 rounded-lg font-bold hover:bg-amber-600 disabled:opacity-50 shadow-md flex items-center gap-1.5"
                disabled={activatingTrial || trialDays < 1}
                onClick={handleConfirmActivateTrial}
              >
                {activatingTrial ? (
                  <>
                    <i className="mgc_loading_line animate-spin text-base"></i> Provisioning...
                  </>
                ) : (
                  <>
                    <i className="mgc_flashlight_line text-base"></i> Activate {trialDays}-Day Trial
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details & Status Modal */}
      {selectedDemo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
              <h5 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <i className="mgc_calendar_line text-primary"></i> Demo Request Details
              </h5>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 text-xl"
                onClick={() => setSelectedDemo(null)}
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-500 block">Organization:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200 text-sm">{selectedDemo.organization_name}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Contact Person:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDemo.full_name}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Email:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDemo.email}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Phone:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDemo.phone || "N/A"}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Organization Type:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDemo.organization_type || "N/A"}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Beneficiaries:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDemo.beneficiary_count || "N/A"}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Preferred Date:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {selectedDemo.preferred_date ? new Date(selectedDemo.preferred_date).toLocaleDateString() : "Flexible"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Preferred Slot:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedDemo.preferred_time || "Anytime"}</span>
                </div>
              </div>

              {selectedDemo.trial_org_slug && (
                <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 text-xs flex flex-col gap-2">
                  <span className="text-emerald-800 dark:text-emerald-300 font-bold flex items-center gap-1">
                    <i className="mgc_check_circle_line"></i> Activated Tenant Login URL:
                  </span>
                  {(() => {
                    const protocol = window.location.protocol;
                    const port = window.location.port ? `:${window.location.port}` : "";
                    const host = window.location.hostname;
                    const slug = selectedDemo.trial_org_slug;
                    const url = (host === "localhost" || host.endsWith(".localhost") || host === "127.0.0.1")
                      ? `${protocol}//${slug}.localhost${port}/auth/login`
                      : `${protocol}//${slug}.${host.split(".").length > 2 ? host.split(".").slice(1).join(".") : host}${port}/auth/login`;
                    return (
                      <a href={url} target="_blank" rel="noreferrer" className="text-primary font-mono underline break-all font-semibold">
                        {url} <i className="mgc_external_link_line text-xs"></i>
                      </a>
                    );
                  })()}
                </div>
              )}

              {selectedDemo.message && (
                <div>
                  <span className="text-xs text-gray-500 block font-medium mb-1">Inquiry / Requirements:</span>
                  <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg text-xs text-gray-700 dark:text-gray-300 leading-relaxed italic">
                    "{selectedDemo.message}"
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Update Status</label>
                <select
                  className="form-select text-sm w-full"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  <option value="Pending">Pending</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Trial Activated">Trial Activated</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Internal Notes</label>
                <textarea
                  className="form-input text-sm w-full"
                  rows={3}
                  placeholder="Notes from demo call or follow-up..."
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                ></textarea>
              </div>
            </div>

            <div className="flex justify-end items-center gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                className="btn border border-gray-300 text-gray-700 text-sm px-4 py-2 rounded hover:bg-gray-100"
                onClick={() => setSelectedDemo(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn bg-primary text-white text-sm px-4 py-2 rounded hover:bg-primary-600 disabled:opacity-50"
                disabled={savingNotes}
                onClick={handleSaveStatusNotes}
              >
                {savingNotes ? "Saving..." : "Save Updates"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SuperAdminDemoRequests;
