import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";
import { PageBreadcrumb, PaginationControls } from "../../components";

interface SubscriptionRecord {
  organization_id: number;
  organization_name: string;
  organization_slug: string;
  organization_email?: string;
  plan_id: number | null;
  plan_name: string;
  plan_code: string;
  price_inr: number;
  price_usd: number;
  billing_period: string;
  subscription_start_date: string | null;
  subscription_expiry_date: string | null;
  computed_status: string;
  user_count: number;
  last_payment_date: string | null;
  last_payment_amount: number | null;
}

const SuperAdminSubscriptions = () => {
  const navigate = useNavigate();
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchSubscriptions = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (activeTab !== "All") params.status = activeTab;
      if (search.trim()) params.search = search.trim();
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const response = await adminApi.get("/admin/subscriptions", { params });
      if (response.data && response.data.success) {
        setSubscriptions(response.data.data);
      }
    } catch (err: any) {
      console.error("Error fetching subscriptions:", err);
      Swal.fire("Error", "Failed to load subscriptions", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchSubscriptions();
  }, [activeTab]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchSubscriptions();
  };

  const handleResetFilters = () => {
    setSearch("");
    setActiveTab("All");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
    setTimeout(() => {
      fetchSubscriptions();
    }, 0);
  };

  const handleToggleStatus = async (orgId: number, currentStatus: boolean, orgName: string) => {
    const isSuspending = currentStatus;
    const confirm = await Swal.fire({
      title: `${isSuspending ? "Suspend" : "Activate"} Organization?`,
      text: isSuspending
        ? `Are you sure you want to suspend access for "${orgName}"? Users from this organization will not be able to log in.`
        : `Activate subscription access for "${orgName}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `Yes, ${isSuspending ? "Suspend" : "Activate"}`,
      confirmButtonColor: isSuspending ? "#ef4444" : "#10b981",
      cancelButtonText: "Cancel",
    });

    if (!confirm.isConfirmed) return;

    try {
      const response = await adminApi.patch(`/admin/organizations/${orgId}/status`, {
        status: !currentStatus,
      });

      if (response.data && response.data.success) {
        Swal.fire({
          title: "Success",
          text: `Organization ${!currentStatus ? "activated" : "suspended"} successfully.`,
          icon: "success",
          timer: 1500,
        });
        fetchSubscriptions();
      }
    } catch (err: any) {
      console.error("Error updating organization status:", err);
      Swal.fire("Error", "Failed to update organization status", "error");
    }
  };

  const getOrgPaymentUrl = (slug: string) => {
    const protocol = window.location.protocol;
    const port = window.location.port ? `:${window.location.port}` : "";
    const host = window.location.hostname;
    if (host === "localhost" || host.endsWith(".localhost") || host === "127.0.0.1") {
      return `${protocol}//${slug}.localhost${port}/payment`;
    }
    const parts = host.split(".");
    const rootDomain = parts.length > 2 ? parts.slice(1).join(".") : host;
    return `${protocol}//${slug}.${rootDomain}${port}/payment`;
  };

  const handleSendPaymentLink = async (orgId: number, orgName: string, orgSlug: string, email?: string) => {
    const defaultEmail = email || "";
    const { value: formValues } = await Swal.fire({
      title: "Send Payment Link Email",
      html: `
        <div class="text-left text-xs space-y-3 text-slate-700 dark:text-slate-300">
          <p>Send an official subscription upgrade & online payment checkout link for <strong>${orgName}</strong> (${orgSlug}).</p>
          <div>
            <label class="block font-semibold mb-1 text-slate-600 dark:text-slate-300">Recipient Email Address:</label>
            <input id="swal-input-email" class="swal2-input !mt-0 !w-full !text-xs !h-9 !py-1 !px-3" value="${defaultEmail}" placeholder="admin@example.com" />
          </div>
          <div>
            <label class="block font-semibold mb-1 text-slate-600 dark:text-slate-300">Optional Custom Note:</label>
            <textarea id="swal-input-note" class="swal2-textarea !mt-0 !w-full !text-xs !h-16 !p-2" placeholder="e.g. Please find the direct subscription link for your account..."></textarea>
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Send Payment Email ✉️",
      confirmButtonColor: "#059669",
      cancelButtonText: "Cancel",
      preConfirm: () => {
        const emailInput = (document.getElementById("swal-input-email") as HTMLInputElement)?.value;
        const noteInput = (document.getElementById("swal-input-note") as HTMLTextAreaElement)?.value;
        if (!emailInput || !emailInput.trim()) {
          Swal.showValidationMessage("Please provide a valid recipient email address");
          return false;
        }
        return { recipient_email: emailInput.trim(), custom_message: noteInput?.trim() };
      },
    });

    if (!formValues) return;

    Swal.fire({
      title: "Sending Payment Link...",
      text: `Dispatching email to ${formValues.recipient_email}...`,
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const response = await adminApi.post(`/admin/organizations/${orgId}/send-payment-link`, {
        recipient_email: formValues.recipient_email,
        custom_message: formValues.custom_message,
      });
      if (response.data && response.data.success) {
        Swal.fire({
          title: "Payment Link Sent! ✉️",
          html: `<div class="text-left text-xs space-y-2 text-slate-700 dark:text-slate-200">
            <p>${response.data.message || "Payment link email dispatched successfully."}</p>
            ${response.data.data?.paymentUrl ? `<p class="text-slate-500 font-mono text-[11px] break-all">${response.data.data.paymentUrl}</p>` : ""}
          </div>`,
          icon: "success",
        });
      } else {
        Swal.fire("Error", response.data?.message || "Failed to send payment link", "error");
      }
    } catch (err: any) {
      console.error("Error sending payment link:", err);
      Swal.fire("Error", err.response?.data?.message || "Failed to send payment link email", "error");
    }
  };


  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "Active":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
            <i className="mgc_check_circle_fill text-xs text-emerald-600"></i> Active
          </span>
        );
      case "Trial":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
            <i className="mgc_time_fill text-xs text-amber-600"></i> Trial
          </span>
        );
      case "Expired":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-300">
            <i className="mgc_alarm_1_fill text-xs text-rose-600"></i> Expired
          </span>
        );
      case "Suspended":
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-semibold bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-300">
            <i className="mgc_close_circle_fill text-xs text-slate-600"></i> Suspended
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 py-1 px-3 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">
            {status}
          </span>
        );
    }
  };

  const tabs = [
    { key: "All", label: "All Subscriptions" },
    { key: "Active", label: "Active" },
    { key: "Trial", label: "10-Day Trial" },
    { key: "Expired", label: "Expired" },
    { key: "Suspended", label: "Suspended" },
  ];

  return (
    <>
      <PageBreadcrumb title="Subscription Status" name="Subscription Status" breadCrumbItems={["Super Admin", "Subscriptions"]} />

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h4 className="text-slate-900 dark:text-slate-200 text-xl font-semibold">Subscription Status by Organization</h4>
          <p className="text-sm text-gray-500 mt-1">
            Track active plans, trial periods, renewals, and expiration statuses across all tenants.
          </p>
        </div>
      </div>

      {/* Note Banner */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 mb-6 rounded-r-lg">
        <div className="flex items-start">
          <i className="mgc_information_line text-blue-500 text-xl mt-0.5 mr-3"></i>
          <div>
            <h6 className="text-sm font-semibold text-blue-800 dark:text-blue-200">Management Note</h6>
            <p className="text-xs text-blue-700 dark:text-blue-300 mt-0.5">
              Expiry dates are managed and edited directly via the <strong>Organizations</strong> module. Updating an organization's expiry date will immediately recalculate its status shown here.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 gap-2 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={`py-2.5 px-4 font-medium text-sm border-b-2 whitespace-nowrap transition-all ${
              activeTab === tab.key
                ? "border-primary text-primary dark:text-primary"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            }`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="card mb-6 p-5">
        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Search Organization</label>
            <input
              type="text"
              className="form-input text-sm w-full"
              placeholder="Name or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Expiry From Date</label>
            <input
              type="date"
              className="form-input text-sm w-full"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Expiry To Date</label>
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

      {/* Subscriptions Table */}
      <div className="card">
        {(() => {
          const totalItems = subscriptions.length;
          const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
          const startIndex = (currentPage - 1) * pageSize;
          const endIndex = Math.min(startIndex + pageSize, totalItems);
          const paginatedSubscriptions = subscriptions.slice(startIndex, endIndex);

          return (
            <>
              <div className="card-header border-b border-gray-200 dark:border-gray-700 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <h5 className="card-title text-slate-900 dark:text-slate-200 font-bold">
                  Tenant Subscriptions ({totalItems})
                </h5>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Rows per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="form-select form-select-sm text-xs py-1 px-2 border rounded border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              <div className="p-0">
                {loading ? (
                  <div className="flex justify-center items-center p-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : subscriptions.length === 0 ? (
                  <div className="text-center p-12 text-gray-500">
                    No subscription records found for tab "{activeTab}".
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <div className="w-full">
                      <div className="border rounded-lg divide-y divide-gray-200 dark:border-gray-700 dark:divide-gray-700 overflow-hidden">
                        <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
                          <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Organization</th>
                              <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Plan Name</th>
                              <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Pricing</th>
                              <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Start Date</th>
                              <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Expiry / Renewal</th>
                              <th className="px-2 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Users</th>
                              <th className="px-3 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Status</th>
                              <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {paginatedSubscriptions.map((sub) => (
                              <tr key={sub.organization_id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                                {/* Org Name */}
                                <td className="px-4 py-3">
                                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]" title={sub.organization_name}>
                                    {sub.organization_name}
                                  </div>
                                  <div className="text-xs text-gray-500 font-mono truncate max-w-[200px]" title={sub.organization_slug}>
                                    {sub.organization_slug}
                                  </div>
                                </td>

                                {/* Plan */}
                                <td className="px-3 py-3 whitespace-nowrap text-sm font-medium text-slate-800 dark:text-slate-200">
                                  <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-xs font-semibold">
                                    {sub.plan_name}
                                  </span>
                                </td>

                                {/* Pricing (INR & USD) */}
                                <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                                  {Number(sub.price_inr) > 0 ? (
                                    <div>
                                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs">₹{Number(sub.price_inr).toLocaleString()}</span>
                                      <span className="text-[11px] text-gray-500"> / {sub.billing_period}</span>
                                      <div className="text-[10px] text-gray-400">(${Number(sub.price_usd)} USD)</div>
                                    </div>
                                  ) : sub.plan_code === "free_trial" ? (
                                    <span className="text-xs font-medium text-amber-600">Free (10 Days)</span>
                                  ) : (
                                    <span className="text-xs font-medium text-purple-600">Custom</span>
                                  )}
                                </td>

                                {/* Start Date */}
                                <td className="px-3 py-3 whitespace-nowrap text-xs text-gray-500">
                                  {sub.subscription_start_date ? (
                                    new Date(sub.subscription_start_date).toLocaleDateString(undefined, {
                                      year: "numeric",
                                      month: "short",
                                      day: "numeric",
                                    })
                                  ) : "N/A"}
                                </td>

                                {/* Expiry Date */}
                                <td className="px-3 py-3 whitespace-nowrap text-xs">
                                  {sub.subscription_expiry_date ? (
                                    <div className={`font-semibold ${new Date(sub.subscription_expiry_date) < new Date() ? "text-rose-600" : "text-slate-800 dark:text-slate-200"}`}>
                                      {new Date(sub.subscription_expiry_date).toLocaleDateString(undefined, {
                                        year: "numeric",
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </div>
                                  ) : "N/A"}
                                </td>

                                {/* Users */}
                                <td className="px-2 py-3 whitespace-nowrap text-xs text-center font-medium text-slate-800 dark:text-slate-200">
                                  {sub.user_count}
                                </td>

                                {/* Status */}
                                <td className="px-3 py-3 whitespace-nowrap text-sm text-center">
                                  {renderStatusBadge(sub.computed_status)}
                                </td>

                                {/* Actions */}
                                <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {/* Upgrade / Update Plan or Payment Link */}
                                    {sub.computed_status === "Active" ? (
                                      <a
                                        href={getOrgPaymentUrl(sub.organization_slug)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-1.5 rounded-lg text-violet-600 hover:bg-violet-600 hover:text-white dark:text-violet-400 dark:hover:bg-violet-600 transition inline-flex items-center justify-center"
                                        title={`Update / Upgrade Plan for ${sub.organization_name} (Opens Payment Portal)`}
                                      >
                                        <i className="mgc_arrow_up_circle_line text-base"></i>
                                      </a>
                                    ) : (
                                      <a
                                        href={getOrgPaymentUrl(sub.organization_slug)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-600 hover:text-white dark:text-emerald-400 dark:hover:bg-emerald-600 transition inline-flex items-center justify-center"
                                        title={`Open Direct Payment Link for ${sub.organization_name}`}
                                      >
                                        <i className="mgc_bank_card_line text-base"></i>
                                      </a>
                                    )}

                                    {/* Send Payment Link Email */}
                                    <button
                                      type="button"
                                      className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-600 hover:text-white dark:text-teal-400 dark:hover:bg-teal-600 transition inline-flex items-center justify-center"
                                      onClick={() => handleSendPaymentLink(sub.organization_id, sub.organization_name, sub.organization_slug, sub.organization_email)}
                                      title={`Send Payment / Upgrade Link Email to ${sub.organization_name}`}
                                    >
                                      <i className="mgc_send_line text-base"></i>
                                    </button>

                                    {/* Suspend / Activate */}
                                    <button
                                      type="button"
                                      className={`p-1.5 rounded-lg transition inline-flex items-center justify-center ${
                                        sub.computed_status !== "Suspended"
                                          ? "text-rose-600 hover:bg-rose-600 hover:text-white dark:text-rose-400 dark:hover:bg-rose-600"
                                          : "text-emerald-600 hover:bg-emerald-600 hover:text-white dark:text-emerald-400 dark:hover:bg-emerald-600"
                                      }`}
                                      onClick={() => handleToggleStatus(sub.organization_id, sub.computed_status !== "Suspended", sub.organization_name)}
                                      title={sub.computed_status !== "Suspended" ? `Suspend ${sub.organization_name}` : `Activate ${sub.organization_name}`}
                                    >
                                      <i className={sub.computed_status !== "Suspended" ? "mgc_pause_circle_line text-base" : "mgc_play_circle_line text-base"}></i>
                                    </button>

                                    {/* View Payment History */}
                                    <button
                                      type="button"
                                      className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-600 hover:text-white dark:text-indigo-400 dark:hover:bg-indigo-600 transition inline-flex items-center justify-center"
                                      onClick={() => navigate(`/admin/payments?org_id=${sub.organization_id}`)}
                                      title="View Payment Records & History"
                                    >
                                      <i className="mgc_wallet_2_line text-base"></i>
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

                {/* Footer Pagination */}
                {!loading && totalItems > 0 && (
                  <PaginationControls
                    currentPage={currentPage}
                    totalPages={totalPages}
                    startIndex={startIndex}
                    totalItems={totalItems}
                    itemsPerPage={pageSize}
                    onPageChange={setCurrentPage}
                  />
                )}
              </div>
            </>
          );
        })()}
      </div>
    </>
  );
};

export default SuperAdminSubscriptions;
