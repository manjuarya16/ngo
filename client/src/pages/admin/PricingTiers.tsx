import React, { useEffect, useState } from "react";
import adminApi from "../../lib/adminApi";
import Swal from "sweetalert2";
import { PageBreadcrumb } from "../../components";

interface Plan {
  id: number;
  code: string;
  name: string;
  tagline: string;
  price_inr: number;
  price_usd: number;
  billing_period: string;
  max_users: number;
  max_branches: number;
  description: string;
  features: string[];
  modules: string[];
  is_popular: boolean;
}

const SuperAdminPricingTiers = () => {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [currencyView, setCurrencyView] = useState<"INR" | "USD">("INR");

  // Edit Plan State
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [featureInput, setFeatureInput] = useState("");
  const [moduleInput, setModuleInput] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchPlans = async () => {
    setLoading(true);
    try {
      const response = await adminApi.get("/subscription/plans");
      if (response.data && response.data.success) {
        setPlans(response.data.data);
      }
    } catch (err: any) {
      console.error("Error fetching pricing plans:", err);
      Swal.fire("Error", "Failed to load pricing plans", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const openEditModal = (plan: Plan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      tagline: plan.tagline,
      price_inr: plan.price_inr,
      price_usd: plan.price_usd,
      billing_period: plan.billing_period,
      max_users: plan.max_users,
      max_branches: plan.max_branches,
      description: plan.description,
      features: Array.isArray(plan.features) ? [...plan.features] : [],
      modules: Array.isArray(plan.modules) ? [...plan.modules] : [],
      is_popular: plan.is_popular,
    });
  };

  const handleAddFeature = () => {
    if (!featureInput.trim()) return;
    setFormData((prev: any) => ({
      ...prev,
      features: [...prev.features, featureInput.trim()],
    }));
    setFeatureInput("");
  };

  const handleRemoveFeature = (idx: number) => {
    setFormData((prev: any) => ({
      ...prev,
      features: prev.features.filter((_: any, i: number) => i !== idx),
    }));
  };

  const handleAddModule = () => {
    if (!moduleInput.trim()) return;
    setFormData((prev: any) => ({
      ...prev,
      modules: [...prev.modules, moduleInput.trim()],
    }));
    setModuleInput("");
  };

  const handleRemoveModule = (idx: number) => {
    setFormData((prev: any) => ({
      ...prev,
      modules: prev.modules.filter((_: any, i: number) => i !== idx),
    }));
  };

  const handleSavePlan = async () => {
    if (!editingPlan) return;
    setSaving(true);
    try {
      const response = await adminApi.put(`/admin/pricing-tiers/${editingPlan.id}`, formData);
      if (response.data && response.data.success) {
        Swal.fire("Saved!", "Pricing tier details updated successfully.", "success");
        setEditingPlan(null);
        fetchPlans();
      }
    } catch (err: any) {
      console.error("Error updating plan:", err);
      Swal.fire("Error", err.response?.data?.message || "Failed to update pricing tier", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageBreadcrumb title="Pricing Tiers" name="Pricing Tiers" breadCrumbItems={["Super Admin", "Pricing Tiers"]} />

      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <div>
          <h4 className="text-slate-900 dark:text-slate-200 text-xl font-semibold">SaaS Pricing Tiers & Packages</h4>
          <p className="text-sm text-gray-500 mt-1">
            Configure pricing plans in INR and USD, customize module listings, and update feature tiers.
          </p>
        </div>

        {/* Currency Switcher */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
          <button
            type="button"
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              currencyView === "INR"
                ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
            }`}
            onClick={() => setCurrencyView("INR")}
          >
            🇮🇳 INR (₹)
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              currencyView === "USD"
                ? "bg-white dark:bg-slate-700 text-primary shadow-y-sm"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
            }`}
            onClick={() => setCurrencyView("USD")}
          >
            🇺🇸 USD ($)
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      {loading ? (
        <div className="flex justify-center items-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`card flex flex-col justify-between p-6 relative rounded-2xl border transition-all ${
                plan.is_popular
                  ? "border-amber-400 shadow-md ring-2 ring-amber-400/20"
                  : "border-gray-200 dark:border-gray-700"
              }`}
            >
              {plan.is_popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-500 text-white text-[11px] font-bold uppercase tracking-wider py-0.5 px-3 rounded-full flex items-center gap-1 shadow-sm">
                  ★ Most Popular
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-2">
                  <h5 className="text-xl font-bold text-slate-900 dark:text-slate-100">{plan.name}</h5>
                  <button
                    type="button"
                    className="text-xs text-primary hover:text-primary-700 font-semibold border border-primary/30 rounded px-2 py-1 hover:bg-primary/10 transition-all flex items-center gap-1"
                    onClick={() => openEditModal(plan)}
                  >
                    <i className="mgc_edit_line text-xs"></i> Edit Plan
                  </button>
                </div>

                <p className="text-xs text-gray-500 mb-4 font-medium">{plan.tagline || "For NGOs"}</p>

                {/* Price Display */}
                <div className="mb-4">
                  {Number(plan.price_inr) > 0 ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                        {currencyView === "USD" ? `$${Number(plan.price_usd)}` : `₹${Number(plan.price_inr).toLocaleString()}`}
                      </span>
                      <span className="text-xs text-gray-500 font-medium">/{plan.billing_period}</span>
                    </div>
                  ) : plan.code === "free_trial" ? (
                    <div className="text-2xl font-extrabold text-amber-600">Free Trial</div>
                  ) : (
                    <div className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">Custom</div>
                  )}
                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">{plan.description}</p>
                </div>

                {/* Features List */}
                <div className="border-t border-gray-100 dark:border-gray-700 pt-4 mb-4">
                  <h6 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">What's Included:</h6>
                  <ul className="space-y-2">
                    {(plan.features || []).map((feat, idx) => (
                      <li key={idx} className="flex items-start text-xs text-gray-700 dark:text-gray-300 gap-2">
                        <i className="mgc_check_line text-amber-500 text-sm flex-shrink-0 mt-0.5"></i>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Included Modules Listing */}
                {(plan.modules || []).length > 0 && (
                  <div className="border-t border-gray-100 dark:border-gray-700 pt-3">
                    <h6 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">Module Access:</h6>
                    <div className="flex flex-wrap gap-1.5">
                      {plan.modules.map((mod, idx) => (
                        <span key={idx} className="bg-primary/10 text-primary text-[10px] font-semibold px-2 py-0.5 rounded">
                          {mod}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 text-center">
                <span className="text-xs text-gray-400">
                  {plan.max_users === -1 ? "Unlimited Users" : `Up to ${plan.max_users} Users`} • {plan.max_branches === -1 ? "Unlimited Branches" : `${plan.max_branches} Branch(es)`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl max-w-2xl w-full p-6 my-8 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 pb-3 mb-4">
              <h5 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <i className="mgc_edit_line text-primary"></i> Edit Pricing Tier: {editingPlan.name}
              </h5>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 text-xl"
                onClick={() => setEditingPlan(null)}
              >
                &times;
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Plan Name</label>
                  <input
                    type="text"
                    className="form-input text-sm w-full"
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Tagline</label>
                  <input
                    type="text"
                    className="form-input text-sm w-full"
                    value={formData.tagline || ""}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Price (INR ₹)</label>
                  <input
                    type="number"
                    className="form-input text-sm w-full"
                    value={formData.price_inr ?? 0}
                    onChange={(e) => setFormData({ ...formData, price_inr: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Price (USD $)</label>
                  <input
                    type="number"
                    className="form-input text-sm w-full"
                    value={formData.price_usd ?? 0}
                    onChange={(e) => setFormData({ ...formData, price_usd: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Billing Period</label>
                  <input
                    type="text"
                    className="form-input text-sm w-full"
                    value={formData.billing_period || "Year"}
                    onChange={(e) => setFormData({ ...formData, billing_period: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Max Users (-1 for unlimited)</label>
                  <input
                    type="number"
                    className="form-input text-sm w-full"
                    value={formData.max_users ?? 10}
                    onChange={(e) => setFormData({ ...formData, max_users: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Max Branches (-1 for unlimited)</label>
                  <input
                    type="number"
                    className="form-input text-sm w-full"
                    value={formData.max_branches ?? 1}
                    onChange={(e) => setFormData({ ...formData, max_branches: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Plan Description</label>
                <textarea
                  className="form-input text-sm w-full"
                  rows={2}
                  value={formData.description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                ></textarea>
              </div>

              {/* Feature Checklist Editor */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Features Included</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    className="form-input text-sm flex-1"
                    placeholder="e.g. Beneficiary & donor management"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddFeature(); } }}
                  />
                  <button
                    type="button"
                    className="btn bg-primary text-white text-xs px-3 py-1.5 rounded hover:bg-primary-600"
                    onClick={handleAddFeature}
                  >
                    Add Feature
                  </button>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto bg-gray-50 dark:bg-gray-700/50 p-2.5 rounded-lg">
                  {(formData.features || []).map((feat: string, idx: number) => (
                    <div key={idx} className="flex justify-between items-center text-xs bg-white dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-600">
                      <span>{feat}</span>
                      <button
                        type="button"
                        className="text-rose-500 hover:text-rose-700 ml-2"
                        onClick={() => handleRemoveFeature(idx)}
                      >
                        <i className="mgc_delete_2_line"></i>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modules Listing Editor */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Module Access Listing</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    className="form-input text-sm flex-1"
                    placeholder="e.g. Stock Management"
                    value={moduleInput}
                    onChange={(e) => setModuleInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddModule(); } }}
                  />
                  <button
                    type="button"
                    className="btn bg-indigo-600 text-white text-xs px-3 py-1.5 rounded hover:bg-indigo-700"
                    onClick={handleAddModule}
                  >
                    Add Module
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 bg-gray-50 dark:bg-gray-700/50 p-2.5 rounded-lg">
                  {(formData.modules || []).map((mod: string, idx: number) => (
                    <span key={idx} className="inline-flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-xs px-2 py-1 rounded">
                      {mod}
                      <button
                        type="button"
                        className="text-gray-400 hover:text-rose-500 ml-1"
                        onClick={() => handleRemoveModule(idx)}
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_popular"
                  className="form-checkbox text-primary rounded"
                  checked={!!formData.is_popular}
                  onChange={(e) => setFormData({ ...formData, is_popular: e.target.checked })}
                />
                <label htmlFor="is_popular" className="text-xs font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
                  Mark as "Most Popular" Plan
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                className="btn border border-gray-300 text-gray-700 text-sm px-4 py-2 rounded hover:bg-gray-100"
                onClick={() => setEditingPlan(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn bg-primary text-white text-sm px-4 py-2 rounded hover:bg-primary-600 disabled:opacity-50"
                disabled={saving}
                onClick={handleSavePlan}
              >
                {saving ? "Saving..." : "Save Pricing Plan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SuperAdminPricingTiers;
