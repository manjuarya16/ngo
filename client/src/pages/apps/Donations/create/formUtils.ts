import { useState, useEffect, useCallback, ChangeEvent } from "react";
import { getStates, getCities } from "@/services/commonService";

export const useLocationDropdowns = () => {
  const [states, setStates] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [selectedStateId, setSelectedStateId] = useState<string>("");

  useEffect(() => {
    getStates()
      .then((response) => {
        const stateOptions = (response.data.data || []).map((state: any) => ({
          id: state.id,
          label: state.name || state.state || state.value || String(state.id),
          value: String(state.id),
        }));
        const uniqueStates = Array.from(
          new Map(stateOptions.map((s: any) => [s.id, s])).values(),
        ) as any[];
        setStates(uniqueStates);
      })
      .catch(() => setStates([]));
  }, []);

  useEffect(() => {
    if (!selectedStateId) return;
    getCities(Number(selectedStateId))
      .then((response) => {
        const cityOptions = (response.data.data || []).map((city: any) => ({
          id: city.id,
          label: city.name || city.city || city.city_name || city.value || "",
          value: String(city.id),
        }));
        const uniqueCities = Array.from(
          new Map(cityOptions.map((c: any) => [c.id, c])).values(),
        ) as any[];
        setCities(uniqueCities);
      })
      .catch(() => setCities([]));
  }, [selectedStateId]);

  return {
    states,
    cities,
    selectedStateId,
    setSelectedStateId,
    setStates,
    setCities,
  };
};

export const createHandleChange = (
  setFormData: (fn: any) => void,
  errors: Record<string, string> = {},
  setErrors?: (fn: any) => void,
) => {
  return (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target as any;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
    if (setErrors && errors && errors[name]) {
      setErrors((prev: any) => {
        const n = { ...prev };
        delete n[name];
        return n;
      });
    }
  };
};

export const createHandleNestedChange = (setFormData: (fn: any) => void) => {
  return (section: string) =>
    (
      e: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      const { name, value, type } = e.target as any;
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev: any) => ({
        ...prev,
        [section]: {
          ...(prev[section] || {}),
          [name]: type === "checkbox" ? checked : value,
        },
      }));
    };
};

export const createDonorSelectHandler = (
  setFormData: (fn: any) => void,
  setDonorId: (value: number | string | null) => void,
  donors: any[],
  errors: Record<string, string>,
  setErrors: (fn: any) => void,
) => {
  return (e: ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    setDonorId(selectedId || null);
    if (selectedId) {
      const selectedDonor = donors.find(
        (donor: any) => String(donor.id) === selectedId,
      );
      if (selectedDonor) {
        setFormData((prev: any) => ({
          ...prev,
          donor_name: selectedDonor.donor_name || prev.donor_name,
          organization: selectedDonor.organization || prev.organization,
        }));
      }
    }
    if (errors.donor_name) {
      setErrors((prev: any) => {
        const n = { ...prev };
        delete n.donor_name;
        return n;
      });
    }
  };
};

export const createStateSelectHandler = (
  setSelectedStateId: (value: string) => void,
  setFormData: (fn: any) => void,
  states: { label: string; value: string }[],
) => {
  return (e: ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    const selectedState = states.find((item) => item.value === selectedId);
    setSelectedStateId(selectedId);
    setFormData((prev: any) => ({
      ...prev,
      contact_kyc: {
        ...(prev.contact_kyc || {}),
        state: selectedState?.label ?? "",
        city: "",
      },
    }));
  };
};

export const createCitySelectHandler = (setFormData: (fn: any) => void) => {
  return (e: ChangeEvent<HTMLSelectElement>) => {
    const cityName = e.target.value;
    setFormData((prev: any) => ({
      ...prev,
      contact_kyc: {
        ...(prev.contact_kyc || {}),
        city: cityName,
      },
    }));
  };
};

export default {
  useLocationDropdowns,
  createHandleChange,
  createHandleNestedChange,
  createDonorSelectHandler,
  createStateSelectHandler,
  createCitySelectHandler,
};
