import React, { useState, useEffect } from "react";
import { PersonalInfo, PersonalInfoTabProps } from "@/interface/beneficiaryInterface";
import {
  dropdownService,
  DropdownOption,
} from "../../services/dropdownService";
import PhotoUploader from "../FileUploader/PhotoUploader";

const PersonalInfoTab: React.FC<PersonalInfoTabProps> = ({
  data,
  onUpdate,
  errors = {},
  onClearError,
}) => {
  const [genders, setGenders] = useState<DropdownOption[]>([]);
  const [maritalStatuses, setMaritalStatuses] = useState<DropdownOption[]>([]);
  const [religions, setReligions] = useState<DropdownOption[]>([]);
  const [castes, setCastes] = useState<DropdownOption[]>([]);
  const [languages, setLanguages] = useState<DropdownOption[]>([]);
  const [nationalities, setNationalities] = useState<DropdownOption[]>([]);
  const [bloodGroups, setBloodGroups] = useState<DropdownOption[]>([]);
  const [vulnerabilities, setVulnerabilities] = useState<DropdownOption[]>([]);
  const [states, setStates] = useState<DropdownOption[]>([]);
  const [cities, setCities] = useState<DropdownOption[]>([]);
  const [idTypes, setIdTypes] = useState<DropdownOption[]>([]);
  const [entityTypes, setEntityTypes] = useState<DropdownOption[]>([]);
  const [orgTypes, setOrgTypes] = useState<DropdownOption[]>([]);
  const [occupations, setOccupations] = useState<DropdownOption[]>([]);

  useEffect(() => {
    loadAllDropdowns();
  }, []);

  // If editing and a state is already selected, load cities for that state
  useEffect(() => {
    const loadCitiesForState = async () => {
      if (data.state_id) {
        const citiesList = await dropdownService.getCitiesByState(
          Number(data.state_id),
        );
        setCities(citiesList);
      }
    };

    loadCitiesForState();
  }, [data.state_id]);

  const loadAllDropdowns = async () => {
    const [
      gendersList,
      maritalList,
      religionList,
      casteList,
      languageList,
      nationalityList,
      bloodGroupList,
      vulnerabilityList,
      idTypeList,
      statesList,
      entityTypesList,
      orgTypesList,
      occupationsList,
    ] = await Promise.all([
      dropdownService.getDropdownsByCategory("Gender"),
      dropdownService.getDropdownsByCategory("Marital Status"),
      dropdownService.getDropdownsByCategory("Religion"),
      dropdownService.getDropdownsByCategory("Caste Category"),
      dropdownService.getDropdownsByCategory("Mother Tongue"),
      dropdownService.getDropdownsByCategory("Nationality"),
      dropdownService.getDropdownsByCategory("Blood Group"),
      dropdownService.getDropdownsByCategory("Vulnerability Type"),
      dropdownService.getDropdownsByCategory("ID Type"),
      dropdownService.getStates(),
      dropdownService.getDropdownsByCategory("Entity Type"),
      dropdownService.getDropdownsByCategory("Organization Type"),
      dropdownService.getDropdownsByCategory("Occupation Status"),
    ]);

    setGenders(gendersList);
    setMaritalStatuses(maritalList);
    setReligions(religionList);
    setCastes(casteList);
    setLanguages(languageList);
    setNationalities(nationalityList);
    setBloodGroups(bloodGroupList);
    setVulnerabilities(vulnerabilityList);
    setIdTypes(idTypeList);
    setStates(statesList);
    setEntityTypes(entityTypesList);
    setOrgTypes(orgTypesList);
    setOccupations(occupationsList);

    const personOpt = entityTypesList.find((t: DropdownOption) => t.label === "Person");
    if (personOpt && !data.entity_type) {
      onUpdate({ entity_type: personOpt.id });
    }
  };

  const computeAge = (dobStr?: string) => {
    if (!dobStr) return "";
    const dob = new Date(dobStr);
    if (isNaN(dob.getTime())) return "";
    const now = new Date();
    let age = now.getFullYear() - dob.getFullYear();
    const m = now.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) {
      age--;
    }
    return String(age);
  };

  const todayDate = () => new Date().toISOString().slice(0, 10);

  const sanitizeOrgName = (value: string) =>
    value.replace(/[^A-Za-z0-9&().\s-]/g, "").replace(/\s{2,}/g, " ").trimStart();

  const sanitizeMobileNumber = (value: string) =>
    value.replace(/\D/g, "").slice(0, 10);

  const clampRegistrationDate = (value: string) => {
    const normalized = value.slice(0, 10);
    const dateValue = new Date(normalized);
    if (isNaN(dateValue.getTime())) return "";
    const maxDate = todayDate();
    return normalized > maxDate ? maxDate : normalized;
  };

  const handleStateChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const stateId = Number(e.target.value);
    onUpdate({ state_id: stateId });
    if (stateId) {
      const citiesList = await dropdownService.getCitiesByState(stateId);
      setCities(citiesList);
    } else {
      setCities([]);
    }
  };

  const isOrg =
    entityTypes.find((opt) => String(opt.id) === String(data.entity_type))?.label ===
      "Organization" || String(data.entity_type) === "266";

  console.log("PersonalInfoTab rendering: entity_type =", data.entity_type, "isOrg =", isOrg, "entityTypes =", entityTypes);

  return (
    <div className="card p-6">
      <h3 className="font-semibold mb-6">
        {isOrg ? "Organization Information" : "Personal Information"}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Entity Type Dropdown */}
        <div className="col-span-2">
          <label className="block text-sm font-medium mb-1">
            Entity <span className="text-red-500 ms-1">*</span>
          </label>
          <select
            className={`form-input w-full ${errors.entity_type ? "border-red-500" : ""}`}
            value={data.entity_type !== null && data.entity_type !== undefined ? String(data.entity_type) : ""}
            onChange={(e) => {
              onUpdate({ entity_type: e.target.value || null });
              onClearError?.("entity_type");
            }}
          >
            <option value="" disabled>Select Entity Type</option>
            {entityTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.entity_type && (
            <p className="text-red-500 text-sm mt-1">{errors.entity_type}</p>
          )}
        </div>
        {/* Name Fields */}
        {isOrg ? (
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">Organization Name <span className="text-red-500 ms-1">*</span></label>
            <input
              type="text"
              className={`form-input w-full ${errors.first_name ? "border-red-500" : ""}`}
              pattern="^[A-Za-z0-9&(). -]+$"
              value={data.first_name || ""}
              onChange={(e) => { onUpdate({ first_name: sanitizeOrgName(e.target.value) }); onClearError?.("first_name"); }}
              onBlur={(e) => onUpdate({ first_name: sanitizeOrgName(e.target.value) })}
            />
            {errors.first_name && (
              <p className="text-red-500 text-sm mt-1">{errors.first_name}</p>
            )}
          </div>
        ) : (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">First Name <span className="text-red-500 ms-1">*</span></label>
              <input
                type="text"
                className={`form-input w-full ${errors.first_name ? "border-red-500" : ""}`}
                value={data.first_name}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Tab") e.preventDefault();
                }}
                onPaste={(e) => {
                  const text = e.clipboardData?.getData("text") || "";
                  const cleaned = text.replace(/\s+/g, "");
                  e.preventDefault();
                  onUpdate({ first_name: cleaned });
                  onClearError?.("first_name");
                }}
                onChange={(e) => { const v = e.target.value.replace(/\s+/g, ""); onUpdate({ first_name: v }); onClearError?.("first_name"); }}
              />
              {errors.first_name && (
                <p className="text-red-500 text-sm mt-1">{errors.first_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Middle Name</label>
              <input
                type="text"
                className={`form-input w-full ${errors.middle_name ? "border-red-500" : ""}`}
                value={data.middle_name || ""}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Tab") e.preventDefault();
                }}
                onPaste={(e) => {
                  const text = e.clipboardData?.getData("text") || "";
                  const cleaned = text.replace(/\s+/g, "");
                  e.preventDefault();
                  onUpdate({ middle_name: cleaned });
                }}
                onChange={(e) => onUpdate({ middle_name: e.target.value.replace(/\s+/g, "") })}
              />
              {errors.middle_name && (
                <p className="text-red-500 text-sm mt-1">{errors.middle_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Last Name <span className="text-red-500 ms-1">*</span></label>
              <input
                type="text"
                className={`form-input w-full ${errors.last_name ? "border-red-500" : ""}`}
                value={data.last_name}
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Tab") e.preventDefault();
                }}
                onPaste={(e) => {
                  const text = e.clipboardData?.getData("text") || "";
                  const cleaned = text.replace(/\s+/g, "");
                  e.preventDefault();
                  onUpdate({ last_name: cleaned });
                  onClearError?.("last_name");
                }}
                onChange={(e) => { const v = e.target.value.replace(/\s+/g, ""); onUpdate({ last_name: v }); onClearError?.("last_name"); }}
              />
              {errors.last_name && (
                <p className="text-red-500 text-sm mt-1">{errors.last_name}</p>
              )}
            </div>
          </>
        )}

        {!isOrg && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">
                Date of Birth <span className="text-red-500 ms-1">*</span>
              </label>
              <input
                type="date"
                className={`form-input w-full ${errors.date_of_birth ? "border-red-500" : ""}`}
                value={data.date_of_birth || ""}
                onChange={(e) => { onUpdate({ date_of_birth: e.target.value }); onClearError?.("date_of_birth"); }}
              />
              {errors.date_of_birth && (
                <p className="text-red-500 text-sm mt-1">{errors.date_of_birth}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Age</label>
              <input
                type="number"
                className="form-input w-full"
                value={computeAge(data.date_of_birth)}
                readOnly
              />
            </div>

            {/* Dropdowns */}
            <div>
              <label className="block text-sm font-medium mb-1">Gender <span className="text-red-500 ms-1">*</span></label>
              <select
                className={`form-input w-full ${errors.gender ? "border-red-500" : ""}`}
                value={data.gender || ""}
                onChange={(e) => {
                  onUpdate({ gender: Number(e.target.value) || null });
                  onClearError?.("gender");
                }}
              >
                <option value="" disabled>Select Gender</option>
                {genders.map((gender) => (
                  <option key={gender.id} value={gender.id}>
                    {gender.label}
                  </option>
                ))}
              </select>
              {errors.gender && (
                <p className="text-red-500 text-sm mt-1">{errors.gender}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Marital Status
              </label>
              <select
                className="form-input w-full"
                value={data.marital_status || ""}
                onChange={(e) =>
                  onUpdate({ marital_status: Number(e.target.value) || null })
                }
              >
                <option value="" disabled>Select Marital Status</option>
                {maritalStatuses.map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Religion</label>
              <select
                className="form-input w-full"
                value={data.religion || ""}
                onChange={(e) => onUpdate({ religion: e.target.value || null })}
              >
                <option value="" disabled>Select Religion</option>
                {religions.map((religion) => (
                  <option key={religion.id} value={religion.label}>
                    {religion.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Caste Category
              </label>
              <select
                className="form-input w-full"
                value={data.caste_category || ""}
                onChange={(e) =>
                  onUpdate({ caste_category: Number(e.target.value) || null })
                }
              >
                <option value="" disabled>Select Caste Category</option>
                {castes.map((caste) => (
                  <option key={caste.id} value={caste.id}>
                    {caste.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Mother Tongue
              </label>
              <select
                className="form-input w-full"
                value={data.mother_tongue || ""}
                onChange={(e) =>
                  onUpdate({ mother_tongue: e.target.value || null })
                }
              >
                <option value="" disabled>Select Mother Tongue</option>
                {languages.map((lang) => (
                  <option key={lang.id} value={lang.label}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Blood Group</label>
              <select
                className="form-input w-full"
                value={data.blood_group || ""}
                onChange={(e) =>
                  onUpdate({ blood_group: Number(e.target.value) || null })
                }
              >
                <option value="" disabled>Select Blood Group</option>
                {bloodGroups.map((blood) => (
                  <option key={blood.id} value={blood.id}>
                    {blood.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">
            Vulnerability Type
          </label>
          <select
            className="form-input w-full"
            value={data.vulnerability_type !== null && data.vulnerability_type !== undefined ? String(data.vulnerability_type) : ""}
            onChange={(e) =>
              onUpdate({ vulnerability_type: e.target.value ? Number(e.target.value) : null })
            }
          >
          <option value="" disabled>Select Vulnerability Type</option>
            {vulnerabilities.map((vuln) => (
              <option key={vuln.id} value={vuln.id}>
                {vuln.label}
              </option>
            ))}
          </select>
        </div>



        {isOrg && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1">
                Registration / Reg. No.
              </label>
              <input
                type="text"
                className={`form-input w-full ${errors.registration_no ? "border-red-500" : ""}`}
                value={data.registration_no || ""}
                onChange={(e) => onUpdate({ registration_no: e.target.value })}
              />
              {errors.registration_no && (
                <p className="text-red-500 text-sm mt-1">{errors.registration_no}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Date of Registration
              </label>
              <input
                type="date"
                className={`form-input w-full ${errors.registration_date ? "border-red-500" : ""}`}
                max={todayDate()}
                value={data.registration_date || ""}
                onChange={(e) => onUpdate({ registration_date: clampRegistrationDate(e.target.value) })}
              />
              {errors.registration_date && (
                <p className="text-red-500 text-sm mt-1">{errors.registration_date}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Organization Type
              </label>
              <select
                className="form-input w-full"
                value={data.organization_type || ""}
                onChange={(e) =>
                  onUpdate({ organization_type: Number(e.target.value) || null })
                }
              >
                <option value="" disabled>Select Organization Type</option>
                {orgTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Sector / Focus Area
              </label>
              <select
                className="form-input w-full"
                value={data.occupation_id || ""}
                onChange={(e) =>
                  onUpdate({ occupation_id: Number(e.target.value) || null })
                }
              >
                <option value="" disabled>Select Sector / Focus Area</option>
                {occupations.map((occ) => (
                  <option key={occ.id} value={occ.id}>
                    {occ.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {!isOrg && (
          <div>
            <label className="block text-sm font-medium mb-1">Nationality</label>
            <select
              className="form-input w-full"
              value={data.nationality || ""}
              onChange={(e) => onUpdate({ nationality: e.target.value || null })}
            >
              <option value="" disabled>Select Nationality</option>
              {nationalities.map((nation) => (
                <option key={nation.id} value={nation.label}>
                  {nation.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Contact & Location */}
        <div>
          <label className="block text-sm font-medium mb-1">
            {isOrg ? "Contact Person Mobile No." : "Mobile No."}{" "}
            <span className="text-red-500 ms-1">*</span>
          </label>
          <input
            type="tel"
            className={`form-input w-full ${errors.mobile_no ? "border-red-500" : ""}`}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={10}
            value={data.mobile_no || ""}
            onChange={(e) => {
              const digits = sanitizeMobileNumber(e.target.value);
              onUpdate({ mobile_no: digits });
              if (!digits || /^[6-9]\d{9}$/.test(digits)) onClearError?.("mobile_no");
            }}
            onBlur={(e) => {
              const val = e.target.value;
              if (val && !/^[6-9]\d{9}$/.test(val)) {
                // error will show via parent errors prop on submit; no local state here
              } else {
                onClearError?.("mobile_no");
              }
            }}
          />
          {errors.mobile_no && (
            <p className="text-red-500 text-sm mt-1">{errors.mobile_no}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            className={`form-input w-full ${errors.email ? "border-red-500" : ""}`}
            value={data.email || ""}
            onChange={(e) => onUpdate({ email: e.target.value })}
          />
          {errors.email && (
            <p className="text-red-500 text-sm mt-1">{errors.email}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Village</label>
          <input
            type="text"
            className={`form-input w-full ${errors.village ? "border-red-500" : ""}`}
            value={data.village || ""}
            onChange={(e) => onUpdate({ village: e.target.value })}
          />
          {errors.village && (
            <p className="text-red-500 text-sm mt-1">{errors.village}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">State</label>
          <select
            className={`form-input w-full ${errors.state_id ? "border-red-500" : ""}`}
            value={data.state_id || ""}
            onChange={handleStateChange}
          >
            <option value="" disabled>Select State</option>
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">City</label>
          <select
            className="form-input w-full"
            value={data.city_id || ""}
            onChange={(e) =>
              onUpdate({ city_id: Number(e.target.value) || null })
            }
          >
            <option value="" disabled>Select City</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Taluka / Block
          </label>
          <input
            type="text"
            className={`form-input w-full ${errors.taluka ? "border-red-500" : ""}`}
            value={data.taluka || ""}
            onChange={(e) => onUpdate({ taluka: e.target.value })}
          />
          {errors.taluka && (
            <p className="text-red-500 text-sm mt-1">{errors.taluka}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Pincode</label>
          <input
            type="text"
            className={`form-input w-full ${errors.pincode ? "border-red-500" : ""}`}
            value={data.pincode || ""}
            onChange={(e) => onUpdate({ pincode: e.target.value })}
          />
          {errors.pincode && (
            <p className="text-red-500 text-sm mt-1">{errors.pincode}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Address Line 1
          </label>
          <input
            type="text"
            className={`form-input w-full ${errors.address_line1 ? "border-red-500" : ""}`}
            placeholder="House no., street, locality"
            value={data.address_line1 || ""}
            onChange={(e) => onUpdate({ address_line1: e.target.value })}
          />
          {errors.address_line1 && (
            <p className="text-red-500 text-sm mt-1">{errors.address_line1}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Languages Known
          </label>
          <input
            type="text"
            className={`form-input w-full ${errors.languages_known ? "border-red-500" : ""}`}
            placeholder="e.g., Marathi, Hindi, English"
            value={data.languages_known || ""}
            onChange={(e) => onUpdate({ languages_known: e.target.value })}
          />
          {errors.languages_known && (
            <p className="text-red-500 text-sm mt-1">{errors.languages_known}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">ID Type</label>
          <select
            className="form-input w-full"
            value={data.id_type || ""}
            onChange={(e) =>
              onUpdate({ id_type: Number(e.target.value) || null })
            }
          >
            <option value="" disabled>Select ID Type</option>
            {idTypes.map((it) => (
              <option key={it.id} value={it.id}>
                {it.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">ID Number</label>
          <input
            type="text"
            className={`form-input w-full ${errors.id_number ? "border-red-500" : ""}`}
            value={data.id_number || ""}
            onChange={(e) => onUpdate({ id_number: e.target.value })}
          />
          {errors.id_number && (
            <p className="text-red-500 text-sm mt-1">{errors.id_number}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            className="form-input w-full"
            value={data.status || "Active"}
            onChange={(e) => onUpdate({ status: e.target.value })}
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Under Review">Under Review</option>
          </select>
        </div>

        {/* Removed latitude/longitude, BPL, housing, water, toilet, monthly income per request */}
      </div>

      {/* Photo Upload Section */}
      <div className="mt-6 border-t pt-6">
        <h4 className="font-semibold mb-4">Photo Upload</h4>
        <div className="max-w-md">
          <PhotoUploader
            onPhotoChange={(base64) => onUpdate({ photo_url: base64 })}
            currentPhoto={data.photo_url}
            preview={data.photo_url}
          />
        </div>
      </div>
    </div>
  );
};

export default PersonalInfoTab;
