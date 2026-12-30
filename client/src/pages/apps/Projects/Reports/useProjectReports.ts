import { useState, useCallback } from "react";
import API from "@/config";

export interface UseProjectReportsArgs {
  reportType: string;
  fyStart: string;
  fyEnd: string;
  subType?: string;
}

export const useProjectReports = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async ({ reportType, fyStart, fyEnd, subType }: UseProjectReportsArgs) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        report_type: reportType,
        fy_start: fyStart,
        fy_end: fyEnd,
      };
      if (subType && subType !== "All") {
        params.sub_type = subType;
      }
      const response = await API.get("/dashboard/reports/projects", { params });
      setData(response.data);
    } catch (err: any) {
      console.error(err);
      const errMsg = err.response?.data?.error || "Failed to fetch report data";
      setError(errMsg);
      alert(errMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, loading, error, fetchReport };
};
