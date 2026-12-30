import React from 'react';
import { PageBreadcrumb } from '@/components';
import { useNavigate } from 'react-router-dom';

const EmailConfiguration = () => {
  const navigate = useNavigate();

  return (
    <>
      <PageBreadcrumb title="Email Configuration" name="Email Configuration" breadCrumbItems={["Settings", "Email Configuration"]} />

      <div className="mt-4">
        <div className="bg-white rounded-t-lg border-b border-gray-200 p-4 shadow-sm mb-1">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <span className="text-primary">✉</span> Email Configuration
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Choose between SMTP setup and template management.
          </p>
        </div>

        <div className="bg-gray-50 p-6 rounded-b-lg shadow-inner">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* SMTP Configuration Card */}
            <div 
              onClick={() => navigate('/apps/smtp-configuration')}
              className="bg-white rounded-lg border border-gray-200 p-6 flex items-start gap-4 cursor-pointer hover:shadow-md hover:border-primary transition-all group"
            >
              <div className="bg-primary/10 p-3 rounded-lg text-primary group-hover:bg-primary/20 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-base">SMTP Configuration</h3>
                <p className="text-sm text-gray-500 mt-1">Configure outbound mail server, host, credentials, and settings.</p>
              </div>
            </div>

            {/* Template Configuration Card */}
            <div 
              onClick={() => navigate('/apps/email-templates')}
              className="bg-white rounded-lg border border-gray-200 p-6 flex items-start gap-4 cursor-pointer hover:shadow-md hover:border-primary transition-all group"
            >
              <div className="bg-primary/10 p-3 rounded-lg text-primary group-hover:bg-primary/20 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-base">Template Configuration</h3>
                <p className="text-sm text-gray-500 mt-1">Edit event-based email templates, subject, and body content.</p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default EmailConfiguration;
