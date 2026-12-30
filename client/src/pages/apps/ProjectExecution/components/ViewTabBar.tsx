import type { ViewTabBarProps } from "@/interface/projectManagementInterface";

const ViewTabBar = ({
  tabs,
  currentTab,
  tabCounts,
  onTabChange,
}: ViewTabBarProps) => (
  <div className="flex flex-wrap border-b dark:border-slate-700 overflow-x-auto">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => onTabChange(tab.id)}
        className={`flex items-center gap-2 px-5 py-4 text-sm font-medium transition whitespace-nowrap ${
          currentTab === tab.id
            ? "text-success border-b-2 border-success"
            : "text-slate-500 hover:text-success"
        }`}
      >
        <i className={`${tab.icon} text-base`} />
        {tab.label}
        {tabCounts[tab.id] > 0 && (
          <span className="text-xs bg-slate-100 dark:bg-slate-700 rounded-full px-1.5 py-0.5">
            {tabCounts[tab.id]}
          </span>
        )}
      </button>
    ))}
  </div>
);

export default ViewTabBar;
