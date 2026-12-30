import React, { useState, useEffect } from 'react';
import { PageBreadcrumb } from '@/components';
import { API } from '@/config';
import { handleSuccessResponse, handleErrorResponse } from '@/utils/swalAlert';

const SMTPConfiguration = () => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    host: '',
    port: 465,
    username: '',
    password: '',
    from_name: '',
    from_email: '',
    secure: true,
    enable_email_delivery: false
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await API.get('/smtp');
      if (res.data?.success) {
        const { id, created_at, updated_at, ...settings } = res.data.data;
        setFormData(settings);
      }
    } catch (error) {
      console.error("Failed to fetch SMTP settings", error);
      handleErrorResponse("SMTP Settings", "fetch", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value) || 0 : value)
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const res = await API.put('/smtp', formData);
      if (res.data?.success) {
        handleSuccessResponse("SMTP Configuration", "saved", res);
      } else {
        handleErrorResponse("SMTP Configuration", "save");
      }
    } catch (error) {
      console.error("Error saving SMTP settings", error);
      handleErrorResponse("SMTP Configuration", "save", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageBreadcrumb title="SMTP Configuration" name="SMTP Configuration" breadCrumbItems={["Settings", "Email Configuration", "SMTP Configuration"]} />

      <div className="mt-4 max-w-4xl">
        <div className="bg-white rounded-t-lg border-b border-gray-200 p-4 shadow-sm mb-1">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <span className="text-primary">✉</span> Mail server settings
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Use these credentials for outbound ticket emails and notifications.
          </p>
        </div>

        <div className="bg-white p-6 rounded-b-lg shadow-sm border border-t-0 border-gray-200">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Host</label>
              <input 
                type="text" 
                name="host"
                value={formData.host}
                onChange={handleChange}
                placeholder="smtp.gmail.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
              <input 
                type="number" 
                name="port"
                value={formData.port}
                onChange={handleChange}
                placeholder="465"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
              <input 
                type="text" 
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="imorse.digital@gmail.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input 
                type="password" 
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter SMTP password"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Name</label>
              <input 
                type="text" 
                name="from_name"
                value={formData.from_name}
                onChange={handleChange}
                placeholder="Ticket system"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Email</label>
              <input 
                type="text" 
                name="from_email"
                value={formData.from_email}
                onChange={handleChange}
                placeholder="imorse.digital@gmail.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
              />
            </div>
          </div>

          <div className="border border-gray-200 rounded-md p-4 mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-800">Secure (TLS / SSL)</h3>
              <p className="text-xs text-gray-500">Use encrypted connection when connecting to the mail server.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" name="secure" checked={formData.secure} onChange={handleChange} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          <div className="border border-gray-200 rounded-md p-4 mb-6 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-gray-800">Enable Email Delivery</h3>
              <p className="text-xs text-gray-500">Turn this on to send real emails from the ticket workflow.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" name="enable_email_delivery" checked={formData.enable_email_delivery} onChange={handleChange} className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={loading}
              className="btn btn-primary disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save SMTP Configuration'}
            </button>
          </div>
          
        </div>
      </div>
    </>
  );
};

export default SMTPConfiguration;
