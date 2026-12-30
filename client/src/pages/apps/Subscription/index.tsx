import React, { useEffect, useState } from "react";
import API from "../../../config";
import Swal from "sweetalert2";
import { PageBreadcrumb } from "../../../components";
import { InvoiceModal } from "../../../components/InvoiceModal";

// Helper to dynamically load Razorpay script
const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const SubscriptionPage = () => {
  const [currentSub, setCurrentSub] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [activePaymentTab, setActivePaymentTab] = useState<"online" | "offline">("online");
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [customEnterpriseAmount, setCustomEnterpriseAmount] = useState<number>(20000);

  const handleCurrencyChange = (newCurr: "INR" | "USD") => {
    if (newCurr !== currency) {
      setCurrency(newCurr);
      if (newCurr === "USD" && customEnterpriseAmount === 20000) {
        setCustomEnterpriseAmount(300);
      } else if (newCurr === "INR" && customEnterpriseAmount === 300) {
        setCustomEnterpriseAmount(20000);
      }
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [subRes, plansRes] = await Promise.all([
        API.get("/subscription/current"),
        API.get("/subscription/plans"),
      ]);

      if (subRes.data && subRes.data.success) {
        setCurrentSub(subRes.data.data.organization);
        setPayments(subRes.data.data.payments || []);
      }

      if (plansRes.data && plansRes.data.success) {
        setPlans(plansRes.data.data || []);
      }
    } catch (err: any) {
      console.error("Error loading subscription details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpgradePlan = async (plan: any, customAmt?: number) => {
    const effectiveCustomAmount = customAmt !== undefined ? customAmt : (plan.code === "enterprise" ? customEnterpriseAmount : undefined);

    if (plan.code === "enterprise" && (!effectiveCustomAmount || effectiveCustomAmount <= 0)) {
      Swal.fire({
        title: "Enterprise Custom Plan",
        text: "Please specify a valid custom amount for enterprise upgrade.",
        icon: "warning",
        confirmButtonColor: "#4f46e5",
      });
      return;
    }

    if (plan.code === "free_trial") {
      Swal.fire("Free Trial", "Your organization has already received trial access.", "info");
      return;
    }

    setProcessingPlan(plan.code);

    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      Swal.fire("Error", "Failed to load Razorpay payment gateway SDK. Please check your internet connection.", "error");
      setProcessingPlan(null);
      return;
    }

    try {
      // 1. Create order
      const orderRes = await API.post("/subscription/create-order", {
        plan_code: plan.code,
        currency,
        custom_amount: effectiveCustomAmount,
      });

      if (!orderRes.data || !orderRes.data.success) {
        throw new Error(orderRes.data?.message || "Failed to create payment order");
      }

      const {
        order_id,
        amount,
        key_id,
        is_upgrade,
        upgrade_amount,
        total_valuation,
        current_plan_price,
        original_amount,
        current_plan_name,
      } = orderRes.data.data;

      const formattedPayAmount = currency === "USD" 
        ? `$${upgrade_amount || Number(plan.price_usd || effectiveCustomAmount)}` 
        : `₹${Number(upgrade_amount || plan.price_inr || effectiveCustomAmount).toLocaleString()}`;

      // If keys are not configured in server/.env, offer instant simulation
      if (!key_id || key_id === "rzp_test_placeholder" || order_id.startsWith("order_mock_")) {
        const mockConfirm = await Swal.fire({
          title: is_upgrade ? "Confirm Plan Upgrade" : "Razorpay Test / Demo Mode",
          html: `
            <div class="text-left text-xs space-y-2.5 text-slate-700 dark:text-slate-200">
              <p>Razorpay Gateway key is currently running in test sandbox mode.</p>
              ${
                is_upgrade
                  ? `
                <div class="bg-indigo-50 dark:bg-indigo-950/40 p-3.5 rounded-lg border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                  <div class="flex justify-between font-semibold text-slate-700 dark:text-slate-200">
                    <span>${plan.code === 'enterprise' ? 'Current Plan Base Credit' : `${plan.name} Standard`}:</span>
                    <span>${currency === "USD" ? `$${plan.code === 'enterprise' ? (current_plan_price || 0) : original_amount}` : `₹${Number(plan.code === 'enterprise' ? (current_plan_price || 0) : original_amount).toLocaleString()}`}</span>
                  </div>
                  ${plan.code === 'enterprise' ? `
                  <div class="flex justify-between font-semibold text-amber-600 dark:text-amber-400">
                    <span>Custom Enterprise Add-on:</span>
                    <span>+${currency === "USD" ? `$${upgrade_amount}` : `₹${Number(upgrade_amount).toLocaleString()}`}</span>
                  </div>
                  <div class="flex justify-between font-bold text-slate-800 dark:text-slate-100 pt-1 border-t border-indigo-200 dark:border-indigo-700">
                    <span>Total Package Valuation:</span>
                    <span>${currency === "USD" ? `$${total_valuation || (Number(current_plan_price || 0) + Number(upgrade_amount))}` : `₹${Number(total_valuation || (Number(current_plan_price || 0) + Number(upgrade_amount))).toLocaleString()}`}</span>
                  </div>
                  ` : `
                  <div class="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>${current_plan_name || currentSub?.plan_name || "Current Plan"} Credit:</span>
                    <span>-${currency === "USD" ? `$${original_amount - upgrade_amount}` : `₹${Number(original_amount - upgrade_amount).toLocaleString()}`}</span>
                  </div>
                  `}
                  <div class="flex justify-between font-bold text-sm text-primary pt-1 border-t border-indigo-200 dark:border-indigo-700">
                    <span>Payable Today:</span>
                    <span class="text-emerald-600 dark:text-emerald-400">${formattedPayAmount}</span>
                  </div>
                </div>
                <p class="text-[11px] text-gray-500">
                  ✨ Your active subscription period (valid until <strong>${currentSub?.subscription_expiry_date ? new Date(currentSub.subscription_expiry_date).toLocaleDateString() : 'N/A'}</strong>) will be upgraded to <strong>${plan.name}</strong> immediately.
                </p>
              `
                  : `
                <p class="font-semibold text-emerald-600 dark:text-emerald-400">
                  Confirm payment of <strong>${formattedPayAmount}</strong> to activate <strong>${plan.name} Plan (1 Year)</strong>?
                </p>
              `
              }
            </div>
          `,
          icon: is_upgrade ? "question" : "info",
          showCancelButton: true,
          confirmButtonText: is_upgrade ? `Pay ${formattedPayAmount} & Upgrade` : "Simulate Payment & Activate",
          confirmButtonColor: "#10b981",
          cancelButtonText: "Cancel",
        });

        if (mockConfirm.isConfirmed) {
          Swal.fire({
            title: is_upgrade ? "Upgrading Plan..." : "Verifying Payment...",
            text: is_upgrade ? "Applying plan upgrade..." : "Activating subscription and renewing access...",
            allowOutsideClick: false,
            didOpen: () => Swal.showLoading(),
          });

          const verifyRes = await API.post("/subscription/verify-payment", {
            razorpay_order_id: order_id,
            razorpay_payment_id: `pay_mock_${Date.now()}`,
            razorpay_signature: `mock_sig_${Date.now()}`,
            plan_code: plan.code,
            currency,
            custom_amount: effectiveCustomAmount,
          });

          if (verifyRes.data && verifyRes.data.success) {
            Swal.fire({
              title: is_upgrade ? "Plan Upgraded! 🎉" : "Payment Successful! 🎉",
              html: `
                <div class="text-left text-xs space-y-2 text-slate-700 dark:text-slate-200 mt-2">
                  <p>Your subscription for <strong>${currentSub?.name || "your organization"}</strong> is now active!</p>
                  <p><strong>Plan:</strong> ${plan.name}</p>
                  <p><strong>Status:</strong> Active</p>
                </div>
              `,
              icon: "success",
              confirmButtonColor: "#10b981",
            });
            fetchData();
          }
        }
        setProcessingPlan(null);
        return;
      }

      // 2. Open Razorpay options
      const options = {
        key: key_id,
        amount,
        currency,
        name: "NGO Management System",
        description: is_upgrade ? `Upgrade to ${plan.name}` : `Annual Subscription (${plan.name})`,
        image: "/favicon.ico",
        order_id: order_id,
        handler: async (response: any) => {
          try {
            Swal.fire({
              title: "Verifying Payment...",
              text: "Please wait while we confirm your transaction...",
              allowOutsideClick: false,
              didOpen: () => Swal.showLoading(),
            });

            const verifyRes = await API.post("/subscription/verify-payment", {
              razorpay_order_id: response.razorpay_order_id || order_id,
              razorpay_payment_id: response.razorpay_payment_id || `pay_rzp_${Date.now()}`,
              razorpay_signature: response.razorpay_signature || "test_sig",
              plan_code: plan.code,
              currency,
              custom_amount: effectiveCustomAmount,
            });

            if (verifyRes.data && verifyRes.data.success) {
              Swal.fire({
                title: is_upgrade ? "Plan Upgraded! 🎉" : "Payment Received! 🎉",
                text: is_upgrade
                  ? `Your subscription has been successfully upgraded to ${plan.name}!`
                  : `Your subscription has been upgraded to ${plan.name}!`,
                icon: "success",
                confirmButtonColor: "#10b981",
              });
              fetchData();
            }
          } catch (verErr: any) {
            Swal.fire("Verification Error", verErr.response?.data?.message || "Failed to verify transaction.", "error");
          }
        },
        theme: {
          color: "#4f46e5",
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", (resp: any) => {
        Swal.fire("Payment Failed", resp.error?.description || "Payment was declined.", "error");
      });
      rzp.open();
    } catch (err: any) {
      console.error("Payment error:", err);
      Swal.fire("Payment Error", err.response?.data?.message || err.message || "Failed to initialize payment.", "error");
    } finally {
      setProcessingPlan(null);
    }
  };

  const isCurrentPlan = (code: string) => {
    return currentSub?.plan_code === code;
  };

  return (
    <>
      <PageBreadcrumb
        title="Subscription & Make Payment"
        name="Make Payment"
        breadCrumbItems={["Apps", "Subscription & Billing"]}
      />

      {/* Trial Expiring or Expired Urgency Banner */}
      {currentSub && (currentSub.computed_status === "Trial" || currentSub.computed_status === "Expired") && (
        <div className={`p-4 rounded-2xl mb-6 border shadow-sm flex flex-wrap items-center justify-between gap-4 ${
          currentSub.computed_status === "Expired"
            ? "bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800 text-rose-900 dark:text-rose-200"
            : "bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800 text-amber-900 dark:text-amber-200"
        }`}>
          <div className="flex items-center gap-3.5">
            <div className={`p-3 rounded-xl text-white ${
              currentSub.computed_status === "Expired" ? "bg-rose-600" : "bg-amber-500"
            }`}>
              <i className={currentSub.computed_status === "Expired" ? "mgc_alert_line text-2xl" : "mgc_time_line text-2xl"}></i>
            </div>
            <div>
              <h5 className="font-bold text-sm">
                {currentSub.computed_status === "Expired"
                  ? "Subscription Expired - Please Make Payment to Continue Access"
                  : `Free Trial Active - ${currentSub.days_remaining !== null ? `${currentSub.days_remaining} Days Remaining` : "Expiring Soon"}`}
              </h5>
              <p className="text-xs opacity-90 mt-0.5">
                {currentSub.computed_status === "Expired"
                  ? "Your organization's trial or annual period has ended. Choose a plan below to renew your workspace instantly."
                  : `Your free trial expires on ${currentSub.subscription_expiry_date ? new Date(currentSub.subscription_expiry_date).toLocaleDateString() : "soon"}. Make payment now to convert to a full annual plan without interruption.`}
              </p>
            </div>
          </div>

          <a
            href="#pricing-plans"
            className={`btn btn-sm px-4 py-2 rounded-lg font-bold text-xs shadow-sm flex items-center gap-1.5 text-white ${
              currentSub.computed_status === "Expired" ? "bg-rose-600 hover:bg-rose-700" : "bg-amber-600 hover:bg-amber-700"
            }`}
          >
            <i className="mgc_bank_card_line text-sm"></i> Make Payment & Upgrade
          </a>
        </div>
      )}

      {/* Current Subscription Summary Card */}
      {currentSub && (
        <div className="card mb-8 p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl shadow-xl border border-indigo-900/50">
          <div className="flex flex-wrap justify-between items-center gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-xs uppercase tracking-widest font-bold text-indigo-300">Organization Space</span>
                <span className={`py-0.5 px-3 rounded-full text-xs font-extrabold ${
                  currentSub.computed_status === "Active"
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : currentSub.computed_status === "Trial"
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                }`}>
                  ● {currentSub.computed_status}
                </span>
              </div>
              <h2 className="text-3xl font-extrabold text-white tracking-tight">
                {currentSub.name} ({currentSub.plan_name} Plan)
              </h2>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                Subdomain slug: <span className="font-mono text-indigo-300 font-semibold">{currentSub.slug}</span> • Full access to NGO donor records, beneficiary management, and financial ledgers.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 text-right min-w-[220px]">
              <span className="text-xs text-indigo-200 block mb-1">Current Validity</span>
              <div className="text-lg font-bold text-white">
                {currentSub.subscription_expiry_date ? (
                  new Date(currentSub.subscription_expiry_date).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                ) : (
                  "No Expiry"
                )}
              </div>
              <div className="text-xs font-semibold text-amber-300 mt-1">
                {currentSub.days_remaining !== null && currentSub.days_remaining >= 0 ? (
                  <span>⏳ {currentSub.days_remaining} Days Remaining</span>
                ) : (
                  <span className="text-rose-400">Expired</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Method Selector Tabs */}
      <div id="pricing-plans" className="mb-6">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">Make Payment / Select Annual Plan</h3>
            <p className="text-xs text-gray-500 mt-1">Select your preferred package and pay online via Razorpay or direct bank transfer.</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Online / Offline switch */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activePaymentTab === "online"
                    ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
                onClick={() => setActivePaymentTab("online")}
              >
                <i className="mgc_bank_card_line text-sm"></i> Online Payment
              </button>
              <button
                type="button"
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activePaymentTab === "offline"
                    ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
                onClick={() => setActivePaymentTab("offline")}
              >
                <i className="mgc_bank_line text-sm"></i> Bank / UPI Details
              </button>
            </div>

            {/* Currency switcher */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  currency === "INR"
                    ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
                onClick={() => handleCurrencyChange("INR")}
              >
                INR (₹)
              </button>
              <button
                type="button"
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  currency === "USD"
                    ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
                onClick={() => handleCurrencyChange("USD")}
              >
                USD ($)
              </button>
            </div>
          </div>
        </div>

        {activePaymentTab === "online" ? (
          loading ? (
            <div className="flex justify-center items-center p-12 card">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch mb-12">
              {(() => {
                const currentPlanObj = plans.find((p) => p.code === currentSub?.plan_code);
                const isOrgActivePaid =
                  currentSub &&
                  (currentSub.computed_status === "Active" ||
                    (currentSub.subscription_expiry_date && new Date(currentSub.subscription_expiry_date) > new Date())) &&
                  !currentSub.is_trial &&
                  currentSub.plan_code !== "free_trial" &&
                  currentSub.plan_code !== "trial" &&
                  currentSub.computed_status !== "Trial";

                const currentPlanPrice = currentPlanObj
                  ? currency === "USD"
                    ? Number(currentPlanObj.price_usd)
                    : Number(currentPlanObj.price_inr)
                  : 0;

                return plans
                  .filter((p) => p.code !== "free_trial")
                  .map((plan) => {
                    const isCurrent = isCurrentPlan(plan.code);
                    const planPrice = currency === "USD" ? Number(plan.price_usd) : Number(plan.price_inr);
                    const isEnterprise = plan.code === "enterprise";
                    const isUpgradeEligible = isOrgActivePaid && !isCurrent && (isEnterprise || planPrice > currentPlanPrice);
                    const upgradeDiffAmount = isEnterprise
                      ? customEnterpriseAmount || 0
                      : isUpgradeEligible
                      ? planPrice - currentPlanPrice
                      : 0;

                    return (
                      <div
                        key={plan.id}
                        className={`card p-6 flex flex-col justify-between rounded-2xl border transition-all relative ${
                          isUpgradeEligible
                            ? "border-2 border-primary/80 shadow-xl ring-4 ring-primary/10 bg-white dark:bg-slate-800"
                            : plan.is_popular
                            ? "border-2 border-amber-400 shadow-xl ring-4 ring-amber-400/10 bg-white dark:bg-slate-800"
                            : isCurrent
                            ? "border-emerald-500 shadow-md bg-white dark:bg-slate-800"
                            : "border-gray-200 dark:border-gray-700 shadow-sm bg-white dark:bg-slate-800"
                        }`}
                      >
                        {isUpgradeEligible ? (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-bold uppercase tracking-wider py-0.5 px-3 rounded-full flex items-center gap-1 shadow-sm">
                            {isEnterprise ? "✨ Enterprise Custom Upgrade" : "✨ Upgrade Package"}
                          </div>
                        ) : plan.is_popular ? (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[10px] font-bold uppercase tracking-wider py-0.5 px-3 rounded-full flex items-center gap-1 shadow-sm">
                            ★ Recommended
                          </div>
                        ) : null}

                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <h4 className="text-xl font-bold text-slate-900 dark:text-slate-100">{plan.name}</h4>
                            {isCurrent && (
                              <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold px-2 py-0.5 rounded">
                                Current Plan
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-gray-500 mb-4">{plan.tagline}</p>

                          <div className="mb-4">
                            {isEnterprise && isOrgActivePaid ? (
                              <div className="space-y-2.5">
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Custom Enterprise Add-on:
                                  </label>
                                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/80 px-2.5 py-1.5 rounded-xl border border-gray-300 dark:border-gray-600 focus-within:ring-2 focus-within:ring-primary/40">
                                    <span className="text-sm font-black text-gray-500">{currency === "USD" ? "$" : "₹"}</span>
                                    <input
                                      type="number"
                                      min="1"
                                      value={customEnterpriseAmount}
                                      onChange={(e) => setCustomEnterpriseAmount(Math.max(0, Number(e.target.value)))}
                                      className="bg-transparent border-0 p-0 text-sm font-bold text-primary dark:text-indigo-400 focus:outline-none focus:ring-0 w-full"
                                      placeholder={currency === "USD" ? "300" : "20000"}
                                    />
                                  </div>
                                </div>

                                {/* Custom Price Calculation Breakdown */}
                                <div className="bg-indigo-50/60 dark:bg-indigo-950/40 p-3 rounded-xl border border-indigo-200/60 dark:border-indigo-800/60 space-y-1.5 text-xs">
                                  <div className="flex justify-between text-slate-600 dark:text-slate-400">
                                    <span>Current ({currentSub?.plan_name || "Base"}):</span>
                                    <span className="font-semibold">{currency === "USD" ? `$${currentPlanPrice}` : `₹${currentPlanPrice.toLocaleString()}`}</span>
                                  </div>
                                  <div className="flex justify-between text-amber-600 dark:text-amber-400 font-semibold">
                                    <span>Custom Add-on:</span>
                                    <span>+{currency === "USD" ? `$${customEnterpriseAmount || 0}` : `₹${(customEnterpriseAmount || 0).toLocaleString()}`}</span>
                                  </div>
                                  <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200 pt-1 border-t border-indigo-200 dark:border-indigo-800">
                                    <span>Total Valuation:</span>
                                    <span>{currency === "USD" ? `$${currentPlanPrice + (customEnterpriseAmount || 0)}` : `₹${(currentPlanPrice + (customEnterpriseAmount || 0)).toLocaleString()}`}</span>
                                  </div>
                                  <div className="flex justify-between font-extrabold text-sm text-primary pt-0.5">
                                    <span>Payable Today:</span>
                                    <span className="text-emerald-600 dark:text-emerald-400">{currency === "USD" ? `$${customEnterpriseAmount || 0}` : `₹${(customEnterpriseAmount || 0).toLocaleString()}`}</span>
                                  </div>
                                </div>
                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                  ✓ Retains active period until {currentSub?.subscription_expiry_date ? new Date(currentSub.subscription_expiry_date).toLocaleDateString() : "expiry"}
                                </p>
                              </div>
                            ) : isEnterprise ? (
                              <div className="space-y-2.5">
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                                    Custom Enterprise License Fee:
                                  </label>
                                  <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/80 px-2.5 py-1.5 rounded-xl border border-gray-300 dark:border-gray-600 focus-within:ring-2 focus-within:ring-primary/40">
                                    <span className="text-sm font-black text-gray-500">{currency === "USD" ? "$" : "₹"}</span>
                                    <input
                                      type="number"
                                      min="1"
                                      value={customEnterpriseAmount}
                                      onChange={(e) => setCustomEnterpriseAmount(Math.max(0, Number(e.target.value)))}
                                      className="bg-transparent border-0 p-0 text-sm font-bold text-primary dark:text-indigo-400 focus:outline-none focus:ring-0 w-full"
                                      placeholder={currency === "USD" ? "300" : "20000"}
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-between font-extrabold text-xs text-slate-900 dark:text-slate-100 pt-1">
                                  <span>Payable Amount:</span>
                                  <span className="text-emerald-600 dark:text-emerald-400">{currency === "USD" ? `$${customEnterpriseAmount || 0}` : `₹${(customEnterpriseAmount || 0).toLocaleString()}`}</span>
                                </div>
                              </div>
                            ) : isUpgradeEligible ? (
                              <div>
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-3xl font-extrabold text-primary dark:text-indigo-400">
                                    {currency === "USD" ? `$${upgradeDiffAmount}` : `₹${upgradeDiffAmount.toLocaleString()}`}
                                  </span>
                                  <span className="text-xs text-gray-500 font-semibold">to upgrade</span>
                                </div>
                                <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                                  <span>Standard: <del>{currency === "USD" ? `$${planPrice}` : `₹${planPrice.toLocaleString()}`}</del></span>
                                  <span>• Credit: -{currency === "USD" ? `$${currentPlanPrice}` : `₹${currentPlanPrice.toLocaleString()}`}</span>
                                </div>
                                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1.5">
                                  ✓ Retains active period until {currentSub?.subscription_expiry_date ? new Date(currentSub.subscription_expiry_date).toLocaleDateString() : "expiry"}
                                </p>
                              </div>
                            ) : Number(plan.price_inr) > 0 ? (
                              <div>
                                <div className="flex items-baseline gap-1">
                                  <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                                    {currency === "USD" ? `$${Number(plan.price_usd)}` : `₹${Number(plan.price_inr).toLocaleString()}`}
                                  </span>
                                  <span className="text-xs text-gray-500">/{plan.billing_period}</span>
                                </div>
                                {isCurrent && (
                                  <p className="text-[11px] text-slate-500 font-medium mt-1">
                                    Renew for +1 Year access
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">Custom Pricing</div>
                            )}
                            <p className="text-xs text-gray-400 mt-2 leading-relaxed">{plan.description}</p>
                          </div>

                          <ul className="space-y-2.5 border-t border-gray-100 dark:border-gray-700 pt-4 mb-4">
                            {(plan.features || []).map((feat: string, idx: number) => (
                              <li key={idx} className="flex items-start text-xs text-gray-700 dark:text-gray-300 gap-2">
                                <i className="mgc_check_line text-amber-500 text-sm flex-shrink-0 mt-0.5"></i>
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                          <button
                            type="button"
                            disabled={processingPlan === plan.code}
                            className={`w-full py-3 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-md ${
                              isUpgradeEligible
                                ? "bg-primary hover:bg-primary-600 text-white"
                                : plan.is_popular
                                ? "bg-amber-500 hover:bg-amber-600 text-white"
                                : isEnterprise
                                ? "bg-primary hover:bg-primary-600 text-white"
                                : "bg-primary hover:bg-primary-600 text-white"
                            }`}
                            onClick={() => handleUpgradePlan(plan, isEnterprise ? customEnterpriseAmount : undefined)}
                          >
                            {processingPlan === plan.code ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            ) : isEnterprise && isUpgradeEligible ? (
                              <>
                                <i className="mgc_arrow_up_circle_fill text-base"></i> Upgrade to Enterprise ({currency === "USD" ? `$${customEnterpriseAmount || 0}` : `₹${(customEnterpriseAmount || 0).toLocaleString()}`}) →
                              </>
                            ) : isEnterprise ? (
                              <>
                                <i className="mgc_bank_card_line text-base"></i> Pay {currency === "USD" ? `$${customEnterpriseAmount || 0}` : `₹${(customEnterpriseAmount || 0).toLocaleString()}`} & Activate Enterprise →
                              </>
                            ) : isUpgradeEligible ? (
                              <>
                                <i className="mgc_arrow_up_circle_fill text-base"></i> Upgrade to {plan.name} ({currency === "USD" ? `$${upgradeDiffAmount}` : `₹${upgradeDiffAmount.toLocaleString()}`}) →
                              </>
                            ) : isCurrent ? (
                              <>
                                <i className="mgc_refresh_3_line text-base"></i> Renew {plan.name} Plan →
                              </>
                            ) : (
                              <>
                                <i className="mgc_bank_card_line text-base"></i> Pay Online with Razorpay →
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  });
              })()}
            </div>
          )
        ) : (
          /* Offline Bank Details Card */
          <div className="card p-6 mb-12 max-w-2xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700 rounded-2xl">
            <h5 className="font-bold text-slate-800 dark:text-slate-100 text-base mb-2 flex items-center gap-2">
              <i className="mgc_bank_line text-primary text-xl"></i> Direct Bank Transfer / NEFT / IMPS / UPI
            </h5>
            <p className="text-xs text-gray-500 mb-6">
              You can transfer the subscription fee directly to our platform bank account and share the transaction reference with our billing team.
            </p>

            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl space-y-3 text-xs border border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Account Name:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">iMorse Digital Innovations Pvt Ltd</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Bank Name:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">HDFC Bank Ltd</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Account Number:</span>
                <span className="font-mono font-bold text-primary select-all">50200084729103</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">IFSC Code:</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200 select-all">HDFC0001234</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">UPI ID:</span>
                <span className="font-mono font-bold text-amber-600 select-all">imorse@hdfcbank</span>
              </div>
            </div>

            <div className="mt-6 text-xs text-gray-500 bg-indigo-50 dark:bg-indigo-950/30 p-3 rounded-lg border border-indigo-200 dark:border-indigo-800">
              💡 <strong>Note:</strong> After completing the transfer, please email your transaction UTR reference number to <strong>billing@ngomanagement.org</strong> with your organization slug (<strong>{currentSub?.slug}</strong>) for instant manual activation.
            </div>
          </div>
        )}
      </div>

      {/* Payment History & Invoices Table */}
      <div id="payment-history" className="card scroll-mt-6">
        <div className="card-header border-b border-gray-200 dark:border-gray-700 pb-4 flex justify-between items-center">
          <h5 className="card-title text-slate-900 dark:text-slate-200 font-bold">
            Organization Payment Records & Invoices ({payments.length})
          </h5>
        </div>
        <div className="p-0">
          {payments.length === 0 ? (
            <div className="text-center p-8 text-xs text-gray-500">
              No previous payment records found for this organization.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-6 py-3 text-left">Plan</th>
                    <th className="px-6 py-3 text-left">Amount</th>
                    <th className="px-6 py-3 text-left">Payment Method</th>
                    <th className="px-6 py-3 text-left">Transaction ID</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Payment Date</th>
                    <th className="px-6 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-xs">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="px-6 py-3 font-semibold text-slate-800 dark:text-slate-200">{p.plan_name}</td>
                      <td className="px-6 py-3 font-bold">
                        {p.currency === "USD" ? `$${p.amount}` : `₹${Number(p.amount).toLocaleString()}`}
                      </td>
                      <td className="px-6 py-3">{p.payment_method || "Razorpay Online"}</td>
                      <td className="px-6 py-3 font-mono text-gray-500 text-[11px]">{p.razorpay_payment_id || "Direct"}</td>
                      <td className="px-6 py-3 text-center">
                        <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold text-[11px]">
                          {p.payment_status}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right text-gray-500">
                        {new Date(p.created_at).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          className="btn btn-sm py-1 px-2.5 rounded text-xs bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-600 hover:text-white transition"
                          onClick={() => setSelectedReceipt(p)}
                        >
                          <i className="mgc_bill_line text-xs"></i> View Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Printable Receipt Modal */}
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

export default SubscriptionPage;
