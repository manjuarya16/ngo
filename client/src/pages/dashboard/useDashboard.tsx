import { createContext, useContext, useEffect, ReactNode } from "react";
import { useDashboardStore } from "@/store";
import type { DashboardData, DashboardCtx } from "@/interface/dashboardInterface";

export type { DashboardData };

const DashboardContext = createContext<DashboardCtx>({
  data: null,
  loading: true,
  error: null,
  getDashboardSummary: async () => {},
});

export const DashboardProvider = ({ children }: { children: ReactNode }) => {
  const { data, loading, error , getDashboardSummary } = useDashboardStore();

  useEffect(() => {
    getDashboardSummary();
  }, [getDashboardSummary]);

  return (
    <DashboardContext.Provider value={{ data, loading, error , getDashboardSummary }}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => useContext(DashboardContext);
