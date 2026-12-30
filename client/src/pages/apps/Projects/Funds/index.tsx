import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageBreadcrumb, Preloader } from "../../../../components";
import { useProjectManagementStore } from "../../../../store/projectManagementStore";
import {
  formatCurrency,
  InfoCard,
  StatBadge,
  statusBadgeClass,
} from "../components/shared/ProjectFormComponents";

const ITEMS_PER_PAGE = 10;

const fmtDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "-";

const utilizationPercent = (amount: unknown, utilized: unknown) => {
  const total = Number(amount) || 0;
  const used = Number(utilized) || 0;
  return total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
};

const ProjectFunds = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const { projectFunds, loading, fetchProjectFunds } =
    useProjectManagementStore();
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    void fetchProjectFunds();
  }, [fetchProjectFunds]);

  const rows = useMemo(
    () =>
      (projectFunds?.donations || []).filter(
        (row) => row.project_id && (!projectId || row.project_id === projectId),
      ),
    [projectFunds?.donations, projectId],
  );

  const projectBalance = useMemo(
    () =>
      projectId
        ? (projectFunds?.balances || []).find(
            (row) => row.project_id === projectId,
          )
        : null,
    [projectFunds?.balances, projectId],
  );

  const summary = projectId
      ? {
        total_received: projectBalance?.total_received || 0,
        total_spent: projectBalance?.total_spent || 0,
        reserved_utilized: projectBalance?.reserved_utilized || 0,
        general_fund_used: projectBalance?.general_fund_used || 0,
        balance: projectBalance?.balance || 0,
        funded_projects: projectBalance ? 1 : 0,
      }
    : projectFunds?.summary;

  const pageTitle = projectId
    ? projectBalance?.project_name || rows[0]?.project_name || "Project Funds"
    : "Project Funds";
  const reservedUtilized =
    summary?.reserved_utilized ??
    Math.min(Number(summary?.total_received || 0), Number(summary?.total_spent || 0));
  const generalFundUsed = summary?.general_fund_used || 0;

  const totalPages = Math.ceil(rows.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageRows = rows.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  const fundedProjects = (projectFunds?.balances || []).filter(
    (row) => row.project_id && (!projectId || row.project_id === projectId),
  ).length;

  useEffect(() => {
    setCurrentPage(1);
  }, [rows.length]);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  return (
    <div>
      <PageBreadcrumb
        title="Project Funds"
        name="Project Funds"
        breadCrumbItems={["Apps", "Projects"]}
      />

      {loading && !projectFunds ? (
        <div className="flex justify-center items-center h-screen">
          <Preloader />
        </div>
      ) : (
        <>
          <div className="mt-6 rounded-2xl bg-gradient-to-br from-primary/90 to-primary/60 p-6 text-white shadow-lg mb-6">
            <div className="flex flex-wrap justify-between items-start gap-4">
              <div className="flex-1 min-w-0">
                <span className="inline-flex rounded-full px-3 py-1 text-xs font-semibold bg-white/20 text-white mb-3">
                  Restricted Donation Pool
                </span>
                <h2 className="text-2xl font-bold">{pageTitle}</h2>
                <p className="text-sm text-white/75 mt-2 max-w-3xl">
                  {projectId
                    ? "Project-specific restricted donations for this project."
                    : "Project-specific donations are tracked separately from the general NGO fund pool and can be reviewed project-wise here."}
                </p>
              </div>

              <button
                type="button"
              onClick={() => navigate("/apps/projects")}
                className="btn bg-white/20 hover:bg-white/30 text-white text-sm font-medium border border-white/30"
              >
                <i className="mgc_arrow_left_line me-2" /> Back
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatBadge
              label="Restricted Received"
              value={formatCurrency(summary?.total_received)}
              color="bg-primary/10 text-primary"
            />
            <StatBadge
              label="Reserved Utilized"
              value={formatCurrency(reservedUtilized)}
              color="bg-warning/10 text-warning"
            />
            <StatBadge
              label="Available Balance"
              value={formatCurrency(summary?.balance)}
              color="bg-success/10 text-success"
            />
            <StatBadge
              label="Funded Projects"
              value={Number(summary?.funded_projects || 0)}
              color="bg-info/10 text-info"
            />
          </div>

          <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-4 mb-6">
            <InfoCard
              icon="mgc_bank_line"
              label="Funded Projects"
              value={fundedProjects}
              bg="bg-primary/10"
              color="text-primary"
            />
            <InfoCard
              icon="mgc_user_heart_line"
              label="Restricted Donations"
              value={rows.length}
              bg="bg-success/10"
              color="text-success"
            />
            <InfoCard
              icon="mgc_safe_line"
              label="General NGO Used"
              value={formatCurrency(generalFundUsed)}
              bg="bg-info/10"
              color="text-info"
            />
          </div>

          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  Restricted Project
                </p>
                <h3 className="mt-2 truncate text-xl font-bold text-slate-950 dark:text-white">
                  {pageTitle}
                </h3>
                <span className="mt-4 inline-flex rounded-full bg-success/15 px-4 py-2 text-sm font-bold text-success">
                  {formatCurrency(summary?.balance)} left
                </span>
              </div>
              <span className="inline-flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
                <i className="mgc_bank_card_line text-base" />
                {rows.length} Donations
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
              {[
                ["Received", summary?.total_received],
                ["Reserved Utilized", reservedUtilized],
                ["Balance", summary?.balance],
                ["General NGO Used", generalFundUsed],
              ].map(([label, value]) => (
                <div
                  key={String(label)}
                  className="rounded-lg bg-slate-50 p-4 dark:bg-slate-900/50"
                >
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {label}
                  </p>
                  <p className="mt-2 truncate text-lg font-bold text-slate-950 dark:text-white">
                    {formatCurrency(value)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Utilized
                </span>
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  {utilizationPercent(
                    summary?.total_received,
                    reservedUtilized,
                  )}
                  %
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-700">
                <div
                  className="h-2 rounded-full bg-primary transition-all"
                  style={{
                    width: `${utilizationPercent(
                      summary?.total_received,
                      reservedUtilized,
                    )}%`,
                  }}
                />
              </div>
            </div>

            {pageRows.length ? (
              <div className="mt-8 space-y-4">
                {pageRows.map((row, idx) => (
                  <div
                    key={`${row.donation_id}-${row.donation_no || idx}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 p-4 transition hover:border-primary/40 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-slate-950 dark:text-white">
                        {row.donor_name || "-"}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <span className="font-medium">
                          {row.donation_no || `#${row.donation_id}`}
                        </span>
                        <span>|</span>
                        <span>{fmtDate(row.donation_date)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      <p className="text-lg font-bold text-success">
                        {formatCurrency(row.amount)}
                      </p>
                      <span
                        className={`inline-flex px-3 py-1 rounded text-sm font-semibold ${statusBadgeClass(
                          String(row.payment_status || "").toLowerCase(),
                        )}`}
                      >
                        {row.payment_status || "-"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-lg border border-dashed border-slate-300 py-14 text-center text-slate-400 dark:border-slate-700">
                <i className="mgc_inbox_line text-4xl block mb-2 opacity-50" />
                No project-specific funds found.
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap justify-between items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Showing {startIndex + 1} to{" "}
                  {Math.min(startIndex + ITEMS_PER_PAGE, rows.length)} of{" "}
                  {rows.length} entries
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className="btn btn-sm"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="btn btn-sm"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default ProjectFunds;
