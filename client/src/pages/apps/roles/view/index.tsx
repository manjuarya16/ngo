import { PageBreadcrumb } from "../../../../components";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useRoleStore } from "@/store";

const RoleView: React.FC<{ isSuperAdminMode?: boolean }> = ({ isSuperAdminMode = false }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { fetchRoleById, selectedRole, setSelectedRole } = useRoleStore();

  useEffect(() => {
    setSelectedRole(null);
    if (id) fetchRoleById(Number(id));
  }, [id]);

  const role = selectedRole as any;

  const Field = ({
    label,
    value,
  }: {
    label: string;
    value?: string | number | null;
  }) => (
    <div>
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
      <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
        {value || "—"}
      </p>
    </div>
  );

  return (
    <>
      <PageBreadcrumb
        name="View Role"
        title="View Role"
        breadCrumbItems={isSuperAdminMode ? ["Super Admin", "Roles", "View Role"] : ["Management", "Roles", "View Role"]}
      />

      <div className="card p-6">
        <div className="flex justify-between items-center mb-6">
          <p className="card-title">Role Information</p>
          <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
            <i className="mgc_user_shield_2_line"></i>
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Field label="Role Name" value={role?.name} />
          <Field label="Role ID" value={role?.id ? `ROLE-${String(role.id).padStart(3, "0")}` : "—"} />
          <Field label="Branch Type" value={role?.branch_type} />
          <Field label="Description" value={role?.description} />
        </div>

        <div className="flex justify-start gap-3 mt-6">
          <button
            onClick={() => navigate(isSuperAdminMode ? "/admin/roles" : "/management/roles")}
            className="inline-flex items-center rounded-md bg-slate-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-slate-300"
          >
            Back
          </button>
        </div>
      </div>
    </>
  );
};

export default RoleView;
