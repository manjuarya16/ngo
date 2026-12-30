import { useState, useCallback } from "react";
import API from "@/config";

export interface UseDonationReportsArgs {
  reportType: string;
  fyStart: string;
  fyEnd: string;
}

export const useDonationReports = () => {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async ({ reportType, fyStart, fyEnd }: UseDonationReportsArgs) => {
    setLoading(true);
    setError(null);
    try {
      const response = await API.get("/dashboard/reports/donations", {
        params: {
          report_type: reportType,
          fy_start: fyStart,
          fy_end: fyEnd
        }
      });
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
