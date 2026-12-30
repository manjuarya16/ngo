import React from "react";
import { PageBreadcrumb, Preloader } from "@/components";

export const CreateShell = ({
  title,
  breadCrumbItems,
  isFetching,
  children,
}: {
  title: string;
  breadCrumbItems?: string[];
  isFetching?: boolean;
  children: React.ReactNode;
}) => {
  if (isFetching) {
    return (
      <div className="flex justify-center items-center h-64">
        <Preloader />
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb
        title={title}
        name={title}
        breadCrumbItems={breadCrumbItems}
      />
      <div className="mt-6">{children}</div>
    </div>
  );
};

export const SectionHeader = ({
  icon,
  label,
}: {
  icon?: string;
  label: string;
}) => (
  <div className="mb-3 flex items-center gap-2 text-primary">
    {icon && <i className={`${icon} text-base`} />}
    <h3 className="text-sm font-semibold uppercase tracking-wide">{label}</h3>
  </div>
);

export default CreateShell;
