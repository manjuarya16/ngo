import { PageBreadcrumb } from "../../../../components";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useDepartmentStore from "@/store/departmentStore";

const DepartmentView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { fetchDepartmentById, selectedDepartment, setSelectedDepartment } =
    useDepartmentStore();

  useEffect(() => {
    setSelectedDepartment(null);
    if (id) fetchDepartmentById(Number(id));
  }, [id]);

  const dept = selectedDepartment as any;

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
        name="View Department"
        title="View Department"
        breadCrumbItems={["Konrix", "View Department"]}
      />

      <div className=" gap-6">
        {/* LEFT - Icon */}

        {/* RIGHT - Details */}
        <div className="lg:col-span-3 space-y-6">
          <div className="card p-6">
            <div className="flex justify-between items-center mb-6">
              <p className="card-title">Department Information</p>
              <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
                <i className="mgc_user_shield_2_line"></i>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <Field label="Department Name" value={dept?.name} />
            </div>
          </div>

          <div className="flex justify-start gap-3">
            <button
              onClick={() => navigate("/management/departments")}
              className="inline-flex items-center rounded-md bg-slate-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-slate-300"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default DepartmentView;
