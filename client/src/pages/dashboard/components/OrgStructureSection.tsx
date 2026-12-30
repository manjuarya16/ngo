import { useDashboard } from "../useDashboard";

const fmt = (n: number) => n?.toLocaleString("en-IN") ?? "0";

const OrgStructureSection = () => {
  const { data, loading } = useDashboard();
  const br   = data?.branches;
  const dept = data?.departments;
  const st   = data?.stock;

  const totalItems = Number(st?.total_items ?? 0);
  const inactiveItems = Number(st?.inactive_items ?? 0);
  const activeItems = Math.max(totalItems - inactiveItems, 0);

  const stockItems = [
    { label: "Total Items", value: fmt(totalItems), cls: "text-primary bg-primary/10" },
    { label: "Stock Quantity", value: fmt(st?.total_stock ? Number(st.total_stock) : 0), cls: "text-success bg-success/10" },
    { label: "Active Items", value: fmt(activeItems), cls: "text-info bg-info/10" },
    { label: "Inactive Items", value: fmt(inactiveItems), cls: "text-dark bg-dark/10" },
  ];

  return (
    <div className="grid xl:grid-cols-3 gap-6 mb-6">
      {/* BRANCHES */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Branches</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              {loading ? "Loading..." : `${fmt(br?.active ?? 0)} active of ${fmt(br?.total ?? 0)} branches`}
            </p>
          </div>
          <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
            <i className="mgc_building_2_line text-lg text-blue-600" />
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl p-3 text-center bg-success/10 text-success">
              <p className="text-xl font-bold">{fmt(br?.active ?? 0)}</p>
              <p className="text-xs mt-0.5">Active</p>
            </div>
            <div className="rounded-xl p-3 text-center bg-slate-100 dark:bg-slate-800 text-slate-500">
              <p className="text-xl font-bold">{fmt(br?.inactive ?? 0)}</p>
              <p className="text-xs mt-0.5">Inactive</p>
            </div>
          </div>
        )}
      </div>

      {/* DEPARTMENTS */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Departments</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              {loading ? "Loading..." : `${fmt(dept?.active ?? 0)} active of ${fmt(dept?.total ?? 0)} departments`}
            </p>
          </div>
          <div className="w-10 h-10 bg-purple-50 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
            <i className="mgc_user_shield_2_line text-lg text-purple-600" />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl p-3 text-center bg-primary/10 text-primary">
              <p className="text-xl font-bold">{fmt(dept?.total ?? 0)}</p>
              <p className="text-xs mt-0.5">Total</p>
            </div>
            <div className="rounded-xl p-3 text-center bg-success/10 text-success">
              <p className="text-xl font-bold">{fmt(dept?.active ?? 0)}</p>
              <p className="text-xs mt-0.5">Active</p>
            </div>
          </div>
        )}
      </div>

      {/* STOCK */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-semibold text-slate-800 dark:text-white">Stock</h4>
            <p className="text-xs text-slate-400 mt-0.5">Inventory health</p>
          </div>
          <div className="w-10 h-10 bg-orange-50 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
            <i className="mgc_box_3_line text-lg text-orange-500" />
          </div>
        </div>

        <div className="grid lg:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-2 mb-4">
          {loading
            ? [1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-xl p-3 bg-slate-100 dark:bg-slate-800 animate-pulse h-16" />
              ))
            : stockItems.map((item) => (
                <div key={item.label} className={`rounded-xl p-3 text-center ${item.cls}`}>
                  <p className="text-lg font-bold">{item.value}</p>
                  <p className="text-[11px] mt-0.5">{item.label}</p>
                </div>
              ))}
        </div>

        {!loading && (st?.low_stock_items ?? 0) > 0 && (
          <div className="rounded-xl bg-warning/10 text-warning p-3 text-xs font-medium flex items-center gap-2">
            <i className="mgc_alert_line text-sm" />
            {st?.low_stock_items} item(s) are below minimum stock level.
          </div>
        )}
      </div>
    </div>
  );
};

export default OrgStructureSection;
