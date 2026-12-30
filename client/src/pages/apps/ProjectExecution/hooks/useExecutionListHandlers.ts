import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProjectManagementStore } from "@/store/projectManagementStore";

export const useExecutionListHandlers = () => {
  const navigate = useNavigate();
  const { projects, loading, getAllProjects } = useProjectManagementStore();
  const [search, setSearch] = useState("");

  useEffect(() => {
    getAllProjects();
  }, []);

  const activeProjects = useMemo(() => {
    const q = search.toLowerCase();
    return (projects || []).filter(
      (p) =>
        p.project_status === "active" &&
        (!q ||
          String(p.project_name || "")
            .toLowerCase()
            .includes(q) ||
          String(p.project_code || "")
            .toLowerCase()
            .includes(q) ||
          String(p.location || "")
            .toLowerCase()
            .includes(q)),
    );
  }, [projects, search]);

  return { projects, loading, search, setSearch, activeProjects, navigate };
};
