import React, { useState, useEffect } from "react";
import { PageBreadcrumb } from "../../components";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";

const SuperAdminSMTPConfiguration = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    host: "",
    port: 587,
    username: "",
    password: "",
    from_name: "",
    from_email: "",
    secure: false,
    enable_email_delivery: false,
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await adminApi.get("/admin/smtp");
      if (res.data?.success && res.data.data) {
        const { id, created_at, updated_at, ...settings } = res.data.data;
        setFormData({
          host: settings.host || "",
          port: settings.port || 587,
          username: settings.username || "",
          password: settings.password || "",
          from_name: settings.from_name || "",
          from_email: settings.from_email || "",
          secure: !!settings.secure,
          enable_email_delivery: !!settings.enable_email_delivery,
        });
      }
    } catch (error) {
      console.error("Failed to fetch SMTP settings", error);
      Swal.fire("Error", "Failed to load SMTP settings", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "number" ? parseInt(value) || 0 : value,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await adminApi.put("/admin/smtp", formData);
      if (res.data?.success) {
        Swal.fire({
          title: "Saved Successfully!",
          text: "Global SMTP mail server settings have been updated.",
          icon: "success",
          timer: 2000,
        });
      } else {
        Swal.fire("Error", "Failed to save SMTP settings", "error");
      }
    } catch (error: any) {
      console.error("Error saving SMTP settings", error);
      Swal.fire("Error", error.response?.data?.message || "Failed to update SMTP settings", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageBreadcrumb
        title="SMTP Configuration"
        name="SMTP Configuration"
        breadCrumbItems={["Super Admin", "SMTP Configuration"]}
      />

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h4 className="text-slate-900 dark:text-slate-200 text-xl font-semibold">
            Global SMTP Mail Server Setup
          </h4>
          <p className="text-sm text-gray-500 mt-1">
            Configure the outbound SMTP credentials used to deliver automated welcome emails, free trial confirmations, and reports.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center p-16 card">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="max-w-3xl">
          <form onSubmit={handleSave} className="card p-6 space-y-6">
            <div className="border-b border-gray-200 dark:border-gray-700 pb-4">
              <h5 className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <i className="mgc_mail_send_line text-primary text-lg"></i> Outbound Server Credentials
              </h5>
              <p className="text-xs text-gray-500 mt-1">
                Configure your mail delivery provider (e.g. Gmail App Password, AWS SES, SendGrid, Mailgun).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  SMTP Host Server
                </label>
                <input
                  type="text"
                  name="host"
                  value={formData.host}
                  onChange={handleChange}
                  placeholder="e.g. smtp.gmail.com"
                  className="form-input text-sm w-full font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  SMTP Port
                </label>
                <input
                  type="number"
                  name="port"
                  value={formData.port}
                  onChange={handleChange}
                  placeholder="587 or 465"
                  className="form-input text-sm w-full font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Username / Account Email
                </label>
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="e.g. notifications@domain.com"
                  className="form-input text-sm w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  Password / App Key
                </label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••••••••••"
                  className="form-input text-sm w-full font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  From Display Name
                </label>
                <input
                  type="text"
                  name="from_name"
                  value={formData.from_name}
                  onChange={handleChange}
                  placeholder="e.g. NGO Management Platform"
                  className="form-input text-sm w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                  From Email Address
                </label>
                <input
                  type="email"
                  name="from_email"
                  value={formData.from_email}
                  onChange={handleChange}
                  placeholder="e.g. noreply@domain.com"
                  className="form-input text-sm w-full"
                />
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl space-y-3 border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Use SSL / TLS (Secure Connection)
                  </span>
                  <p className="text-xs text-gray-500">
                    Enable for port 465 (Direct SSL). Keep unchecked for port 587 (STARTTLS).
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="secure"
                    checked={formData.secure}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>

              <hr className="border-gray-200 dark:border-gray-700" />

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Enable Live Email Delivery
                  </span>
                  <p className="text-xs text-gray-500">
                    When enabled, the platform will dispatch real outbound emails on trial activations and user events.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="enable_email_delivery"
                    checked={formData.enable_email_delivery}
                    onChange={handleChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn bg-primary text-white text-sm px-6 py-2.5 rounded-lg font-bold shadow-md hover:bg-primary-600 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <i className="mgc_loading_line animate-spin text-base"></i> Saving...
                  </>
                ) : (
                  <>
                    <i className="mgc_check_line text-base"></i> Save SMTP Settings
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

export default SuperAdminSMTPConfiguration;
