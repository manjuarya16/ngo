import { PageBreadcrumb } from "../../../../components";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useBranchStore from "@/store/branchStore";

const BranchView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getBranches, branches } = useBranchStore();

  useEffect(() => {
    getBranches();
  }, []);

  const branch = (branches as any[]).find(
    (b: any) => String(b.id) === String(id),
  );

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
        name="View Branch"
        title="View Branch"
        breadCrumbItems={["Konrix", "View Branch"]}
      />

      <div className="card p-6">
        <div className="flex justify-between items-center mb-6">
          <p className="card-title">Branch Information</p>
          <div className="inline-flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700 w-9 h-9">
            <i className="mgc_building_2_line"></i>
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <Field label="Branch Name" value={branch?.name} />
          <Field
            label="Branch Code"
            value={
              branch?.code ||
              (branch?.id
                ? `BRN-${String(branch.id).padStart(3, "0")}`
                : undefined)
            }
          />
          <Field
            label="Is Main Branch"
            value={branch?.is_main ? "Yes" : "No"}
          />
          <Field label="Location" value={branch?.location || branch?.city} />
        </div>

        <div className="flex justify-start gap-3 mt-6">
          <button
            onClick={() => navigate("/management/branches")}
            className="inline-flex items-center rounded-md bg-slate-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-slate-300"
          >
            Back
          </button>
        </div>
      </div>
    </>
  );
};

export default BranchView;
