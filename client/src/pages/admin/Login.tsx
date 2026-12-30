import React, { useState } from "react";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";
import { AuthLayout, PageBreadcrumb } from "../../components";

const SuperAdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await adminApi.post("/admin/login", {
        email,
        password,
      });

      if (response.data && response.data.token) {
        sessionStorage.setItem("super_admin_session", response.data.token);
        
        Swal.fire({
          title: "Logged In!",
          text: "Welcome back, Super Admin.",
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        }).then(() => {
          window.location.href = "/admin/dashboard";
        });
      } else {
        setError("Invalid credentials or server error");
      }
    } catch (err: any) {
      console.error("Super Admin Login error:", err);
      const errMsg = err.response?.data?.message || "Invalid email or password.";
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageBreadcrumb title="Super Admin Login" />
      <AuthLayout
        authTitle="Super Admin Sign In"
        helpText="Enter your email address and password to access the Super Admin panel."
        bottomLinks={null}
      >
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4 mb-4 text-sm" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2">Email Address</label>
            <input
              type="email"
              className="form-input w-full"
              placeholder="Enter super admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-600 dark:text-gray-200 mb-2">Password</label>
            <input
              type="password"
              className="form-input w-full"
              placeholder="Enter password"
              maxLength={50}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="flex justify-center mb-6">
            <button
              className="btn w-full text-white bg-primary flex items-center justify-center gap-2"
              type="submit"
              disabled={loading}
            >
              {loading && <span className="animate-spin inline-block w-4 h-4 border-[2px] border-current border-t-transparent text-white rounded-full"></span>}
              Log In
            </button>
          </div>
        </form>
      </AuthLayout>
    </>
  );
};

export default SuperAdminLogin;
