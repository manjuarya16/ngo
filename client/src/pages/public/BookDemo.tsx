import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API, { API_URL } from "../../config";
import Swal from "sweetalert2";

const BookDemo = () => {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    organization_name: "",
    organization_type: "Trust",
    beneficiary_count: "100 - 500",
    user_count: "1 - 10",
    preferred_date: "",
    preferred_time: "Morning (10 AM - 1 PM)",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");

  // OTP Verification States
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Resend OTP timer effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "email") {
      setOtpVerified(false);
    }
  };

  // Send OTP
  const handleSendOtp = async () => {
    if (!formData.email.trim()) {
      Swal.fire("Email Required", "Please enter your official email address first.", "warning");
      return;
    }
    if (!emailRegex.test(formData.email.trim())) {
      Swal.fire("Invalid Email", "Please enter a valid email address.", "warning");
      return;
    }

    setOtpSending(true);
    try {
      const response = await API.post("/send-otp", { email: formData.email.trim() });
      if (response.data && response.data.success) {
        setOtpSent(true);
        setResendCooldown(60);
        Swal.fire({
          icon: "success",
          title: "Verification Code Dispatched! ✉️",
          text: `A 6-digit verification code has been sent to ${formData.email.trim()}. Please check your inbox.`,
          confirmButtonColor: "#4f46e5",
        });
      }
    } catch (err: any) {
      console.error("Error sending OTP:", err);
      const msg = err.response?.data?.message || err.message || "Failed to send verification code.";
      Swal.fire("Failed to Send OTP", msg, "error");
    } finally {
      setOtpSending(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = async () => {
    if (!otp || otp.trim().length < 4) {
      Swal.fire("Invalid Code", "Please enter the 6-digit code received on your email.", "warning");
      return;
    }

    setOtpVerifying(true);
    try {
      const response = await API.post("/verify-otp", {
        email: formData.email.trim(),
        otp: otp.trim(),
      });
      if (response.data && response.data.success) {
        setOtpVerified(true);
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: "Email Verified Successfully! ✓",
          showConfirmButton: false,
          timer: 3000,
        });
      }
    } catch (err: any) {
      console.error("Error verifying OTP:", err);
      const msg = err.response?.data?.message || err.message || "Invalid or expired verification code.";
      Swal.fire("Verification Failed", msg, "error");
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email || !formData.organization_name) {
      Swal.fire("Missing Information", "Please fill in your name, email, and organization name.", "warning");
      return;
    }

    if (!otpVerified) {
      Swal.fire({
        title: "Email Verification Required",
        text: "Please verify your email address using the one-time code (OTP) before submitting the demo request.",
        icon: "warning",
        confirmButtonColor: "#4f46e5",
      });
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        preferred_date: formData.preferred_date ? formData.preferred_date : null,
      };

      const response = await API.post("/book-demo", payload);
      if (response.data && response.data.success) {
        Swal.fire({
          title: "Demo Request Received! 🎉",
          html: `
            <p class="text-sm text-gray-600 mb-2">
              Thank you, <strong>${formData.full_name}</strong>. We've received your request for <strong>${formData.organization_name}</strong>.
            </p>
            <p class="text-xs text-gray-500">
              Our product team will reach out via email (<strong>${formData.email}</strong>) to confirm your schedule and set up your <strong>10-Day Free Trial</strong>.
            </p>
          `,
          icon: "success",
          confirmButtonColor: "#4f46e5",
        });
        setFormData({
          full_name: "",
          email: "",
          phone: "",
          organization_name: "",
          organization_type: "Trust",
          beneficiary_count: "100 - 500",
          user_count: "1 - 10",
          preferred_date: "",
          preferred_time: "Morning (10 AM - 1 PM)",
          message: "",
        });
        setOtp("");
        setOtpSent(false);
        setOtpVerified(false);
      }
    } catch (err: any) {
      console.error("Error submitting demo request:", err);
      const errMsg = err.response?.data?.message || err.message || "Failed to submit demo request. Please try again.";
      Swal.fire("Submission Failed", errMsg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex flex-col justify-between">
      {/* Navbar */}
      <header className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white font-black text-xl shadow-md">
              N
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100">
              NGO Management Suite
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/auth/login" className="text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-primary transition">
              Sign In
            </Link>
            <Link to="/start-trial" className="btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded-lg font-bold transition shadow-sm flex items-center gap-1.5">
              <span>⚡ Start Free Trial</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="py-12 bg-gradient-to-b from-primary/5 via-transparent to-transparent text-center px-4">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 py-1 px-3.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 mb-4 border border-amber-300/40">
            <span>⚡ Want to skip the demo and test right away?</span>
            <Link to="/start-trial" className="underline font-black text-indigo-700 dark:text-indigo-300 hover:text-indigo-900">
              Start 14-Day Free Trial &rarr;
            </Link>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
            See NGO Management in Action
          </h1>
          <p className="mt-4 text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
            Schedule a personalized walkthrough with our product specialists or <Link to="/start-trial" className="text-primary font-bold underline">create your free trial workspace in 30 seconds</Link>.
          </p>
        </div>
      </section>

      {/* Main Content: Form + Pricing Cards */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-16">
        {/* Booking Form Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-gray-200/80 dark:border-gray-700 overflow-hidden max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-primary to-indigo-600 p-6 text-white flex justify-between items-center">
            <div>
              <h3 className="text-xl font-bold">Request a Live Demonstration</h3>
              <p className="text-xs text-primary-100 mt-1">Fill out the details below and we will prepare a customized demonstration for your organization.</p>
            </div>
            <i className="mgc_calendar_line text-4xl opacity-40"></i>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Your Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="full_name"
                  required
                  className="form-input w-full text-sm"
                  placeholder="e.g. Ramesh Kumar"
                  value={formData.full_name}
                  onChange={handleChange}
                />
              </div>

              {/* Official Email + OTP Verification */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                    Official Email Address <span className="text-red-500">*</span>
                  </label>
                  {otpVerified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-300">
                      <i className="mgc_check_circle_fill"></i> Verified
                    </span>
                  ) : (
                    <span className="text-xs text-amber-600 font-medium">Verification required</span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    name="email"
                    required
                    disabled={otpVerified}
                    className="form-input flex-1 text-sm rounded-xl"
                    placeholder="e.g. ramesh@hopefoundation.org"
                    value={formData.email}
                    onChange={handleChange}
                  />
                  {!otpVerified && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={otpSending || resendCooldown > 0}
                      className="btn bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-4 py-2.5 rounded-xl font-bold transition shrink-0 disabled:opacity-50 flex items-center justify-center gap-1.5"
                    >
                      {otpSending ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : resendCooldown > 0 ? (
                        <span>Resend in {resendCooldown}s</span>
                      ) : (
                        <span>{otpSent ? "Resend OTP" : "Send OTP"}</span>
                      )}
                    </button>
                  )}
                </div>

                {/* OTP Verification Input Box (shown if OTP sent & not yet verified) */}
                {otpSent && !otpVerified && (
                  <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800 space-y-2 mt-2">
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Enter 6-Digit OTP Code sent to your email:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="123456"
                        className="form-input w-36 text-center font-mono tracking-widest text-base font-bold rounded-xl"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpVerifying || otp.length < 4}
                        className="btn bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded-xl font-bold transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {otpVerifying ? (
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <>
                            <i className="mgc_check_line"></i>
                            <span>Verify OTP</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Phone / WhatsApp Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  className="form-input w-full text-sm"
                  placeholder="e.g. +91 98765 43210"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              {/* Organization Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Organization / NGO Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="organization_name"
                  required
                  className="form-input w-full text-sm"
                  placeholder="e.g. Hope Child Welfare Foundation"
                  value={formData.organization_name}
                  onChange={handleChange}
                />
              </div>

              {/* Organization Type */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Organization Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="organization_type"
                  className="form-select w-full text-sm"
                  value={formData.organization_type}
                  onChange={handleChange}
                  required
                >
                  <option value="Trust">Trust</option>
                  <option value="Society">Society</option>
                  <option value="Section 8 Company">Section 8 Company</option>
                  <option value="NGO">NGO</option>
                  <option value="Foundation">Foundation</option>
                  <option value="Association">Association</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Scale / Users */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Staff / Users Scale
                </label>
                <select
                  name="user_count"
                  className="form-select w-full text-sm"
                  value={formData.user_count}
                  onChange={handleChange}
                >
                  <option value="1 - 10">1 - 10 Users (Starter)</option>
                  <option value="11 - 50">11 - 50 Users (Professional)</option>
                  <option value="50+">50+ Users (Enterprise)</option>
                </select>
              </div>

              {/* Preferred Date */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Preferred Demo Date
                </label>
                <input
                  type="date"
                  name="preferred_date"
                  className="form-input w-full text-sm"
                  value={formData.preferred_date}
                  onChange={handleChange}
                />
              </div>

              {/* Preferred Time */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Preferred Time Slot
                </label>
                <select
                  name="preferred_time"
                  className="form-select w-full text-sm"
                  value={formData.preferred_time}
                  onChange={handleChange}
                >
                  <option value="Morning (10 AM - 1 PM)">Morning (10 AM - 1 PM)</option>
                  <option value="Afternoon (2 PM - 5 PM)">Afternoon (2 PM - 5 PM)</option>
                  <option value="Evening (5 PM - 7 PM)">Evening (5 PM - 7 PM)</option>
                </select>
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                Key Requirements / Modules of Interest
              </label>
              <textarea
                name="message"
                rows={3}
                className="form-input w-full text-sm"
                placeholder="Tell us about your programs, beneficiary management needs, stock/asset tracking, or donation workflows..."
                value={formData.message}
                onChange={handleChange}
              ></textarea>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <i className="mgc_shield_check_line text-emerald-500 text-base"></i>
                <span>Your details are secure. Free 10-day trial automatically provisioned.</span>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-8 py-3 bg-primary hover:bg-primary-600 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>}
                <span>Schedule Demo & Get 10-Day Trial →</span>
              </button>
            </div>
          </form>
        </div>

        {/* Pricing Packages Showcase */}
        <div>
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              Simple, Transparent Pricing Plans
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              Start with our 10-day free trial. Upgrade anytime to unlock advanced features.
            </p>

            <div className="inline-flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl mt-6 border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  currency === "INR"
                    ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
                onClick={() => setCurrency("INR")}
              >
                INR (₹)
              </button>
              <button
                type="button"
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  currency === "USD"
                    ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
                onClick={() => setCurrency("USD")}
              >
                USD ($)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-6xl mx-auto">
            {/* Starter Plan */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col justify-between hover:shadow-lg transition">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Starter</h3>
                <p className="text-sm text-gray-500 mt-1 mb-6">For smaller NGOs</p>
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">
                      {currency === "USD" ? "$149" : "₹9,999"}
                    </span>
                    <span className="text-sm text-gray-500">/Year</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                    Core records and reporting for a single-branch organisation getting started.
                  </p>
                </div>

                <ul className="space-y-3 border-t border-gray-100 dark:border-gray-700 pt-6">
                  {[
                    "Up to 10 users",
                    "Single branch",
                    "Beneficiary & donor management",
                    "Project management",
                    "Standard reports",
                    "Email support",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center text-xs text-gray-700 dark:text-gray-300 gap-2.5">
                      <i className="mgc_check_line text-amber-500 text-base"></i>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 200, behavior: "smooth" })}
                  className="w-full py-3 rounded-2xl border border-gray-300 dark:border-gray-600 text-slate-800 dark:text-slate-200 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                >
                  Book a Demo →
                </button>
              </div>
            </div>

            {/* Professional Plan (Most Popular) */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border-2 border-amber-400 shadow-xl flex flex-col justify-between relative ring-4 ring-amber-400/10">
              <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[11px] font-bold uppercase tracking-wider py-1 px-4 rounded-full flex items-center gap-1 shadow-md">
                ★ Most Popular
              </div>

              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Professional</h3>
                <p className="text-sm text-gray-500 mt-1 mb-6">For growing NGOs</p>
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">
                      {currency === "USD" ? "$299" : "₹19,999"}
                    </span>
                    <span className="text-sm text-gray-500">/Year</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                    The full operational stack for organisations running multiple programmes.
                  </p>
                </div>

                <ul className="space-y-3 border-t border-gray-100 dark:border-gray-700 pt-6">
                  {[
                    "Up to 50 users",
                    "Up to 5 branches",
                    "All Starter modules",
                    "Volunteer, stock & asset management",
                    "Role-based access control",
                    "Advanced dashboards & analytics",
                    "Priority support",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center text-xs text-gray-700 dark:text-gray-300 gap-2.5">
                      <i className="mgc_check_line text-amber-500 text-base"></i>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 200, behavior: "smooth" })}
                  className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow-md transition"
                >
                  Book a Demo →
                </button>
              </div>
            </div>

            {/* Enterprise Plan */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col justify-between hover:shadow-lg transition">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Enterprise</h3>
                <p className="text-sm text-gray-500 mt-1 mb-6">For large & multi-branch NGOs</p>
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-slate-900 dark:text-slate-100">Custom</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                    Governance, scale and control for federated and multi-state organisations.
                  </p>
                </div>

                <ul className="space-y-3 border-t border-gray-100 dark:border-gray-700 pt-6">
                  {[
                    "Unlimited users",
                    "Unlimited branches",
                    "All 20+ modules",
                    "Custom workflows & reports",
                    "Data migration & onboarding",
                    "Dedicated success manager",
                    "SLA-backed support",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center text-xs text-gray-700 dark:text-gray-300 gap-2.5">
                      <i className="mgc_check_line text-amber-500 text-base"></i>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-6">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 200, behavior: "smooth" })}
                  className="w-full py-3 rounded-2xl border border-gray-300 dark:border-gray-600 text-slate-800 dark:text-slate-200 font-bold text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                >
                  Talk to Our Team →
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-slate-900 py-8 text-center text-xs text-gray-500">
        <p>© {new Date().getFullYear()} NGO Management System. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default BookDemo;
