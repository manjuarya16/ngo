import type { ViewDocumentsTabProps } from "@/interface/projectManagementInterface";
import { EmptyState } from "./ExecutionShared";

const ViewDocumentsTab = ({ documents }: ViewDocumentsTabProps) => {
  if (documents.length === 0)
    return <EmptyState icon="mgc_file_line" text="No documents uploaded" />;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {documents.map((d, i) => (
        <div
          key={d.document_id || d.id || i}
          className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-white dark:bg-slate-800 flex items-start gap-3"
        >
          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center shrink-0">
            <i className="mgc_file_line text-blue-500 text-xl" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-slate-800 dark:text-slate-100 text-sm truncate">
              {d.document_name || "Document"}
            </p>
            {d.document_type && (
              <p className="text-xs text-slate-500 mt-0.5">{d.document_type}</p>
            )}
            {d.uploaded_by && (
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                <i className="mgc_user_2_line" />
                {d.uploaded_by}
              </p>
            )}
            {d.file_path && (
              <a
                href={d.file_path}
                download={d.document_name}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary mt-2 hover:underline"
              >
                <i className="mgc_download_2_line" /> Download
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default ViewDocumentsTab;
