import React from "react";
import { PageBreadcrumb } from "../../components";
import { useNavigate } from "react-router-dom";

const SuperAdminEmailConfiguration = () => {
  const navigate = useNavigate();

  return (
    <>
      <PageBreadcrumb
        title="Email Settings"
        name="Email Settings"
        breadCrumbItems={["Super Admin", "Email Settings"]}
      />

      <div className="mb-6">
        <h4 className="text-slate-900 dark:text-slate-200 text-xl font-semibold">
          Super Admin Email Configuration Hub
        </h4>
        <p className="text-sm text-gray-500 mt-1">
          Manage platform-wide outbound mail server connections and automated notification templates.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        {/* SMTP Configuration Card */}
        <div
          onClick={() => navigate("/admin/smtp")}
          className="card p-6 flex items-start gap-4 cursor-pointer hover:shadow-lg hover:border-primary transition-all group border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800"
        >
          <div className="bg-primary/10 p-3.5 rounded-xl text-primary group-hover:bg-primary/20 transition-colors">
            <i className="mgc_mail_send_line text-2xl"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base group-hover:text-primary transition-colors">
              Global SMTP Mail Server Setup
            </h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Configure SMTP credentials, host port, authentication, SSL/TLS, and enable live email delivery for all platform notifications.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-primary font-semibold mt-3">
              Configure Server <i className="mgc_arrow_right_line"></i>
            </span>
          </div>
        </div>

        {/* Template Configuration Card */}
        <div
          onClick={() => navigate("/admin/email-templates")}
          className="card p-6 flex items-start gap-4 cursor-pointer hover:shadow-lg hover:border-primary transition-all group border border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800"
        >
          <div className="bg-amber-500/10 p-3.5 rounded-xl text-amber-600 group-hover:bg-amber-500/20 transition-colors">
            <i className="mgc_file_text_line text-2xl"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base group-hover:text-amber-600 transition-colors">
              Automated Email Templates
            </h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Customize Free Trial activations, organization welcome notes, demo request confirmations, and live preview rendering.
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-semibold mt-3">
              Customize Templates <i className="mgc_arrow_right_line"></i>
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

export default SuperAdminEmailConfiguration;
