import { useDashboard } from "../useDashboard";

const fmt = (n: number) => n?.toLocaleString("en-IN") ?? "0";
const fmtAmount = (n: number) => {
  if (!n) return "₹0";
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n}`;
};

const BeneficiaryDonationsSection = () => {
  const { data, loading } = useDashboard();
  const b = data?.beneficiaries;
  const d = data?.donations;

  const beneficiaryStats = [
    { label: "Active",   value: fmt(b?.active   ?? 0), cls: "text-success bg-success/10" },
    { label: "Pending",  value: fmt(b?.pending  ?? 0), cls: "text-warning bg-warning/10" },
    { label: "Inactive", value: fmt(b?.inactive ?? 0), cls: "text-slate-500 bg-slate-100 dark:bg-slate-800" },
  ];

  const donationStats = [
    { label: "Success", value: fmt(d?.success ?? 0), cls: "text-success bg-success/10" },
    { label: "Pending",   value: fmt((d?.pending ?? 0) + (d?.processing ?? 0)), cls: "text-warning bg-warning/10" },
    { label: "Donors",  value: fmt(d?.donors  ?? 0), cls: "text-primary bg-primary/10" },
  ];

  return (
    <div className="grid lg:grid-cols-2 gap-6 mb-6">
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Beneficiaries</h4>
            <p className="text-xs text-slate-400 mt-0.5">Registration and tracking status</p>
          </div>
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
            <i className="mgc_user_3_line text-lg text-primary" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          {loading
            ? [1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl p-3 text-center bg-slate-100 dark:bg-slate-800 animate-pulse h-16" />
              ))
            : beneficiaryStats.map((item) => (
                <div key={item.label} className={`rounded-xl p-3 text-center ${item.cls}`}>
                  <p className="text-lg font-bold">{item.value}</p>
                  <p className="text-xs mt-0.5">{item.label}</p>
                </div>
              ))}
        </div>

        <div className="rounded-xl bg-primary/5 border border-primary/10 p-4">
          <p className="text-sm font-semibold text-slate-800 dark:text-white">Total Registered</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {loading ? "Loading..." : `${fmt(b?.total ?? 0)} beneficiaries registered across all branches.`}
          </p>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Donations</h4>
            <p className="text-xs text-slate-400 mt-0.5">Collection and receipt status</p>
          </div>
          <div className="w-10 h-10 bg-success/10 rounded-xl flex items-center justify-center">
            <i className="mgc_currency_rupee_line text-lg text-success" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-xs text-slate-400">Total raised</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white">
              {loading ? <span className="inline-block h-8 w-28 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" /> : fmtAmount(d?.amount ?? 0)}
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-2 flex-1 max-w-[260px]">
            {loading
              ? [1, 2, 3].map((i) => (
                  <div key={i} className="rounded-lg p-2 bg-slate-100 dark:bg-slate-800 animate-pulse h-12" />
                ))
              : donationStats.map((item) => (
                  <div key={item.label} className={`rounded-lg p-2 text-center ${item.cls}`}>
                    <p className="text-sm font-bold">{item.value}</p>
                    <p className="text-[11px]">{item.label}</p>
                  </div>
                ))}
          </div>
        </div>

        <div className="rounded-xl bg-success/5 border border-success/10 p-4">
          <p className="text-sm font-semibold text-slate-800 dark:text-white">Avg. Donation</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {loading ? "Loading..." : `Average donation amount is ${fmtAmount(d?.avg_amount ?? 0)} across ${fmt(d?.total ?? 0)} transactions.`}
          </p>
        </div>
      </div>
    </div>
  );
};

export default BeneficiaryDonationsSection;
