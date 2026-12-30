import { FormEvent, useEffect, useMemo, useState } from "react";
import { PageBreadcrumb } from "../../../../components";
import { useStockMasterStore } from "@/store/stockMasterStore";
import { useStockStore } from "@/store/stockStore";
import { Preloader } from "@/components";
import useModuleAccess from "@/hooks/useModuleAccess";
import type {
  StockMaster,
  StockMasterPayload,
  StatusFilter,
  MasterLevel,
  IconButtonTone,
  TreeCategory,
  TreeType,
  FormMode,
  MasterFormState,
  StockCategoryTypePayload,
} from "@/interface/stockMasterInterface";
import {
  showConfirmDialog,
  handleSuccessResponse,
  handleErrorResponse,
} from "@/utils/swalAlert";
import React from "react";
import { detectUnit } from "@/helpers";

const emptyForm: MasterFormState = {
  type_name: "",
  consumable_type: "",
  description: "",
  sort_order: "",
  status: "A",
  unit: "",
  location: "",
  opening_quantity: "",
};

const sanitizeInput = (v: string) =>
  String(v || "")
    .replace(/[^A-Za-z ]/g, "");

const normalizeStatusValue = (status: unknown): "A" | "I" => {
  const value = String(status || "")
    .trim()
    .toLowerCase();
  if (value === "a" || value === "active") {
    return "A";
  }
  return "I";
};

