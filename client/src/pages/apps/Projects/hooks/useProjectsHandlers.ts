import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProjectManagementStore } from "@/store/projectManagementStore";
import {
  handleErrorResponse,
  handleSuccessResponse,
  showConfirmDialog,
} from "@/utils/swalAlert";

export const useProjectsHandlers = () => {
  const navigate = useNavigate();
  const {
    projectsPaginated,
    projectsTotal,
    projectsSummary,
    loading,
    fetchProjectsPaginated,
    deleteProject,
  } = useProjectManagementStore();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjectsPaginated(currentPage, itemsPerPage, search, status);
    }, 300);

    return () => clearTimeout(timer);
  }, [currentPage, itemsPerPage, search, status, fetchProjectsPaginated]);

  const filteredProjects = useMemo(
    () => projectsPaginated || [],
    [projectsPaginated],
  );

  const totalPages = Math.max(1, Math.ceil(projectsTotal / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, projectsTotal);

  const handleDelete = async (id: number | string) => {
    const result = await showConfirmDialog(
      "Are you sure?",
      "This project will be removed.",
    );
    if (!result.isConfirmed) return;
    try {
      await deleteProject(id);
      await fetchProjectsPaginated(currentPage, itemsPerPage, search, status);
      handleSuccessResponse("Project", "deleted", null);
    } catch (error) {
      handleErrorResponse("Project", "delete", error);
    }
  };

  return {
    projects: filteredProjects,
    loading,
    navigate,
    search,
    setSearch,
    status,
    setStatus,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    totalPages,
    startIndex,
    endIndex,
    projectsTotal,
    projectsSummary,
    handleDelete,
  };
};
