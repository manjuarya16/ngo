import { PageBreadcrumb } from "../../../components";
import ProjectsMasterStatistics from "./components/ProjectsMasterStatistics";
import ManageProjectsMaster from "./components/ManageProjectsMaster";
import { useProjectMasterStore } from "@/store/projectMasterStore";
import useModuleAccess from "@/hooks/useModuleAccess";

const ProjectsMasterApp = () => {
  const { masters } = useProjectMasterStore();

  return (
    <>
      <PageBreadcrumb
        title="Projects Master"
        name="Projects Master"
        breadCrumbItems={["Apps", "Projects Master"]}
      />
      <div className="mt-6">
        <ProjectsMasterStatistics masters={masters || []} />
        <ManageProjectsMaster />
      </div>
    </>
  );
};

export default ProjectsMasterApp;
