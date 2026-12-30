import type { ExecutionTabBarProps } from "@/interface/projectManagementInterface";

const ExecutionTabBar = ({
  tabs,
  currentTab,
  savedTabs,
  onTabChange,
}: ExecutionTabBarProps) => (
  <div className="flex flex-wrap border-b overflow-x-auto">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => onTabChange(tab.id)}
        className={`flex items-center gap-2 px-5 py-4 font-medium transition relative whitespace-nowrap ${
          currentTab === tab.id
            ? "text-primary border-b-2 border-primary"
            : "text-gray-600 hover:text-primary"
        }`}
      >
        <i className={`${tab.icon} text-lg`} />
        {tab.label}
        {savedTabs.has(tab.id) && (
          <span className="absolute top-2 right-1">
            <i className="mgc_check_circle_line text-green-600 text-xs" />
          </span>
        )}
      </button>
    ))}
  </div>
);

export default ExecutionTabBar;
