import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import API from "../../config";
import Swal from "sweetalert2";

const StartTrial = () => {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"basic" | "admin" | "legal" | "contact">("basic");

  // Basic Info Fields
  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [ngoType, setNgoType] = useState("NGO");
  const [ngoObjective, setNgoObjective] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  // Admin & OTP Fields
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP Verification States
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Legal & Registration Fields
  const [registrationNo, setRegistrationNo] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [dateOfEstablishment, setDateOfEstablishment] = useState("");
  const [registeredUnderAct, setRegisteredUnderAct] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [socialMediaLinks, setSocialMediaLinks] = useState("");

  // Leadership & Contact Fields
  const [orgEmail, setOrgEmail] = useState("");
  const [orgPhone, setOrgPhone] = useState("");
  const [ceoName, setCeoName] = useState("");
  const [ceoContact, setCeoContact] = useState("");
  const [chairpersonName, setChairpersonName] = useState("");
  const [chairpersonContact, setChairpersonContact] = useState("");

  // Terms & Submission States
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [successData, setSuccessData] = useState<{
    organization_id: number;
    organization_name: string;
    slug: string;
    admin_name: string;
    admin_email: string;
    trial_expiry: string;
    trial_days: number;
    login_url: string;
    subscription_url: string;
  } | null>(null);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
  const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  // Slug generator helper
  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  };

  const handleOrgNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setOrgName(name);
    if (!slugManuallyEdited) {
      setOrgSlug(generateSlug(name));
    }
    clearError("orgName");
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSlugManuallyEdited(true);
    setOrgSlug(generateSlug(e.target.value));
    clearError("orgSlug");
  };

  const clearError = (field: string) => {
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  // Resend OTP timer effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Send OTP
  const handleSendOtp = async () => {
    if (!adminEmail.trim()) {
      setFormErrors((prev) => ({ ...prev, adminEmail: "Admin email is required to send verification code." }));
      return;
    }
    if (!emailRegex.test(adminEmail.trim())) {
      setFormErrors((prev) => ({ ...prev, adminEmail: "Please enter a valid email address." }));
      return;
    }

    clearError("adminEmail");
    setOtpSending(true);
    try {
      const response = await API.post("/send-otp", { email: adminEmail.trim() });
      if (response.data && response.data.success) {
        setOtpSent(true);
        setResendCooldown(60);
        Swal.fire({
          icon: "success",
          title: "Verification Code Dispatched! ✉️",
          text: `A 6-digit OTP code has been sent to ${adminEmail.trim()}. Please check your inbox.`,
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
        email: adminEmail.trim(),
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

  // Validate entire form
  const validateForm = (): boolean => {
    const errs: Record<string, string> = {};

    // 1. Basic Info
    if (!orgName.trim()) {
      errs.orgName = "Organization name is required.";
    } else if (orgName.trim().length < 2) {
      errs.orgName = "Organization name must be at least 2 characters.";
    }

    if (orgSlug.trim()) {
      if (!slugRegex.test(orgSlug.trim())) {
        errs.orgSlug = "Slug must contain only lowercase letters, numbers, and hyphens.";
      }
    }

    if (!ngoType) {
      errs.ngoType = "Organization type is required.";
    }

    // 2. Admin Info
    if (!adminName.trim()) {
      errs.adminName = "Admin full name is required.";
    }
    if (!adminEmail.trim()) {
      errs.adminEmail = "Admin email is required.";
    } else if (!emailRegex.test(adminEmail.trim())) {
      errs.adminEmail = "Please enter a valid email address.";
    }
    if (!adminPassword) {
      errs.adminPassword = "Password is required.";
    } else if (adminPassword.length < 6) {
      errs.adminPassword = "Password must be at least 6 characters.";
    }
    if (adminPassword !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }

    // 3. Contact & URLs
    if (orgEmail.trim() && !emailRegex.test(orgEmail.trim())) {
      errs.orgEmail = "Invalid organization email format.";
    }
    if (orgPhone.trim() && !phoneRegex.test(orgPhone.trim())) {
      errs.orgPhone = "Invalid organization phone number.";
    }
    if (websiteUrl.trim()) {
      try {
        const urlToCheck = websiteUrl.startsWith("http") ? websiteUrl : `https://${websiteUrl}`;
        new URL(urlToCheck);
      } catch (_) {
        errs.websiteUrl = "Please enter a valid website URL.";
      }
    }

    if (adminPhone.trim() && !phoneRegex.test(adminPhone.trim())) {
      errs.adminPhone = "Invalid admin mobile number.";
    }
    if (ceoContact.trim() && !phoneRegex.test(ceoContact.trim())) {
      errs.ceoContact = "Invalid CEO phone number.";
    }
    if (chairpersonContact.trim() && !phoneRegex.test(chairpersonContact.trim())) {
      errs.chairpersonContact = "Invalid Chairperson phone number.";
    }

    setFormErrors(errs);
    if (Object.keys(errs).length > 0) {
      if (errs.orgName || errs.orgSlug || errs.ngoType) {
        setActiveTab("basic");
      } else if (errs.adminName || errs.adminEmail || errs.adminPhone || errs.adminPassword || errs.confirmPassword) {
        setActiveTab("admin");
      } else if (errs.websiteUrl) {
        setActiveTab("legal");
      } else if (errs.orgEmail || errs.orgPhone || errs.ceoContact || errs.chairpersonContact) {
        setActiveTab("contact");
      }
      return false;
    }

    return true;
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      Swal.fire("Missing Information", "Please fix the highlighted fields in the form tabs.", "warning");
      return;
    }

    // Enforce OTP email verification if not yet verified
    if (!otpVerified) {
      setActiveTab("admin");
      Swal.fire({
        title: "Email Verification Required",
        text: `Please verify your email (${adminEmail.trim()}) with the 6-digit OTP code before creating your trial workspace.`,
        icon: "warning",
        confirmButtonColor: "#4f46e5",
        confirmButtonText: "Verify Email Now",
      });
      if (!otpSent) {
        handleSendOtp();
      }
      return;
    }

    if (!agreeTerms) {
      Swal.fire("Terms Required", "Please agree to the Terms of Service to start your trial.", "warning");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        organization_name: orgName.trim(),
        name: orgName.trim(),
        custom_slug: orgSlug.trim() || undefined,
        slug: orgSlug.trim() || undefined,
        organization_type: ngoType,
        ngo_type: ngoType,
        ngo_objective: ngoObjective.trim() || null,
        registration_no: registrationNo.trim() || null,
        registration_date: registrationDate || null,
        date_of_establishment: dateOfEstablishment || null,
        registered_under_act: registeredUnderAct.trim() || null,
        website_url: websiteUrl.trim() || null,
        social_media_links: socialMediaLinks.trim() || null,
        org_email: orgEmail.trim() || adminEmail.trim() || null,
        org_phone: orgPhone.trim() || null,
        ceo_name: ceoName.trim() || null,
        ceo_contact: ceoContact.trim() || null,
        chairperson_name: chairpersonName.trim() || null,
        chairperson_contact: chairpersonContact.trim() || null,
        admin_name: adminName.trim(),
        admin_email: adminEmail.trim(),
        admin_password: adminPassword,
        phone: adminPhone.trim() || null,
        trial_days: 14,
        otp: otp.trim() || undefined,
      };

      const response = await API.post("/start-trial", payload);

      if (response.data && response.data.success) {
        const data = response.data.data;
        setSuccessData(data);
        window.scrollTo({ top: 0, behavior: "smooth" });

        Swal.fire({
          title: "Trial Workspace Ready! 🎉",
          text: `Your 14-Day Free Trial for ${data.organization_name} has been provisioned.`,
          icon: "success",
          confirmButtonColor: "#4f46e5",
          confirmButtonText: "View Workspace Details",
        });
      }
    } catch (err: any) {
      console.error("Error provisioning trial organization:", err);
      const msg = err.response?.data?.message || err.message || "Failed to create trial organization. Please try again.";
      Swal.fire("Registration Error", msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: "success",
      title: `${label} copied to clipboard!`,
      showConfirmButton: false,
      timer: 2000,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 flex flex-col justify-between">
      {/* ─── Top Navbar ────────────────────────────────────────── */}
      <header className="bg-white/85 dark:bg-slate-800/85 backdrop-blur-md border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-primary flex items-center justify-center text-white font-black text-xl shadow-md">
              N
            </div>
            <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100">
              NGO Management Suite
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/book-demo"
              className="text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-primary transition px-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Book a Demo
            </Link>
            <Link
              to="/auth/login"
              className="text-xs sm:text-sm font-semibold text-primary hover:text-indigo-700 transition px-3 py-1.5"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* ─── Main Content ──────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        {/* Success Confirmation Card */}
        {successData ? (
          <div className="max-w-3xl mx-auto bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-emerald-200 dark:border-emerald-800/60 overflow-hidden animate-fade-in">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 p-8 text-white text-center relative overflow-hidden">
              <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-4 shadow-lg border border-white/30">
                <i className="mgc_check_circle_fill text-4xl text-white"></i>
              </div>
              <span className="inline-block py-1 px-3.5 rounded-full text-xs font-black uppercase tracking-widest bg-emerald-950/40 text-emerald-200 mb-2 border border-emerald-300/30">
                ⚡ 14-Day Full Access Active
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Your Organization Workspace is Ready!
              </h2>
              <p className="text-emerald-100 text-sm mt-2 max-w-lg mx-auto">
                We’ve provisioned your dedicated tenant subdomain, database namespace, and administrator account.
              </p>
            </div>

            {/* Content Details */}
            <div className="p-6 sm:p-8 space-y-6">
              {/* Workspace Credentials Box */}
              <div className="bg-slate-50 dark:bg-slate-900/80 rounded-2xl p-5 border border-gray-200 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Organization Name
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {successData.organization_name}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 dark:border-gray-700 pb-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
                      Subdomain Login URL
                    </span>
                    <a
                      href={successData.login_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-primary font-bold text-sm underline break-all hover:text-indigo-600 inline-block mt-0.5"
                    >
                      {successData.login_url} <i className="mgc_external_link_line text-xs"></i>
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(successData.login_url, "Login URL")}
                    className="btn bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 text-xs py-1.5 px-3 rounded-lg shrink-0 flex items-center gap-1.5 self-start sm:self-center"
                  >
                    <i className="mgc_copy_2_line"></i> Copy URL
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-gray-200 dark:border-gray-700 pb-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
                      Admin Email
                    </span>
                    <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {successData.admin_email}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 block">
                      Trial Expiry Date
                    </span>
                    <span className="font-semibold text-sm text-amber-600 dark:text-amber-400">
                      {new Date(successData.trial_expiry).toLocaleDateString(undefined, {
                        weekday: "short",
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })} (14 Days)
                    </span>
                  </div>
                </div>

                {/* Email Notice */}
                <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/50 rounded-xl p-3.5 flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200">
                  <i className="mgc_mail_send_line text-indigo-600 dark:text-indigo-400 text-lg mt-0.5 shrink-0"></i>
                  <div>
                    We have dispatched a welcome email to <strong>{successData.admin_email}</strong> with your login link and trial summary.
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={successData.login_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn flex-1 bg-primary hover:bg-primary-600 text-white font-bold py-3 px-6 rounded-xl shadow-lg hover:shadow-indigo-500/25 transition flex items-center justify-center gap-2 text-sm"
                >
                  <span>Launch Workspace & Log In</span>
                  <i className="mgc_arrow_right_line text-base"></i>
                </a>

                <a
                  href={successData.subscription_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border border-gray-300 dark:border-gray-600 font-semibold py-3 px-5 rounded-xl transition flex items-center justify-center gap-2 text-sm"
                >
                  <i className="mgc_vip_crown_line text-amber-500"></i>
                  <span>View Subscription / Upgrade</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          /* ─── Centered Trial Registration Form ─────────────────── */
          <div className="max-w-3xl mx-auto">
            <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-gray-200/80 dark:border-gray-700 overflow-hidden">
                {/* Form Header */}
                <div className="bg-gradient-to-r from-primary via-indigo-600 to-indigo-700 p-6 text-white">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-indigo-200">
                        14-Day Free Evaluation
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black mt-0.5">
                        Register Organization Workspace
                      </h2>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl font-bold border border-white/20">
                      🏢
                    </div>
                  </div>
                </div>

                {/* Tabs Navigation */}
                <div className="p-3 bg-slate-100/70 dark:bg-slate-900/60 border-b border-gray-200 dark:border-gray-700 flex flex-wrap sm:flex-nowrap gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab("basic")}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      activeTab === "basic"
                        ? "bg-primary text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-slate-800"
                    }`}
                  >
                    <i className="mgc_building_2_line text-sm"></i>
                    <span>1. Basic Info</span>
                    {(formErrors.orgName || formErrors.orgSlug || formErrors.ngoType) && (
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("admin")}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      activeTab === "admin"
                        ? "bg-primary text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-slate-800"
                    }`}
                  >
                    <i className="mgc_user_check_line text-sm"></i>
                    <span>2. Admin & OTP</span>
                    {otpVerified ? (
                      <span className="text-emerald-400 font-black text-xs">✓</span>
                    ) : (formErrors.adminName || formErrors.adminEmail || formErrors.adminPassword) ? (
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                    ) : null}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("legal")}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      activeTab === "legal"
                        ? "bg-primary text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-slate-800"
                    }`}
                  >
                    <i className="mgc_document_2_line text-sm"></i>
                    <span>3. Legal & Web</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("contact")}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                      activeTab === "contact"
                        ? "bg-primary text-white shadow-sm"
                        : "text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-slate-800"
                    }`}
                  >
                    <i className="mgc_phone_line text-sm"></i>
                    <span>4. Leadership</span>
                  </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6" noValidate>
                  {/* ─── Tab 1: Basic Info ─────────────────────────────────── */}
                  {activeTab === "basic" && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          Organization Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          className={`form-input w-full text-sm rounded-xl ${formErrors.orgName ? "border-red-500" : ""}`}
                          placeholder="e.g. Care & Hope Foundation"
                          value={orgName}
                          onChange={handleOrgNameChange}
                        />
                        {formErrors.orgName && (
                          <p className="text-xs text-red-500 mt-1">{formErrors.orgName}</p>
                        )}
                      </div>

                      {/* Custom Subdomain */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                            Custom Subdomain <span className="text-red-500">*</span>
                          </label>
                          {orgName && (
                            <button
                              type="button"
                              onClick={() => {
                                setSlugManuallyEdited(false);
                                setOrgSlug(generateSlug(orgName));
                                clearError("orgSlug");
                              }}
                              className="text-xs font-semibold text-primary hover:underline"
                            >
                              Auto-generate
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          required
                          className={`form-input w-full text-sm rounded-xl font-mono ${formErrors.orgSlug ? "border-red-500" : ""}`}
                          placeholder="e.g. care-hope-foundation"
                          value={orgSlug}
                          onChange={handleSlugChange}
                        />
                        {formErrors.orgSlug && (
                          <p className="text-xs text-red-500 mt-1">{formErrors.orgSlug}</p>
                        )}
                      </div>

                      {/* NGO Type */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          Organization Type <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="form-select w-full text-sm rounded-xl"
                          value={ngoType}
                          onChange={(e) => setNgoType(e.target.value)}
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

                      {/* Objective */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          NGO Objective / Mission Statement
                        </label>
                        <textarea
                          rows={3}
                          className="form-input w-full text-sm rounded-xl leading-relaxed"
                          placeholder="Brief summary of your NGO’s mission and core programs..."
                          value={ngoObjective}
                          onChange={(e) => setNgoObjective(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {/* ─── Tab 2: Admin & OTP Verification ───────────────────── */}
                  {activeTab === "admin" && (
                    <div className="space-y-5">
                      {/* Admin Full Name */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          Primary Admin Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          className={`form-input w-full text-sm rounded-xl ${formErrors.adminName ? "border-red-500" : ""}`}
                          placeholder="e.g. Ramesh Kumar"
                          value={adminName}
                          onChange={(e) => {
                            setAdminName(e.target.value);
                            clearError("adminName");
                          }}
                        />
                        {formErrors.adminName && (
                          <p className="text-xs text-red-500 mt-1">{formErrors.adminName}</p>
                        )}
                      </div>

                      {/* Admin Email + OTP Suite */}
                      <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-3">
                        <div className="flex justify-between items-center">
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                            Admin Official Email <span className="text-red-500">*</span>
                          </label>
                          {otpVerified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-300">
                              <i className="mgc_check_circle_fill"></i> Verified
                            </span>
                          ) : (
                            <span className="text-xs text-amber-600 font-medium">Verification required</span>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="email"
                            required
                            disabled={otpVerified}
                            className={`form-input flex-1 text-sm rounded-xl ${formErrors.adminEmail ? "border-red-500" : ""}`}
                            placeholder="admin@yourngo.org"
                            value={adminEmail}
                            onChange={(e) => {
                              setAdminEmail(e.target.value);
                              clearError("adminEmail");
                              setOtpVerified(false);
                            }}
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
                        {formErrors.adminEmail && (
                          <p className="text-xs text-red-500">{formErrors.adminEmail}</p>
                        )}

                        {/* OTP Verification Input Box (shown if OTP sent & not yet verified) */}
                        {otpSent && !otpVerified && (
                          <div className="pt-2 border-t border-gray-200 dark:border-gray-700 space-y-2">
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

                      {/* Admin Phone */}
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          Admin Mobile / WhatsApp
                        </label>
                        <input
                          type="tel"
                          className="form-input w-full text-sm rounded-xl"
                          placeholder="+91 98765 43210"
                          value={adminPhone}
                          onChange={(e) => setAdminPhone(e.target.value)}
                        />
                      </div>

                      {/* Passwords */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                              Password <span className="text-red-500">*</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="text-[11px] text-primary hover:underline"
                            >
                              {showPassword ? "Hide" : "Show"}
                            </button>
                          </div>
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            className={`form-input w-full text-sm rounded-xl ${formErrors.adminPassword ? "border-red-500" : ""}`}
                            placeholder="Min 6 characters"
                            value={adminPassword}
                            onChange={(e) => {
                              setAdminPassword(e.target.value);
                              clearError("adminPassword");
                            }}
                          />
                          {formErrors.adminPassword && (
                            <p className="text-xs text-red-500 mt-1">{formErrors.adminPassword}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Confirm Password <span className="text-red-500">*</span>
                          </label>
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            className={`form-input w-full text-sm rounded-xl ${formErrors.confirmPassword ? "border-red-500" : ""}`}
                            placeholder="Re-enter password"
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              clearError("confirmPassword");
                            }}
                          />
                          {formErrors.confirmPassword && (
                            <p className="text-xs text-red-500 mt-1">{formErrors.confirmPassword}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ─── Tab 3: Legal & Registration ──────────────────────── */}
                  {activeTab === "legal" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Registration Number
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="e.g. REG-2024-98432"
                            value={registrationNo}
                            onChange={(e) => setRegistrationNo(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Registration Date
                          </label>
                          <input
                            type="date"
                            className="form-input w-full text-sm rounded-xl"
                            value={registrationDate}
                            onChange={(e) => setRegistrationDate(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Date of Establishment
                          </label>
                          <input
                            type="date"
                            className="form-input w-full text-sm rounded-xl"
                            value={dateOfEstablishment}
                            onChange={(e) => setDateOfEstablishment(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Registered Under Act
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="e.g. Indian Trusts Act / Societies Act"
                            value={registeredUnderAct}
                            onChange={(e) => setRegisteredUnderAct(e.target.value)}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          Official Website URL
                        </label>
                        <input
                          type="url"
                          className={`form-input w-full text-sm rounded-xl ${formErrors.websiteUrl ? "border-red-500" : ""}`}
                          placeholder="https://www.yourngo.org"
                          value={websiteUrl}
                          onChange={(e) => {
                            setWebsiteUrl(e.target.value);
                            clearError("websiteUrl");
                          }}
                        />
                        {formErrors.websiteUrl && (
                          <p className="text-xs text-red-500 mt-1">{formErrors.websiteUrl}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                          Social Media Profiles
                        </label>
                        <input
                          type="text"
                          className="form-input w-full text-sm rounded-xl"
                          placeholder="Facebook, LinkedIn, Instagram links..."
                          value={socialMediaLinks}
                          onChange={(e) => setSocialMediaLinks(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {/* ─── Tab 4: Leadership & Contact Info ──────────────────── */}
                  {activeTab === "contact" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Organization Public Email
                          </label>
                          <input
                            type="email"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="info@yourngo.org"
                            value={orgEmail}
                            onChange={(e) => setOrgEmail(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Organization Public Phone
                          </label>
                          <input
                            type="tel"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="+91 22 2345 6789"
                            value={orgPhone}
                            onChange={(e) => setOrgPhone(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            CEO / President Name
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="e.g. Dr. Anil Sharma"
                            value={ceoName}
                            onChange={(e) => setCeoName(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            CEO / President Contact
                          </label>
                          <input
                            type="tel"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="+91 98200 12345"
                            value={ceoContact}
                            onChange={(e) => setCeoContact(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Chairperson / Managing Trustee
                          </label>
                          <input
                            type="text"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="e.g. Sunita Mehta"
                            value={chairpersonName}
                            onChange={(e) => setChairpersonName(e.target.value)}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                            Chairperson Contact
                          </label>
                          <input
                            type="tel"
                            className="form-input w-full text-sm rounded-xl"
                            placeholder="+91 98210 67890"
                            value={chairpersonContact}
                            onChange={(e) => setChairpersonContact(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ─── Bottom Navigation & Submit Bar ───────────────────── */}
                  <div className="pt-4 border-t border-gray-200 dark:border-gray-700 space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex gap-2">
                        {activeTab !== "basic" && (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeTab === "contact") setActiveTab("legal");
                              else if (activeTab === "legal") setActiveTab("admin");
                              else if (activeTab === "admin") setActiveTab("basic");
                            }}
                            className="btn bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 text-gray-700 dark:text-gray-200 text-xs px-3 py-2 rounded-xl font-semibold"
                          >
                            &larr; Previous
                          </button>
                        )}
                        {activeTab !== "contact" && (
                          <button
                            type="button"
                            onClick={() => {
                              if (activeTab === "basic") setActiveTab("admin");
                              else if (activeTab === "admin") setActiveTab("legal");
                              else if (activeTab === "legal") setActiveTab("contact");
                            }}
                            className="btn bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-primary text-xs px-3.5 py-2 rounded-xl font-bold"
                          >
                            Next Step &rarr;
                          </button>
                        )}
                      </div>

                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {otpVerified ? (
                          <span className="text-emerald-600 font-bold flex items-center gap-1">
                            <i className="mgc_check_circle_fill"></i> Email Verified
                          </span>
                        ) : (
                          <span>Email verification required</span>
                        )}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer pt-2">
                      <input
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={(e) => setAgreeTerms(e.target.checked)}
                        className="form-checkbox rounded text-primary mt-0.5 shrink-0"
                      />
                      <span className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                        I agree to the <strong>Terms of Service</strong> and <strong>Privacy Policy</strong>. I understand this 14-day trial provides full platform access with zero obligation.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={loading}
                      className="btn w-full bg-primary hover:bg-primary-600 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg hover:shadow-indigo-500/30 transition flex items-center justify-center gap-2 text-base disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Provisioning 14-Day Free Trial Workspace...</span>
                        </>
                      ) : (
                        <>
                          <span>Start 14-Day Free Trial</span>
                          <i className="mgc_arrow_right_line text-lg"></i>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
        )}
      </main>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-gray-700 py-6 text-center text-xs text-gray-500 dark:text-gray-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} NGO Management Suite. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link to="/book-demo" className="hover:text-primary transition">Book Demo</Link>
            <span>•</span>
            <Link to="/start-trial" className="hover:text-primary transition">Free Trial</Link>
            <span>•</span>
            <Link to="/auth/login" className="hover:text-primary transition">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default StartTrial;