const matchesText = (master: StockMaster, query: string) => {
  if (!query) return true;
  const haystack = [
    master.type_name,
    master.code,
    master.description,
    master.status,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
};

const sortMasters = <T extends StockMaster>(items: T[]) =>
  [...items].sort((a, b) => {
    // Prefer newest entries first by id (assuming higher id = newer)
    const idA = Number(a.id || 0);
    const idB = Number(b.id || 0);
    if (idA !== idB) return idB - idA;

    // Fall back to explicit sort_order then name
    const orderA = Number(a.sort_order ?? 0);
    const orderB = Number(b.sort_order ?? 0);
    if (orderA !== orderB) return orderA - orderB;
    return String(a.type_name || "").localeCompare(String(b.type_name || ""));
  });

const toMasterId = (id: StockMaster["id"]) => Number(id);

const buildTree = (masters: StockMaster[]): TreeCategory[] => {
  const byParent = new Map<number | null, StockMaster[]>();

  masters.forEach((master) => {
    const parentId = master.parent_id == null ? null : Number(master.parent_id);
    const siblings = byParent.get(parentId) || [];
    siblings.push(master);
    byParent.set(parentId, siblings);
  });

  return sortMasters(byParent.get(null) || []).map((category) => ({
    ...category,
    types: sortMasters(byParent.get(toMasterId(category.id)) || []).map(
      (type) => ({
        ...type,
        subTypes: sortMasters(byParent.get(toMasterId(type.id)) || []),
      }),
    ),
  }));
};

const levelLabel: Record<MasterLevel, string> = {
  category: "Category",
  type: "Type",
  sub: "Sub-Type",
};

const levelBadgeClass: Record<MasterLevel, string> = {
  category: "bg-success/15 text-success",
  type: "bg-primary/15 text-primary",
  sub: "bg-warning/20 text-warning",
};

const Badge = ({ level }: { level: MasterLevel }) => (
  <span
    className={`inline-flex shrink-0 items-center rounded px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${levelBadgeClass[level]}`}
  >
    {levelLabel[level]}
  </span>
);

const StatusBadge = ({ status }: { status: unknown }) => {
  const normalized = normalizeStatusValue(status);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${normalized === "A"
        ? "bg-success/15 text-success"
        : "bg-danger/15 text-danger"
        }`}
    >
      {normalized === "A" ? "Active" : "Inactive"}
    </span>
  );
};

const StockEntryTypeBadge = ({ type }: { type?: string | number | null }) => {
  const t = String(type || "").trim();
  if (t === "1" || t.toLowerCase() === "consumable") {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
        Consumable
      </span>
    );
  }
  if (t === "2" || t.toLowerCase() === "non-consumable" || t.toLowerCase() === "non consumable") {
    return (
      <span className="inline-flex items-center rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-900/30 dark:text-orange-300">
        Non-Consumable
      </span>
    );
  }
  if (t === "3" || t.toLowerCase() === "finance") {
    return (
      <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-300">
        Finance
      </span>
    );
  }
  return <span className="text-xs text-gray-400">—</span>;
};

const isFinanceMaster = (item?: { consumable_type?: any; type_name?: string } | null) => {
  if (!item) return false;
  const t = String(item.consumable_type || "").trim().toLowerCase();
  if (t === "3" || t === "finance") return true;
  const name = (item.type_name || "").toLowerCase();
  return name.includes("finance") || name.includes("monetory");
};

const CodePill = ({ code }: { code?: string }) => {
  if (!code) return null;
  return (
    <span className="rounded bg-slate-100 px-2 py-1 font-mono text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      {code}
    </span>
  );
};

const IconButton = ({
  title,
  icon,
  tone = "primary",
  onClick,
}: {
  title: string;
  icon: string;
  tone?: IconButtonTone;
  onClick: () => void;
}) => {
  const toneClass: Record<IconButtonTone, string> = {
    primary:
      "p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors",
    success:
      "p-1.5 rounded-lg text-green-500 hover:bg-green-50 dark:hover:bg-green-900/30 transition-colors",
    danger:
      "p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors",
  };
  return (
    <button
      type="button"
      title={title}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={`inline-flex items-center ${toneClass[tone]}`}
    >
      <i className={`${icon} text-base`} />
    </button>
  );
};

const StockMasterStatistics = ({ masters }: { masters: any[] }) => {
  const tree = buildTree(masters || []);
  const totalCategories = tree.length;
  const totalTypes = tree.reduce(
    (sum, category) => sum + category.types.length,
    0,
  );

  const { can_add, can_update, can_delete } =
    useModuleAccess("stock-master-item");

  const totalSubTypes = tree.reduce(
    (sum, category) =>
      sum +
      category.types.reduce(
        (typeSum, type) => typeSum + type.subTypes.length,
        0,
      ),
    0,
  );
  const activeValues = masters.filter(
    (m) => normalizeStatusValue(m.status) === "A",
  ).length;

  const cards = [
    {
      count: totalCategories,
      label: "Categories",
      icon: "mgc_folder_star_line",
      bg: "bg-success/15",
      iconColor: "text-success",
    },
    {
      count: totalTypes,
      label: "Types",
      icon: "mgc_grid_line",
      bg: "bg-primary/15",
      iconColor: "text-primary",
    },
    {
      count: totalSubTypes,
      label: "Sub-Types",
      icon: "mgc_git_branch_line",
      bg: "bg-warning/20",
      iconColor: "text-warning",
    },
    {
      count: activeValues,
      label: "Active",
      icon: "mgc_check_circle_line",
      bg: "bg-success/15",
      iconColor: "text-success",
    },
  ];

  const borders = [
    "border-green-500",
    "border-blue-500",
    "border-yellow-500",
    "border-teal-500",
  ];
  const bgs = [
    "bg-green-100 dark:bg-green-900/50",
    "bg-blue-100 dark:bg-blue-900/50",
    "bg-yellow-100 dark:bg-yellow-900/50",
    "bg-teal-100 dark:bg-teal-900/50",
  ];
  const colors = [
    "text-green-600 dark:text-green-400",
    "text-blue-600 dark:text-blue-400",
    "text-yellow-600 dark:text-yellow-400",
    "text-teal-600 dark:text-teal-400",
  ];

  return (
    <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((c, i) => (
        <div key={c.label} className={`card border-b-4 ${borders[i]}`}>
          <div className="p-5">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
                  {c.label}
                </p>
                <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
                  {c.count}
                </h3>
              </div>
              <div
                className={`w-14 h-14 rounded-2xl inline-flex items-center justify-center ${bgs[i]}`}
              >
                <i className={`${c.icon} text-3xl ${colors[i]}`}></i>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

const MasterForm = ({
  formMode,
  onCancel,
  onSave,
  saving,
}: {
  formMode: FormMode;
  onCancel: () => void;
  onSave: (payload: MasterFormState) => Promise<void>;
  saving: boolean;
}) => {
  const [form, setForm] = useState<MasterFormState>(emptyForm);

  useEffect(() => {
    const item = formMode.item;
    if (!item) {
      setForm(emptyForm);
      return;
    }

    setForm({
      type_name: item.type_name || "",
      consumable_type: item.consumable_type || "",
      description: item.description || "",
      sort_order:
        item.sort_order === undefined || item.sort_order === null
          ? ""
          : String(item.sort_order),
      status: normalizeStatusValue(item.status),
      unit: item.unit || "",
      location: item.location || "",
      opening_quantity:
        item.opening_quantity !== null && item.opening_quantity !== undefined
          ? String(Number(item.opening_quantity) || 0)
          : "",
    });
  }, [formMode]);

  const title = `${formMode.mode === "add" ? "Add" : "Edit"} ${levelLabel[formMode.level]
    }`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.type_name.trim()) {
      handleErrorResponse(
        "Stock Master",
        "save",
        `${levelLabel[formMode.level]} name is required`,
      );
      return;
    }
    await onSave(form);
  };

  return (
    <div className="card">
      <form onSubmit={submit}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-6 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <Badge level={formMode.level} />
            <div>
              <h4 className="text-base font-semibold text-gray-800 dark:text-gray-100">
                {title}
              </h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Manage this value inside the Stock Master hierarchy.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="btn bg-dark/10 text-sm font-medium text-slate-700 hover:bg-dark hover:text-white dark:text-slate-200"
          >
            <i className="mgc_arrow_left_line me-2" />
            Back to Tree
          </button>
        </div>

        <div className="space-y-5 p-6">
          {formMode.category && (
            <div className="rounded border border-success/20 bg-success/10 px-4 py-3 text-sm text-success">
              <i className="mgc_folder_star_line me-2" />
              Category: <b>{formMode.category.type_name}</b>
            </div>
          )}

          {formMode.type && (
            <div className="rounded border border-primary/20 bg-primary/10 px-4 py-3 text-sm text-primary">
              <i className="mgc_grid_line me-2" />
              Type: <b>{formMode.type.type_name}</b>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {levelLabel[formMode.level]} Name{" "}
                <span className="text-red-500 ms-1">*</span>
              </label>
              <input
                type="text"
                value={form.type_name}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    type_name: sanitizeInput(e.target.value),
                  }))
                }
                className="form-input w-full"
                placeholder={`Enter ${levelLabel[formMode.level].toLowerCase()} name`}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Stock Entry Type
              </label>
              <select
                value={form.consumable_type || ""}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    consumable_type: e.target.value,
                  }))
                }
                className="form-select w-full text-sm"
              >
                <option value="">— Select Type —</option>
                <option value="1">Consumable</option>
                {/* <option value="2">Non-Consumable</option> */}
                <option value="3">Finance</option>
              </select>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Sort Order
              </label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    sort_order: e.target.value.replace(/[^0-9]/g, ""),
                  }))
                }
                className="form-input w-full"
                placeholder="Optional order"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    status: e.target.value as "A" | "I",
                  }))
                }
                className="form-select w-full"
              >
                <option value="A">Active</option>
                <option value="I">Inactive</option>
              </select>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Unit
              </label>
              <select
                value={form.unit || ""}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    unit: e.target.value,
                  }))
                }
                className="form-select w-full"
              >
                <option value="">— Select Unit —</option>
                {["Kg", "Litre", "Piece", "Box", "Packet", "Bag", "Bottle", "Pair", "INR", "Session", "Kit", "Set", "Strip", "Pack", "Sachet", "Nos", "Cubic Ft", "Roll", "Dose", "Ream"].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Location
              </label>
              <input
                type="text"
                value={form.location || ""}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    location: e.target.value.replace(/[^A-Za-z0-9 \-_/()]/g, ""),
                  }))
                }
                className="form-input w-full"
                placeholder="Optional location"
              />
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                {form.consumable_type === "3" || form.consumable_type === "Finance" || isFinanceMaster(formMode.category) || isFinanceMaster(formMode.type)
                  ? formMode.mode === "edit"
                    ? "Amount (₹)"
                    : "Opening Amount (₹)"
                  : formMode.mode === "edit"
                    ? "Quantity"
                    : "Opening Quantity"}
              </label>
              <input
                type="number"
                step={form.consumable_type === "3" || form.consumable_type === "Finance" || isFinanceMaster(formMode.category) || isFinanceMaster(formMode.type) ? "0.01" : "1"}
                value={form.opening_quantity ?? ""}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    opening_quantity: e.target.value,
                  }))
                }
                className="form-input w-full"
                placeholder={form.consumable_type === "3" || form.consumable_type === "Finance" || isFinanceMaster(formMode.category) || isFinanceMaster(formMode.type) ? "0.00" : "0"}
              />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((current) => ({
                  ...current,
                  description: e.target.value,
                }))
              }
              className="form-textarea w-full resize-none"
              rows={4}
              placeholder="Add an optional description"
            />
          </div>
        </div>

        <div className="flex justify-start gap-3 border-t border-gray-200 p-6 dark:border-gray-700">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center rounded-md border border-transparent bg-green-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-600 disabled:opacity-50"
          >
            {saving ? (
              <i className="mgc_loading_3_line me-2 animate-spin" />
            ) : (
              <i className="mgc_save_2_line me-2" />
            )}
            {formMode.mode === "edit" ? "Update" : "Add"} {levelLabel[formMode.level]}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center rounded-md border border-transparent bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

const ManageStockMaster = () => {
  const {
    masters,
    loading,
    getAllMasters,
    addMaster,
    updateMaster,
    deleteMaster,
  } = useStockMasterStore();

  const { items: stockItems } = useStockStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [openCategoryId, setOpenCategoryId] = useState<number | null>(null);
  const [collapsedTypes, setCollapsedTypes] = useState<Set<number>>(
    () => new Set(),
  );
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [saving, setSaving] = useState(false);

  const { can_add, can_update, can_delete } =
    useModuleAccess("stock-master-item");

  useEffect(() => {
    getAllMasters();
  }, [getAllMasters]);

  const tree = useMemo(() => buildTree(masters || []), [masters]);

  const filteredTree = useMemo(() => {
    const query = searchQuery.trim();
    const passesStatus = (master: StockMaster) =>
      statusFilter === "All" ||
      normalizeStatusValue(master.status) === statusFilter;

    return tree
      .map((category) => {
        if (statusFilter === "A" && !passesStatus(category)) {
          return null;
        }

        const categoryMatches = matchesText(category, query);
        const types = category.types
          .map((type) => {
            if (statusFilter === "A" && !passesStatus(type)) {
              return null;
            }

            const typeMatches = matchesText(type, query);
            const subTypes = type.subTypes.filter(
              (subType) =>
                passesStatus(subType) &&
                (categoryMatches || typeMatches || matchesText(subType, query)),
            );

            const includeType =
              statusFilter === "A"
                ? passesStatus(type) &&
                (categoryMatches || typeMatches || !query)
                : (passesStatus(type) &&
                  (categoryMatches || typeMatches || !query)) ||
                subTypes.length > 0;

            return includeType ? { ...type, subTypes } : null;
          })
          .filter(Boolean) as TreeType[];

        const includeCategory =
          statusFilter === "A"
            ? passesStatus(category) && (categoryMatches || !query)
            : (passesStatus(category) && (categoryMatches || !query)) ||
            types.length > 0;

        return includeCategory ? { ...category, types } : null;
      })
      .filter(Boolean) as TreeCategory[];
  }, [searchQuery, statusFilter, tree]);

  const hasActiveSearch = searchQuery.trim().length > 0;

  useEffect(() => {
    if (!filteredTree.length) {
      setOpenCategoryId(null);
      return;
    }

    setOpenCategoryId((current) => {
      const currentStillVisible = filteredTree.some(
        (category) => toMasterId(category.id) === current,
      );
      return currentStillVisible ? current : toMasterId(filteredTree[0].id);
    });
  }, [filteredTree]);

  const openForm = (mode: FormMode) => {
    setFormMode(mode);
  };

  const closeForm = () => setFormMode(null);

  const createPayload = (
    form: MasterFormState,
    parent_id: number | null,
    id?: number,
  ): StockMasterPayload => ({
    ...(id ? { id } : {}),
    parent_id,
    type_name: sanitizeInput(form.type_name.trim()),
    consumable_type: form.consumable_type || null,
    sort_order: form.sort_order === "" ? "" : Number(form.sort_order),
    description: sanitizeInput(form.description.trim()),
    status: form.status,
    unit: form.unit || null,
    location: form.location || null,
    opening_quantity: form.opening_quantity === "" ? null : Number(form.opening_quantity),
  });

  const handleSave = async (form: MasterFormState) => {
    if (!formMode) return;

    const parentId =
      formMode.level === "category"
        ? null
        : formMode.level === "type"
          ? formMode.category?.id
          : formMode.type?.id;

    if (parentId === undefined) {
      handleErrorResponse("Stock Master", "save", "Parent context is missing");
      return;
    }

    setSaving(true);
    try {
      const payload = createPayload(form, parentId, formMode.item?.id);
      if (formMode.mode === "edit") {
        await updateMaster(payload);
        handleSuccessResponse("Stock Master", "updated", null);
      } else {
        await addMaster(payload);
        handleSuccessResponse("Stock Master", "created", null);
      }

      if (formMode.level === "type" && formMode.category) {
        setOpenCategoryId(toMasterId(formMode.category.id));
      }
      if (formMode.level === "sub" && formMode.category && formMode.type) {
        setOpenCategoryId(toMasterId(formMode.category.id));
        setCollapsedTypes((current) => {
          const next = new Set(current);
          next.delete(toMasterId(formMode.type!.id));
          return next;
        });
      }
      closeForm();
    } catch (error) {
      handleErrorResponse(
        "Stock Master",
        formMode.mode === "edit" ? "update" : "create",
        error,
      );
    } finally {
      setSaving(false);
    }
  };

  const childrenCount = (master: StockMaster) =>
    (masters || []).filter(
      (item) => Number(item.parent_id) === Number(master.id),
    ).length;

  const handleDelete = async (master: StockMaster, level: MasterLevel) => {
    const childCount = childrenCount(master);
    const warning =
      childCount > 0
        ? `"${master.type_name}" has ${childCount} child record(s). Delete only if you are sure the hierarchy can be removed.`
        : `Delete ${levelLabel[level]} "${master.type_name}"?`;

    const result = await showConfirmDialog("Are you sure?", warning);

    if (result.isConfirmed) {
      try {
        await deleteMaster(master.id);
        handleSuccessResponse("Stock Master", "deleted", null);
      } catch (error) {
        handleErrorResponse("Stock Master", "delete", error);
      }
    }
  };

  const toggleCategory = (id: number) => {
    const normalizedId = toMasterId(id);
    setOpenCategoryId((current) =>
      current === normalizedId ? null : normalizedId,
    );
  };

  const toggleType = (id: number) => {
    setCollapsedTypes((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setOpenCategoryId(
      (current) =>
        current ?? (filteredTree[0] ? toMasterId(filteredTree[0].id) : null),
    );
    setCollapsedTypes(new Set());
  };

  const collapseAll = () => {
    setOpenCategoryId(null);
    setCollapsedTypes(
      new Set(
        tree.flatMap((category) =>
          category.types.map((type) => toMasterId(type.id)),
        ),
      ),
    );
  };

  if (formMode) {
    return (
      <>
        <StockMasterStatistics masters={masters || []} />
        <MasterForm
          formMode={formMode}
          onCancel={closeForm}
          onSave={handleSave}
          saving={saving || loading}
        />
      </>
    );
  }

  return (
    <div>
      <StockMasterStatistics masters={masters || []} />

      <div className="card mb-5">
        <div className="border-b border-slate-200 dark:border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-850/20">
          <div>
            <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
              Stock Master Tree
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage Categories, Types and Sub-Types used across Stock
              Management.
            </p>
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search category, type or sub-type..."
                className="form-input w-full pe-10"
              />
              <span className="absolute inset-y-0 end-3 flex items-center text-slate-400">
                <i className="mgc_search_line text-lg" />
              </span>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="form-select w-full"
            >
              <option value="All">All Status</option>
              <option value="A">Active only</option>
              <option value="I">Inactive only</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={expandAll}
              className="btn bg-dark/10 text-sm font-medium text-slate-700 hover:bg-dark hover:text-white dark:text-slate-200"
            >
              <i className="mgc_down_line me-2" />
              Expand all
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="btn bg-dark/10 text-sm font-medium text-slate-700 hover:bg-dark hover:text-white dark:text-slate-200"
            >
              <i className="mgc_up_line me-2" />
              Collapse all
            </button>

            <div className="ms-auto hidden items-center gap-4 text-xs text-gray-500 lg:flex">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-success" />
                Category
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                Type
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-warning" />
                Sub-Type
              </span>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card flex justify-center p-8">
          <Preloader />
        </div>
      ) : filteredTree.length === 0 ? (
        <div className="card p-10 text-center text-gray-500 dark:text-gray-400">
          <i className="mgc_search_2_line mb-3 block text-5xl opacity-40" />
          No categories, types or sub-types match your filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTree.map((category) => {
            const isCategoryOpen = openCategoryId === toMasterId(category.id);
            const totalSubTypes = category.types.reduce(
              (sum, type) => sum + type.subTypes.length,
              0,
            );
            const totalCategoryQty = category.types.reduce((sum, type) => {
              if (type.subTypes.length > 0) {
                return sum + type.subTypes.reduce((stSum, st) => stSum + Number(st.opening_quantity || 0), 0);
              }
              return sum + Number(type.opening_quantity || 0);
            }, 0);

            return (
              <div key={category.id} className="card overflow-hidden">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleCategory(category.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      toggleCategory(category.id);
                    }
                  }}
                  className="flex cursor-pointer flex-wrap items-center gap-3 p-4 transition hover:bg-success/10"
                >
                  <i
                    className={`mgc_down_line text-lg text-slate-400 transition ${isCategoryOpen ? "" : "-rotate-90"
                      }`}
                  />
                  <Badge level="category" />
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {category.type_name}
                  </span>

                  <StatusBadge status={category.status} />
                  {category.consumable_type && (
                    <StockEntryTypeBadge type={category.consumable_type} />
                  )}

                  <div className="ms-auto flex flex-wrap items-center gap-2">
                    {isFinanceMaster(category) ? (
                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-300">
                        Total Amount: ₹{totalCategoryQty.toLocaleString("en-IN")}
                      </span>
                    ) : (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                        Total Stock: {totalCategoryQty.toLocaleString()}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {category.types.length} type
                      {category.types.length === 1 ? "" : "s"}
                      {totalSubTypes
                        ? ` · ${totalSubTypes} sub-type${totalSubTypes === 1 ? "" : "s"
                        }`
                        : ""}
                    </span>
                    <div className="flex items-center gap-1">
                      <IconButton
                        title="Add Type"
                        icon="mgc_add_circle_line"
                        tone="success"
                        onClick={() =>
                          openForm({
                            level: "type",
                            mode: "add",
                            category,
                          })
                        }
                      />
                      <IconButton
                        title="Edit Category"
                        icon="mgc_edit_line"
                        onClick={() =>
                          openForm({
                            level: "category",
                            mode: "edit",
                            item: category,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {isCategoryOpen && (
                  <div className="border-t border-gray-200 dark:border-gray-700">
                    {category.description && (
                      <div className="px-11 py-3 text-sm text-gray-500 dark:text-gray-400">
                        {category.description}
                      </div>
                    )}

                    {category.types.length === 0 ? (
                      <div className="px-11 py-4 text-sm text-gray-500 dark:text-gray-400">
                        No types added yet under this category.
                      </div>
                    ) : (
                      category.types.map((type, typeIndex) => {
                        const isTypeOpen =
                          hasActiveSearch ||
                          !collapsedTypes.has(toMasterId(type.id));

                        return (
                          <div
                            key={type.id}
                            className="border-t border-gray-100 first:border-t-0 dark:border-gray-800"
                          >
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleType(type.id)}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" ||
                                  event.key === " "
                                ) {
                                  toggleType(type.id);
                                }
                              }}
                              className="flex cursor-pointer flex-wrap items-center gap-3 px-6 py-3 ps-8 transition hover:bg-primary/10"
                            >
                              <i
                                className={`mgc_down_line text-base text-slate-400 transition ${isTypeOpen ? "" : "-rotate-90"
                                  }`}
                              />
                              <span className="w-8 text-right font-mono text-xs text-slate-400">
                                {typeIndex + 1}
                              </span>
                              <Badge level="type" />
                              <span className="font-medium text-gray-800 dark:text-gray-100">
                                {type.type_name}
                              </span>

                              <StatusBadge status={type.status} />
                              {type.consumable_type && (
                                <StockEntryTypeBadge
                                  type={type.consumable_type}
                                />
                              )}

                              <div className="ms-auto flex flex-wrap items-center gap-2">
                                {(() => {
                                  const isTypeFinance = isFinanceMaster(type) || isFinanceMaster(category) || (type.subTypes.length > 0 && type.subTypes.every(isFinanceMaster));
                                  const typeTotalQty = type.subTypes.length > 0
                                    ? type.subTypes.reduce((sum, st) => sum + Number(st.opening_quantity || 0), 0)
                                    : Number(type.opening_quantity || 0);

                                  if (isTypeFinance) {
                                    return (
                                      <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-300">
                                        Amount: ₹{typeTotalQty.toLocaleString("en-IN")}
                                      </span>
                                    );
                                  }

                                  return (
                                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                      Qty: {typeTotalQty.toLocaleString()} {type.subTypes.length === 0 && type.unit ? type.unit : ""}
                                    </span>
                                  );
                                })()}
                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {type.subTypes.length} sub-type
                                  {type.subTypes.length === 1 ? "" : "s"}
                                </span>
                                <div className="flex items-center gap-1">
                                  {can_add && (
                                    <IconButton
                                      title="Add Sub-Type"
                                      icon="mgc_add_circle_line"
                                      tone="success"
                                      onClick={() =>
                                        openForm({
                                          level: "sub",
                                          mode: "add",
                                          category,
                                          type,
                                        })
                                      }
                                    />
                                  )}
                                  {can_update && (
                                    <IconButton
                                      title="Edit Type"
                                      icon="mgc_edit_line"
                                      onClick={() =>
                                        openForm({
                                          level: "type",
                                          mode: "edit",
                                          category,
                                          item: type,
                                        })
                                      }
                                    />
                                  )}
                                  {can_delete && (
                                    <IconButton
                                      title="Delete Type"
                                      icon="mgc_delete_line"
                                      tone="danger"
                                      onClick={() => handleDelete(type, "type")}
                                    />
                                  )}
                                </div>
                              </div>
                            </div>

                            {isTypeOpen && (
                              <div className="px-6 pb-4 ps-14">
                                {type.subTypes.length === 0 ? (
                                  (() => {
                                    const actualCount = (masters || []).filter(
                                      (m) =>
                                        Number(m.parent_id) === Number(type.id),
                                    ).length;
                                    // eslint-disable-next-line no-console
                                    console.debug("StockMaster: type", {
                                      id: type.id,
                                      subTypesLen: type.subTypes.length,
                                      actualCount,
                                      mastersLen: (masters || []).length,
                                    });
                                    return actualCount === 0 ? (
                                      <div className="rounded bg-slate-50 px-4 py-3 text-sm text-gray-500 dark:bg-slate-800 dark:text-gray-400">
                                        No sub-types added.
                                      </div>
                                    ) : (
                                      <div className="rounded bg-slate-50 px-4 py-3 text-sm text-gray-500 dark:bg-slate-800 dark:text-gray-400">
                                        No sub-types match current filters (
                                        {actualCount} total).
                                      </div>
                                    );
                                  })()
                                ) : (
                                  <div className="overflow-x-hidden rounded border border-gray-200 dark:border-gray-700">
                                    <table className="table-fixed w-full divide-y divide-gray-200 dark:divide-gray-700">
                                      <thead className="bg-slate-50 dark:bg-slate-800">
                                        <tr>
                                          <th className="w-16 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Sr.No
                                          </th>
                                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Sub-Type Name
                                          </th>
                                          <th className="w-36 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Stock Entry Type
                                          </th>
                                          <th className="w-28 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Unit
                                          </th>
                                          <th className="w-28 px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            {isFinanceMaster(type) || isFinanceMaster(category) || (type.subTypes.length > 0 && type.subTypes.every(isFinanceMaster))
                                              ? "Amount"
                                              : "Quantity"}
                                          </th>
                                          <th className="w-28 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Status
                                          </th>
                                          <th className="w-28 px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                                            Actions
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-700 dark:bg-slate-900">
                                        {type.subTypes.map((subType, index) => (
                                          <tr
                                            key={subType.id}
                                            className="hover:bg-slate-50 dark:hover:bg-slate-800"
                                          >
                                            <td className="px-4 py-3 font-mono text-sm text-slate-500">
                                              {index + 1}
                                            </td>
                                            <td className="px-4 py-3">
                                              <div className="flex items-center gap-2">
                                                <Badge level="sub" />
                                                <span className="font-medium text-gray-800 dark:text-gray-100 truncate max-w-[320px]">
                                                  {subType.type_name}
                                                </span>
                                              </div>
                                            </td>
                                            <td className="px-4 py-3">
                                              <StockEntryTypeBadge
                                                type={subType.consumable_type}
                                              />
                                            </td>
                                            <td className="px-4 py-3">
                                              <span className="text-sm text-slate-600 dark:text-slate-300">
                                                {subType.unit || "-"}
                                              </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                              <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                                {isFinanceMaster(subType) || isFinanceMaster(type) || isFinanceMaster(category)
                                                  ? `₹${Number(subType.opening_quantity ?? 0).toLocaleString("en-IN")}`
                                                  : Number(subType.opening_quantity ?? 0).toLocaleString()}
                                              </span>
                                            </td>
                                            <td className="px-4 py-3">
                                              <StatusBadge
                                                status={subType.status}
                                              />
                                            </td>
                                            <td className="px-4 py-3">
                                              <div className="flex justify-center gap-1">
                                                {can_update && (
                                                  <IconButton
                                                    title="Edit Sub-Type"
                                                    icon="mgc_edit_line"
                                                    onClick={() =>
                                                      openForm({
                                                        level: "sub",
                                                        mode: "edit",
                                                        category,
                                                        type,
                                                        item: subType,
                                                      })
                                                    }
                                                  />
                                                )}
                                                {can_delete && (
                                                  <IconButton
                                                    title="Delete Sub-Type"
                                                    icon="mgc_delete_line"
                                                    tone="danger"
                                                    onClick={() =>
                                                      handleDelete(
                                                        subType,
                                                        "sub",
                                                      )
                                                    }
                                                  />
                                                )}
                                              </div>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const StockMasterApp = () => {
  return (
    <>
      <PageBreadcrumb
        title="Stock Master"
        name="Stock Master"
        breadCrumbItems={["Apps", "Stock Master"]}
      />
      <div className="mt-6">
        <ManageStockMaster />
      </div>
    </>
  );
};

export default StockMasterApp;
