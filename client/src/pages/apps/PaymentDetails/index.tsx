import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import API from "../../../config";
import { PageBreadcrumb } from "../../../components";
import { InvoiceModal } from "../../../components/InvoiceModal";

const PaymentDetailsPage = () => {
  const [currentSub, setCurrentSub] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"history" | "bank">("history");
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const fetchData = async () => {
    setLoading(true);
    try {
      const subRes = await API.get("/subscription/current");
      if (subRes.data && subRes.data.success) {
        setCurrentSub(subRes.data.data.organization);
        setPayments(subRes.data.data.payments || []);
      }
    } catch (err: any) {
      console.error("Error loading payment details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        !search ||
        (p.plan_name && p.plan_name.toLowerCase().includes(search.toLowerCase())) ||
        (p.payment_method && p.payment_method.toLowerCase().includes(search.toLowerCase())) ||
        (p.razorpay_payment_id && p.razorpay_payment_id.toLowerCase().includes(search.toLowerCase())) ||
        (p.invoice_number && p.invoice_number.toLowerCase().includes(search.toLowerCase()));

      const matchStatus =
        statusFilter === "All" ||
        (p.payment_status && p.payment_status.toLowerCase() === statusFilter.toLowerCase());

      return matchSearch && matchStatus;
    });
  }, [payments, search, statusFilter]);

  const totalPaid = useMemo(() => {
    return payments
      .filter((p) => {
        const s = (p.payment_status || "").toLowerCase();
        return s === "paid" || s === "success" || s === "captured" || s === "completed";
      })
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }, [payments]);

  const rawExpiry = currentSub?.subscription_expiry_date;
  const expiryDate = rawExpiry ? new Date(rawExpiry) : null;
  const isTrial =
    currentSub?.plan_code === "free_trial" ||
    (currentSub?.subscription_status || "").toLowerCase() === "trial";
  const daysRemaining = expiryDate
    ? Math.max(0, Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <>
      <PageBreadcrumb
        name="Payment Details"
        title="Payment Details & Invoices"
        breadCrumbItems={["Administration", "Payment Details"]}
      />

      {/* Top Banner / Current Plan Overview */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 mb-6 shadow-xl relative overflow-hidden border border-indigo-900/50">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <i className="mgc_building_1_line"></i>
                {currentSub?.name || "Organization"}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  isTrial
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : currentSub?.subscription_status === "Active"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                }`}
              >
                ● {isTrial ? "Trial Period" : currentSub?.subscription_status || "Active"}
              </span>
            </div>

            <h3 className="text-2xl font-black tracking-tight">
              {currentSub?.plan_name || (isTrial ? "Free Trial Plan" : "Starter Plan")}
            </h3>
            <p className="text-xs text-slate-300 flex items-center gap-2">
              <span>Subdomain: <code className="text-indigo-300 font-mono">{currentSub?.slug}</code></span>
              {expiryDate && (
                <>
                  <span>•</span>
                  <span>
                    Valid Until: <strong>{expiryDate.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" })}</strong>
                    {daysRemaining !== null && ` (${daysRemaining} days remaining)`}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/subscription"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-bold text-xs shadow-lg transition-all transform hover:-translate-y-0.5"
            >
              <i className="mgc_diamond_line text-sm"></i> Upgrade / Manage Subscription
            </Link>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Total Paid Amount</span>
            <span className="text-lg font-bold text-emerald-400">
              ₹{totalPaid.toLocaleString("en-IN")}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Completed Payments</span>
            <span className="text-lg font-bold text-slate-100">
              {payments.filter((p) => ["paid", "success", "captured"].includes((p.payment_status || "").toLowerCase())).length}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Total Invoices</span>
            <span className="text-lg font-bold text-slate-100">{payments.length}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Latest Transaction</span>
            <span className="text-lg font-bold text-slate-100">
              {payments[0]
                ? new Date(payments[0].created_at).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "None"}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-gray-700 mb-6">
        <button
          type="button"
          className={`pb-3 px-4 text-sm font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === "history"
              ? "border-primary text-primary"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
          onClick={() => setActiveTab("history")}
        >
          <i className="mgc_bill_line text-base"></i> Payment Records & Invoices ({payments.length})
        </button>
        <button
          type="button"
          className={`pb-3 px-4 text-sm font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === "bank"
              ? "border-primary text-primary"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          }`}
          onClick={() => setActiveTab("bank")}
        >
          <i className="mgc_bank_line text-base"></i> Direct Bank & UPI Transfer
        </button>
      </div>

      {/* Tab 1: Payment Records & Invoices */}
      {activeTab === "history" && (
        <div className="card overflow-hidden">
          {/* Filter / Search Bar */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-wrap justify-between items-center gap-4 bg-gray-50/50 dark:bg-slate-800/50">
            <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
              <div className="relative w-full">
                <i className="mgc_search_line absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
                <input
                  type="text"
                  placeholder="Search plan, transaction ID, method..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input pl-9 text-xs rounded-xl border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800 w-full"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-select text-xs rounded-xl border-gray-300 dark:border-gray-600 bg-white dark:bg-slate-800"
              >
                <option value="All">All Statuses</option>
                <option value="Paid">Paid / Success</option>
                <option value="Pending">Pending</option>
                <option value="Failed">Failed</option>
              </select>

              <button
                type="button"
                onClick={fetchData}
                className="btn btn-sm bg-white dark:bg-slate-700 border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 p-2 rounded-xl"
                title="Refresh Records"
              >
                <i className={`mgc_refresh_3_line text-sm ${loading ? "animate-spin" : ""}`}></i>
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="p-0">
            {loading ? (
              <div className="p-12 text-center text-xs text-gray-500 space-y-3">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-3 border-primary border-t-transparent"></div>
                <p>Loading payment records...</p>
              </div>
            ) : filteredPayments.length === 0 ? (
              <div className="p-12 text-center text-gray-500 space-y-3">
                <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-500 mx-auto flex items-center justify-center">
                  <i className="mgc_bill_line text-2xl"></i>
                </div>
                <h5 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                  No Payment Records Found
                </h5>
                <p className="text-xs max-w-sm mx-auto text-gray-400">
                  {payments.length === 0
                    ? "Your organization is currently on trial or no online transactions have been processed yet."
                    : "No payment records matched your search filters."}
                </p>
                {payments.length === 0 && (
                  <Link
                    to="/subscription"
                    className="inline-flex items-center gap-1.5 btn btn-sm btn-primary rounded-xl mt-2 text-xs"
                  >
                    <i className="mgc_diamond_line text-xs"></i> Select an Annual Plan
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700/50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3.5 text-left">Invoice No</th>
                      <th className="px-6 py-3.5 text-left">Subscription Plan</th>
                      <th className="px-6 py-3.5 text-left">Amount</th>
                      <th className="px-6 py-3.5 text-left">Payment Method</th>
                      <th className="px-6 py-3.5 text-left">Transaction Reference</th>
                      <th className="px-6 py-3.5 text-center">Status</th>
                      <th className="px-6 py-3.5 text-right">Payment Date</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                    {filteredPayments.map((p) => {
                      const status = (p.payment_status || "").toLowerCase();
                      const isSuccess = ["paid", "success", "captured", "completed"].includes(status);
                      const isPending = ["pending", "created", "authorized"].includes(status);

                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-gray-50/80 dark:hover:bg-gray-800/50 transition-colors"
                        >
                          <td className="px-6 py-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {p.invoice_number || `INV-${p.id}`}
                          </td>
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-100">
                            {p.plan_name}
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-900 dark:text-slate-100">
                            {p.currency === "USD" ? `$${p.amount}` : `₹${Number(p.amount).toLocaleString("en-IN")}`}
                          </td>
                          <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                            <span className="inline-flex items-center gap-1.5">
                              <i
                                className={
                                  (p.payment_method || "").toLowerCase().includes("bank")
                                    ? "mgc_bank_line text-slate-500"
                                    : "mgc_bank_card_line text-indigo-500"
                                }
                              ></i>
                              {p.payment_method || "Online Razorpay"}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-[11px] text-gray-500">
                            {p.razorpay_payment_id || p.reference_number || "Direct Transfer"}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isSuccess
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                                  : isPending
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                  : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                              }`}
                            >
                              ● {p.payment_status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right text-gray-500">
                            {new Date(p.created_at).toLocaleDateString("en-IN", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-600 dark:hover:text-white transition-all shadow-sm"
                              onClick={() => setSelectedReceipt(p)}
                            >
                              <i className="mgc_receipt_line text-xs"></i> View Receipt
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Bank Transfer Details */}
      {activeTab === "bank" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 card p-6 bg-white dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xl">
                <i className="mgc_bank_line"></i>
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Official Bank Transfer Details
                </h4>
                <p className="text-xs text-gray-500">
                  Direct transfer via NEFT, RTGS, IMPS, or UPI
                </p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/60 p-5 rounded-xl border border-gray-200 dark:border-gray-700 space-y-3.5 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-gray-200/60 dark:border-gray-700/60">
                <span className="text-gray-500 font-medium">Account Name:</span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    iMorse Digital Innovations Pvt Ltd
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard("iMorse Digital Innovations Pvt Ltd", "accName")}
                    className="text-gray-400 hover:text-indigo-600 transition"
                    title="Copy"
                  >
                    <i className={copiedField === "accName" ? "mgc_check_line text-emerald-500" : "mgc_copy_line"}></i>
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-gray-200/60 dark:border-gray-700/60">
                <span className="text-gray-500 font-medium">Bank Name:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">HDFC Bank Ltd</span>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-gray-200/60 dark:border-gray-700/60">
                <span className="text-gray-500 font-medium">Account Number:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-primary text-sm">50200084729103</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard("50200084729103", "accNum")}
                    className="text-gray-400 hover:text-indigo-600 transition"
                    title="Copy"
                  >
                    <i className={copiedField === "accNum" ? "mgc_check_line text-emerald-500" : "mgc_copy_line"}></i>
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-gray-200/60 dark:border-gray-700/60">
                <span className="text-gray-500 font-medium">IFSC Code:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">HDFC0001234</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard("HDFC0001234", "ifsc")}
                    className="text-gray-400 hover:text-indigo-600 transition"
                    title="Copy"
                  >
                    <i className={copiedField === "ifsc" ? "mgc_check_line text-emerald-500" : "mgc_copy_line"}></i>
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-gray-500 font-medium">UPI ID / VPA:</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                    imorse@hdfcbank
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard("imorse@hdfcbank", "upi")}
                    className="text-gray-400 hover:text-indigo-600 transition"
                    title="Copy"
                  >
                    <i className={copiedField === "upi" ? "mgc_check_line text-emerald-500" : "mgc_copy_line"}></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Activation Instructions */}
          <div className="card p-6 bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-slate-800 dark:to-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl space-y-4">
            <h5 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
              <i className="mgc_information_line text-indigo-600"></i> Manual Activation Steps
            </h5>
            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
              <li>Complete the transfer via your banking app or UPI.</li>
              <li>
                Note the <strong>UTR / Transaction Reference Number</strong>.
              </li>
              <li>
                Email the receipt & reference number to{" "}
                <strong className="text-primary">billing@ngomanagement.org</strong>.
              </li>
              <li>
                Mention your organization slug:{" "}
                <code className="bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border text-indigo-600 font-bold">
                  {currentSub?.slug}
                </code>
              </li>
            </ol>
            <p className="text-[11px] text-gray-500 pt-2 border-t border-indigo-200/60 dark:border-indigo-800/60">
              ⚡ Our billing team will verify and activate your annual subscription within 1-2 business hours.
            </p>
          </div>
        </div>
      )}

      {/* Printable / Viewable Receipt Modal */}
      {selectedReceipt && (
        <InvoiceModal
          invoice={selectedReceipt}
          org={currentSub}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </>
  );
};

export default PaymentDetailsPage;
