import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageBreadcrumb } from "@/components";
import { API } from "@/config";
import useUserStore from "@/store/userStore";

const AdminChangePassword = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { selectedUser, fetchUserById, loading: userLoading } = useUserStore();
  const isSuperAdminMode = sessionStorage.getItem("super_admin_session") !== null;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchUserById(Number(id));
    }
  }, [id, fetchUserById]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!newPassword || !confirmPassword) {
      setError("Both fields are required");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await API.put(`/admin/users/${id}/change-password`, {
        new_password: newPassword,
      });

      if (res.data.success) {
        setSuccess("Password changed successfully! The user has been emailed their new password.");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          navigate(isSuperAdminMode ? "/admin/users" : "/management/users");
        }, 3000);
      } else {
        setError(res.data.message || "Failed to change password");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <PageBreadcrumb
          name="Change Password"
          title="Change Password"
          breadCrumbItems={["Home", "Users", "Change Password"]}
        />
        <button
          onClick={() => navigate(isSuperAdminMode ? "/admin/users" : "/management/users")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-600 text-sm font-medium hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
        >
          <i className="mgc_arrow_left_line text-base" />
          Back to Users
        </button>
      </div>

      <div className="card p-6 max-w-2xl mx-auto mt-6">
        <div className="mb-6 pb-6 border-b border-gray-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            Set New Password
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Manually assign a new password for{" "}
            {userLoading ? (
              <span className="animate-pulse bg-gray-200 dark:bg-gray-700 text-transparent rounded">Loading name...</span>
            ) : (
              <span className="font-medium text-gray-900 dark:text-gray-200">{selectedUser?.name || "this user"}</span>
            )}
            . They will receive an email with their new credentials.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg text-sm flex items-center gap-2">
              <i className="mgc_close_circle_line text-base" />
              {error}
            </div>
          )}
          
          {success && (
            <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-3 rounded-lg text-sm flex items-center gap-2">
              <i className="mgc_check_circle_line text-base" />
              {success}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              New Password <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="form-input w-full"
              placeholder="Enter new password (min 6 chars)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Confirm New Password <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="form-input w-full"
              placeholder="Confirm new password"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate(isSuperAdminMode ? "/admin/users" : "/management/users")}
              className="btn border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-slate-600 dark:text-gray-300 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || userLoading}
              className="btn bg-primary text-white hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {loading && <i className="mgc_loading_2_line animate-spin text-base" />}
              Save Password & Send Email
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default AdminChangePassword;
