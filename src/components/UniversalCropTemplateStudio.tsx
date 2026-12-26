"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  Sprout,
  TreePine,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  CloudRain,
  Wind,
  Smartphone,
  Search,
  Sparkles,
  Radio,
  Bell,
  Clock,
  Droplets,
  Layers,
  Globe,
} from "lucide-react";
import {
  APPLE_BEARING_PRESET,
  APPLE_ROOTSTOCKS,
  AREA_UNIT_LIST,
  BroadcastRuleConfig,
  CROP_HINDI_MAP,
  CropCategory,
  CultivarEntry,
  CultivarRole,
  DEFAULT_BROADCAST_CONFIG,
  KIWI_BEARING_PRESET,
  MaturityClass,
  PERENNIAL_CROPS_CATALOG,
  PERENNIAL_ESTABLISHMENT_PRESET,
  PREVIEW_PERSONAS,
  REGIONAL_AREA_UNITS,
  RegionalAreaUnit,
  SEASONAL_CROPS_CATALOG,
  TOMATO_DAT_PRESET,
  UniversalCropTemplateMeta,
  UniversalStageMilestone,
  WHEAT_SEASONAL_PRESET,
  calculateOrchardMetrics,
  calculateScaledAreaDose,
  getCuratedCultivarsForCrop,
  renderAdvisoryTokens,
  toSquareMeters,
} from "@/lib/universalCropTemplate";

export interface StudioCropPayload {
  id?: string;
  cropName: string;
  name: string;
  variety: string;
  varieties: string[];
  rootStock?: string;
  cultivationArea?: string;
  season: "Rabi" | "Kharif" | "Zaid" | "Annual";
  durationDays: number;
  sowingWindow: string;
  defaultSoil: string;
  defaultIrrigation: string;
  badge: string;
  targetYieldQuintals: string;
  irrigationThresholdMoisture: number;
  majorDiseases: string[];
  pauFungicidePrescription: string;
  growthTimeline: UniversalStageMilestone[];
  dos: string[];
  donts: string[];
  universalMeta: UniversalCropTemplateMeta;
}

interface UniversalCropTemplateStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: StudioCropPayload) => void;
  editingCrop?: (Partial<StudioCropPayload> & { id?: string }) | null;
  soilTypes: string[];
  irrigationTypes: string[];
}

export default function UniversalCropTemplateStudio({
  isOpen,
  onClose,
  onSave,
  editingCrop,
  soilTypes,
  irrigationTypes,
}: UniversalCropTemplateStudioProps) {
  const existingMeta = editingCrop?.universalMeta;

  // Step navigation
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Identity & Archetype
  const [cropCategory, setCropCategory] = useState<CropCategory>(
    existingMeta?.cropCategory || "SEASONAL"
  );
  const [cropName, setCropName] = useState(editingCrop?.cropName || editingCrop?.name || "");
  const [cropNameHi, setCropNameHi] = useState(
    existingMeta?.cropNameHi || CROP_HINDI_MAP[editingCrop?.cropName || ""] || ""
  );
  const [defaultAreaUnit, setDefaultAreaUnit] = useState<RegionalAreaUnit>(
    existingMeta?.defaultAreaUnit ||
      (existingMeta?.cropCategory === "PERENNIAL_HORTICULTURE" ? "NALI" : "BIGHA_PUCCA")
  );
  const [season, setSeason] = useState<"Rabi" | "Kharif" | "Zaid" | "Annual">(
    editingCrop?.season || "Rabi"
  );
  const [defaultSoil, setDefaultSoil] = useState(editingCrop?.defaultSoil || soilTypes[0] || "Alluvial Loam");
  const [defaultIrrigation, setDefaultIrrigation] = useState(
    editingCrop?.defaultIrrigation || irrigationTypes[0] || "Drip / Micro-Irrigation"
  );
  const [badge, setBadge] = useState(editingCrop?.badge || "Universal Standard");
  const [sowingWindow, setSowingWindow] = useState(editingCrop?.sowingWindow || "");

  // Step 2: Lifecycle & Dynamic Varieties
  const [anchorType, setAnchorType] = useState(
    existingMeta?.anchorType ||
      (existingMeta?.cropCategory === "PERENNIAL_HORTICULTURE" ? "PHENOLOGY_BIOFIX" : "SOWING_DAS")
  );
  const [durationDays, setDurationDays] = useState<number>(editingCrop?.durationDays || 140);
  const [targetYield, setTargetYield] = useState(editingCrop?.targetYieldQuintals || "45 Quintals/ha");
  const [moistureThreshold, setMoistureThreshold] = useState<number>(
    editingCrop?.irrigationThresholdMoisture || 35
  );
  const [gestationYears, setGestationYears] = useState<number>(existingMeta?.gestationYears ?? 2);
  const [bearingStartYear, setBearingStartYear] = useState<number>(existingMeta?.bearingStartYear ?? 3);
  const [bearingEndYear, setBearingEndYear] = useState<number>(existingMeta?.bearingEndYear ?? 25);
  const [rowSpacingM, setRowSpacingM] = useState<number>(existingMeta?.rowSpacingM ?? 3.0);
  const [plantSpacingM, setPlantSpacingM] = useState<number>(existingMeta?.plantSpacingM ?? 1.0);
  const [defaultCanopyL, setDefaultCanopyL] = useState<number>(
    existingMeta?.defaultCanopyLitresPerTree ?? 1.5
  );
  const [enforcePollinizer, setEnforcePollinizer] = useState<boolean>(
    existingMeta?.enforcePollinizer ?? true
  );
  const [minPollinizerPct, setMinPollinizerPct] = useState<number>(
    existingMeta?.minPollinizerPct ?? 11
  );
  const [trainingSystem, setTrainingSystem] = useState(
    existingMeta?.trainingSystem || "Tall Spindle / HDP"
  );

  // Cultivar / Rootstock Registry
  const [cultivars, setCultivars] = useState<CultivarEntry[]>(() => {
    if (existingMeta?.cultivars && existingMeta.cultivars.length > 0) {
      return existingMeta.cultivars;
    }
    if (editingCrop?.varieties && editingCrop.varieties.length > 0) {
      return editingCrop.varieties.map((v, i) => ({
        id: `legacy-${i}-${v}`,
        name: v,
        role: "Standard",
        maturityClass: "Mid",
      }));
    }
    return [];
  });
  const [varietySearch, setVarietySearch] = useState("");
  const [showCustomVarietyDrawer, setShowCustomVarietyDrawer] = useState(false);
  const [customVarName, setCustomVarName] = useState("");
  const [customVarRole, setCustomVarRole] = useState<CultivarRole>("Standard");
  const [customVarMaturity, setCustomVarMaturity] = useState<MaturityClass>("Mid");
  const [customVarDuration, setCustomVarDuration] = useState<number>(135);
  const [customVarRootstock, setCustomVarRootstock] = useState("M9-T337");

  // Step 3: Dual-Logic Stage Builder
  const [stageTrackTab, setStageTrackTab] = useState<"BEARING" | "ESTABLISHMENT">("BEARING");
  const [stages, setStages] = useState<UniversalStageMilestone[]>(() => {
    if (editingCrop?.growthTimeline && editingCrop.growthTimeline.length > 0) {
      return editingCrop.growthTimeline;
    }
    return existingMeta?.cropCategory === "PERENNIAL_HORTICULTURE"
      ? APPLE_BEARING_PRESET
      : WHEAT_SEASONAL_PRESET;
  });
  const [establishmentStages, setEstablishmentStages] = useState<UniversalStageMilestone[]>(
    existingMeta?.establishmentTimeline && existingMeta.establishmentTimeline.length > 0
      ? existingMeta.establishmentTimeline
      : PERENNIAL_ESTABLISHMENT_PRESET
  );
  const [showLegacyGuidance, setShowLegacyGuidance] = useState(false);
  const [majorDiseases, setMajorDiseases] = useState(
    editingCrop?.majorDiseases?.join(", ") || "Yellow Rust, Foliar Blight"
  );
  const [prescription, setPrescription] = useState(
    editingCrop?.pauFungicidePrescription ||
      "Follow standard agronomy guidelines. Verify weather guardrails before spraying."
  );
  const [dosText, setDosText] = useState(
    (editingCrop?.dos && editingCrop.dos.length > 0
      ? editingCrop.dos
      : [
          "Perform certified seed/sapling treatment before planting",
          "Confirm biofix or sowing date in the app for accurate alerts",
          "Follow balanced soil-test based nutrition",
        ]
    ).join("\n")
  );
  const [dontsText, setDontsText] = useState(
    (editingCrop?.donts && editingCrop.donts.length > 0
      ? editingCrop.donts
      : [
          "Do not spray insecticides during Full Bloom (bee-safety lockout)",
          "Avoid spraying when rain probability > 40% or wind > 15 km/h",
          "Do not allow waterlogging in the parcel",
        ]
    ).join("\n")
  );

  // Step 4: Broadcast & Segmentation
  const [broadcastConfig, setBroadcastConfig] = useState<BroadcastRuleConfig>(
    existingMeta?.broadcastConfig || DEFAULT_BROADCAST_CONFIG
  );

  // Right Pane: Live Farmer Mobile Preview
  const [personaId, setPersonaId] = useState<string>(
    existingMeta?.cropCategory === "PERENNIAL_HORTICULTURE" ? "hill-orchard" : "plains-field"
  );
  const [previewLang, setPreviewLang] = useState<"EN" | "HI">("EN");

  const activePersona =
    PREVIEW_PERSONAS.find((p) => p.id === personaId) || PREVIEW_PERSONAS[0];

  const isPerennial = cropCategory === "PERENNIAL_HORTICULTURE";
  const selectedUnitDef = REGIONAL_AREA_UNITS[defaultAreaUnit];
  const cropCatalog = isPerennial ? PERENNIAL_CROPS_CATALOG : SEASONAL_CROPS_CATALOG;

  const curatedSuggestions = useMemo(() => {
    const base = getCuratedCultivarsForCrop(cropName);
    const q = varietySearch.trim().toLowerCase();
    return base.filter(
      (c) =>
        (!q || c.name.toLowerCase().includes(q) || (c.zoneHint || "").toLowerCase().includes(q)) &&
        !cultivars.some((sel) => sel.name.toLowerCase() === c.name.toLowerCase())
    );
  }, [cropName, varietySearch, cultivars]);

  const orchardMath = useMemo(() => {
    return calculateOrchardMetrics(
      activePersona.areaValue,
      activePersona.areaUnit,
      rowSpacingM,
      plantSpacingM,
      defaultCanopyL,
      200
    );
  }, [activePersona, rowSpacingM, plantSpacingM, defaultCanopyL]);

  const previewStage = useMemo(() => {
    if (isPerennial) {
      return (
        stages.find((s) => s.isBiofixAnchor) ||
        stages.find((s) => s.beeSafeLockout) ||
        stages[0]
      );
    }
    return stages[1] || stages[0];
  }, [isPerennial, stages]);

  const previewScaledDose = useMemo(() => {
    if (!previewStage) return "—";
    if (isPerennial) {
      const dose = previewStage.baseDoseValue ?? 2.0;
      const unit = previewStage.baseDoseUnit || "g/L";
      if (dose <= 0) return "No Chemical (Lockout / Monitor)";
      const totalG = dose * orchardMath.sprayVolumeL;
      const label =
        unit === "g/L" && totalG >= 1000
          ? `${(totalG / 1000).toFixed(2)} kg total`
          : `${dose} ${unit}`;
      return `${label} in ${orchardMath.sprayVolumeL} L (${orchardMath.tanksNeeded}×200L tanks)`;
    }
    const baseDose = previewStage.baseDoseValue ?? 65;
    const unit = previewStage.baseDoseUnit || "kg/ha";
    if (baseDose <= 0) return "No Input Required";
    if (unit.includes("/ha")) {
      const scaled = calculateScaledAreaDose(
        baseDose,
        activePersona.areaValue,
        activePersona.areaUnit
      );
      const baseUnit = unit.replace("/ha", "");
      return `${scaled.toFixed(1)} ${baseUnit}`;
    }
    return `${baseDose} ${unit}`;
  }, [previewStage, isPerennial, orchardMath, activePersona]);

  const renderedPreviewMessage = useMemo(() => {
    const areaDisplay = `${activePersona.areaValue} ${REGIONAL_AREA_UNITS[activePersona.areaUnit].shortLabel}`;
    const stageName = previewStage?.stageName || "Active Stage";
    const template =
      previewLang === "HI"
        ? `नमस्ते {{farmer_name}}, {{parcel_name}} ({{local_area_display}}) में "${stageName}" चरण सक्रिय है। अनुशंसित मात्रा: {{scaled_dose}}।`
        : `Hi {{farmer_name}}, "${stageName}" is active for {{parcel_name}} ({{local_area_display}}). Recommended: {{scaled_dose}}.`;
    return renderAdvisoryTokens(template, {
      farmer_name: activePersona.farmerName,
      parcel_name: activePersona.parcelName,
      local_area_display: areaDisplay,
      scaled_dose: previewScaledDose,
      water_volume: `${orchardMath.sprayVolumeL} L`,
      stage_name: stageName,
    });
  }, [activePersona, previewStage, previewLang, previewScaledDose, orchardMath]);

  if (!isOpen) return null;

  const handleCategorySwitch = (nextCategory: CropCategory) => {
    setCropCategory(nextCategory);
    if (nextCategory === "PERENNIAL_HORTICULTURE") {
      setAnchorType("PHENOLOGY_BIOFIX");
      setDefaultAreaUnit("NALI");
      setSeason("Annual");
      setPersonaId("hill-orchard");
      if (!editingCrop) {
        setStages(APPLE_BEARING_PRESET);
        setCropName("Apple");
        setCropNameHi(CROP_HINDI_MAP.Apple);
        setTrainingSystem("Tall Spindle / HDP");
        setCultivars([]);
      }
    } else {
      setAnchorType("SOWING_DAS");
      setDefaultAreaUnit("BIGHA_PUCCA");
      setSeason("Rabi");
      setPersonaId("plains-field");
      if (!editingCrop) {
        setStages(WHEAT_SEASONAL_PRESET);
        setCropName("Wheat");
        setCropNameHi(CROP_HINDI_MAP.Wheat);
        setCultivars([]);
      }
    }
  };

  const handleCropPick = (picked: string) => {
    if (picked === "Other") {
      setCropName("");
      setCropNameHi("");
      return;
    }
    setCropName(picked);
    setCropNameHi(CROP_HINDI_MAP[picked] || "");
    if (!editingCrop) {
      if (picked === "Apple") setStages(APPLE_BEARING_PRESET);
      else if (picked === "Kiwi") {
        setStages(KIWI_BEARING_PRESET);
        setTrainingSystem("T-Bar / Pergola");
      } else if (picked === "Wheat") setStages(WHEAT_SEASONAL_PRESET);
      else if (picked === "Tomato" || picked === "Capsicum") {
        setStages(TOMATO_DAT_PRESET);
        setAnchorType("TRANSPLANTING_DAT");
      }
    }
  };

  const handleAddCuratedCultivar = (entry: CultivarEntry) => {
    setCultivars((prev) => [...prev, entry]);
    if (!isPerennial && entry.expectedDurationDays) {
      setDurationDays(entry.expectedDurationDays);
    }
    if (isPerennial && entry.bearingStartYear) {
      setBearingStartYear(entry.bearingStartYear);
      setGestationYears(Math.max(1, entry.bearingStartYear - 1));
    }
  };

  const handleAddCustomCultivar = () => {
    if (!customVarName.trim()) return;
    const entry: CultivarEntry = {
      id: `custom-${Date.now()}`,
      name: customVarName.trim(),
      role: isPerennial ? customVarRole : "Standard",
      maturityClass: customVarMaturity,
      ...(isPerennial
        ? { rootstock: customVarRootstock, bearingStartYear }
        : { expectedDurationDays: customVarDuration }),
      isCustom: true,
    };
    setCultivars((prev) => [...prev, entry]);
    setCustomVarName("");
    setShowCustomVarietyDrawer(false);
  };

  const handleUpdateCultivarRootstock = (id: string, rootstock: string) => {
    setCultivars((prev) => prev.map((c) => (c.id === id ? { ...c, rootstock } : c)));
    const found = APPLE_ROOTSTOCKS.find((r) => r.id === rootstock);
    if (found) {
      setRowSpacingM(found.rowM);
      setPlantSpacingM(found.plantM);
      setBearingStartYear(found.bearingYear);
      setGestationYears(Math.max(1, found.bearingYear - 1));
    }
  };

  const handleStageChange = (
    track: "BEARING" | "ESTABLISHMENT",
    id: string,
    patch: Partial<UniversalStageMilestone>
  ) => {
    const updater = (prev: UniversalStageMilestone[]) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s));
    if (track === "ESTABLISHMENT") setEstablishmentStages(updater);
    else setStages(updater);
  };

  const handleAddStage = (track: "BEARING" | "ESTABLISHMENT") => {
    const list = track === "ESTABLISHMENT" ? establishmentStages : stages;
    const last = list[list.length - 1];
    const start = last ? last.endDay + 1 : isPerennial ? 1 : 0;
    const newStage: UniversalStageMilestone = {
      id: `st-${Date.now()}`,
      track,
      stageName: `New Stage ${list.length + 1}`,
      startDay: start,
      endDay: start + (track === "ESTABLISHMENT" ? 3 : 15),
      irrigationRequirement: "Moderate",
      recommendedActivity: "",
      inputProduct: "",
      baseDoseValue: 0,
      baseDoseUnit: isPerennial ? "g/L" : "kg/ha",
      canopyLitresPerTree: isPerennial ? defaultCanopyL : 0,
      weatherGuardrailRain: false,
      weatherGuardrailWind: false,
      beeSafeLockout: false,
    };
    if (track === "ESTABLISHMENT") setEstablishmentStages([...establishmentStages, newStage]);
    else setStages([...stages, newStage]);
  };

  const handleDeleteStage = (track: "BEARING" | "ESTABLISHMENT", id: string) => {
    const list = track === "ESTABLISHMENT" ? establishmentStages : stages;
    if (list.length <= 1) return;
    if (track === "ESTABLISHMENT") {
      setEstablishmentStages(establishmentStages.filter((s) => s.id !== id));
    } else {
      setStages(stages.filter((s) => s.id !== id));
    }
  };

  const handleSubmit = () => {
    if (!cropName.trim()) {
      setStep(1);
      return;
    }

    const varietyNames =
      cultivars.length > 0 ? cultivars.map((c) => c.name) : ["Standard Regional Variety"];
    const rootstocks = Array.from(
      new Set(cultivars.map((c) => c.rootstock).filter(Boolean))
    ).join(", ");

    const universalMeta: UniversalCropTemplateMeta = {
      schemaVersion: 2,
      cropCategory,
      cropNameHi: cropNameHi.trim() || undefined,
      defaultAreaUnit,
      anchorType,
      ...(isPerennial
        ? {
            gestationYears,
            bearingStartYear,
            bearingEndYear,
            rowSpacingM,
            plantSpacingM,
            defaultCanopyLitresPerTree: defaultCanopyL,
            enforcePollinizer,
            minPollinizerPct,
            trainingSystem,
            establishmentTimeline: establishmentStages,
          }
        : {}),
      cultivars,
      broadcastConfig,
    };

    const payload: StudioCropPayload = {
      id: editingCrop?.id,
      cropName: cropName.trim(),
      name: cropName.trim(),
      variety: varietyNames[0],
      varieties: varietyNames,
      rootStock: rootstocks || undefined,
      cultivationArea: broadcastConfig.targetDistricts || undefined,
      season: isPerennial ? "Annual" : season,
      durationDays: isPerennial ? 365 : Number(durationDays) || 120,
      sowingWindow:
        sowingWindow.trim() ||
        (isPerennial ? "Biofix / Chill-Hour Anchored" : "Seasonal Sowing Window"),
      defaultSoil,
      defaultIrrigation,
      badge:
        badge.trim() ||
        (isPerennial ? "Perennial Horticulture v2" : "Seasonal Universal v2"),
      targetYieldQuintals: targetYield.trim() || (isPerennial ? "18–25 kg/tree" : "45 Qtl/ha"),
      irrigationThresholdMoisture: Number(moistureThreshold) || 35,
      majorDiseases: majorDiseases
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean),
      pauFungicidePrescription: prescription.trim(),
      growthTimeline: stages,
      dos: dosText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      donts: dontsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      universalMeta,
    };

    onSave(payload);
  };

  const activeStageList =
    isPerennial && stageTrackTab === "ESTABLISHMENT" ? establishmentStages : stages;

  const hasPollinizerWarning =
    isPerennial &&
    enforcePollinizer &&
    cultivars.length > 0 &&
    !cultivars.some(
      (c) => c.role === "Pollinizer" || c.role === "Male Pollinizer"
    );

  const plantsPerHa = Math.round(
    10000 / Math.max(0.1, (Number(rowSpacingM) || 3) * (Number(plantSpacingM) || 1))
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-3xl w-full max-w-[1320px] max-h-[94vh] flex flex-col shadow-2xl border border-[#DCE6DE] overflow-hidden">
        {/* Top Studio Bar */}
        <div className="px-5 py-3.5 bg-[#0C4B32] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-white/15 border border-white/25">
                Universal Crop Template v2.0
              </span>
              <span className="text-[11px] text-emerald-100 font-medium">
                {isPerennial ? "Perennial Horticulture Mode" : "Seasonal Field Crop Mode"}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold truncate mt-0.5 !text-white">
              {editingCrop ? `Edit Template: ${cropName || editingCrop.cropName}` : "Create Universal Crop Template"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            aria-label="Close Studio"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4-Step Wizard Breadcrumb */}
        <div className="px-5 py-2.5 bg-[#F4F8F4] border-b border-[#DCE6DE] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {(
              [
                { n: 1, label: "1. Identity & Type" },
                { n: 2, label: "2. Lifecycle & Varieties" },
                { n: 3, label: "3. Stages & Guardrails" },
                { n: 4, label: "4. Broadcast & Rules" },
              ] as const
            ).map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  step === s.n
                    ? "bg-[#0C4B32] text-white shadow-xs"
                    : step > s.n
                    ? "bg-[#E7F3EB] text-[#0C4B32] border border-[#C6E2D0]"
                    : "bg-white text-[#55685D] border border-[#DCE6DE] hover:border-[#0C4B32]/40"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-[#55685D]">
            <Smartphone className="w-3.5 h-3.5 text-[#0C4B32]" />
            <span>Split-Screen Live Farmer Preview Active</span>
          </div>
        </div>

        {/* Split-Screen Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT PANE: 4-Step Configuration Wizard */}
          <div className="lg:col-span-8 overflow-y-auto p-5 space-y-5 bg-[#FCFDFC]">
            {/* ===================== STEP 1 ===================== */}
            {step === 1 && (
              <div className="space-y-5">
                {/* Polymorphic Archetype Switcher */}
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#55685D] block mb-2">
                    Crop Archetype Switcher
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleCategorySwitch("SEASONAL")}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                        !isPerennial
                          ? "border-[#0C4B32] bg-[#E7F3EB]/60 shadow-xs"
                          : "border-[#DCE6DE] bg-white hover:border-[#0C4B32]/40"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          !isPerennial ? "bg-[#0C4B32] text-white" : "bg-[#F4F8F4] text-[#0C4B32]"
                        }`}
                      >
                        <Sprout className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#26352D]">
                          Seasonal Field Crop
                        </div>
                        <div className="text-[11px] text-[#55685D] mt-0.5">
                          Wheat, Paddy, Tomato, Capsicum, Potato, Vegetables (Linear DAS/DAT)
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCategorySwitch("PERENNIAL_HORTICULTURE")}
                      className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                        isPerennial
                          ? "border-[#0C4B32] bg-[#E7F3EB]/60 shadow-xs"
                          : "border-[#DCE6DE] bg-white hover:border-[#0C4B32]/40"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isPerennial ? "bg-[#0C4B32] text-white" : "bg-[#F4F8F4] text-[#0C4B32]"
                        }`}
                      >
                        <TreePine className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#26352D]">
                          Perennial Horticulture
                        </div>
                        <div className="text-[11px] text-[#55685D] mt-0.5">
                          Apple, Kiwi, Mango, Litchi, Guava, Stone Fruits (Phenology Biofix)
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Quick Crop Picker */}
                <div className="bg-white p-4 rounded-2xl border border-[#E5ECE7] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#26352D]">
                      Select from {isPerennial ? "Horticulture" : "Seasonal"} Catalog
                    </span>
                    <span className="text-[10px] text-[#889B90]">
                      Pick to auto-fill bilingual name & stage preset
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cropCatalog.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleCropPick(item)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                          cropName.toLowerCase() === item.toLowerCase()
                            ? "bg-[#0C4B32] text-white border-[#0C4B32]"
                            : "bg-[#F8FAF8] text-[#26352D] border-[#DCE6DE] hover:border-[#0C4B32]/40"
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bilingual Identity & Default Area Unit */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      Crop Name (English) *
                    </label>
                    <input
                      type="text"
                      value={cropName}
                      onChange={(e) => {
                        setCropName(e.target.value);
                        if (!cropNameHi && CROP_HINDI_MAP[e.target.value]) {
                          setCropNameHi(CROP_HINDI_MAP[e.target.value]);
                        }
                      }}
                      placeholder={isPerennial ? "e.g., Apple" : "e.g., Wheat"}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      Crop Name (Hindi / हिंदी)
                    </label>
                    <input
                      type="text"
                      value={cropNameHi}
                      onChange={(e) => setCropNameHi(e.target.value)}
                      placeholder={isPerennial ? "e.g., सेब (Seb)" : "e.g., गेहूँ (Gehun)"}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    />
                  </div>
                </div>

                {/* Regional Area Unit Normalizer */}
                <div className="bg-[#F4F8F4] p-4 rounded-2xl border border-[#C6E2D0] space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-xs font-bold text-[#0C4B32]">
                      Default Regional Area Unit (Auto-Normalized Internally)
                    </label>
                    <span className="text-[10px] font-semibold text-[#0C4B32] bg-white px-2 py-0.5 rounded-full border border-[#C6E2D0]">
                      Canonical Base: m² &amp; ha
                    </span>
                  </div>
                  <select
                    value={defaultAreaUnit}
                    onChange={(e) => setDefaultAreaUnit(e.target.value as RegionalAreaUnit)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#C6E2D0] bg-white focus:border-[#0C4B32] outline-none"
                  >
                    {AREA_UNIT_LIST.map((u) => (
                      <option key={u.code} value={u.code}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                  <div className="text-[11px] text-[#26352D] flex flex-wrap items-center gap-3 pt-0.5">
                    <span>
                      <strong>1 {selectedUnitDef.shortLabel}</strong> ={" "}
                      <code className="bg-white px-1.5 py-0.5 rounded border border-[#C6E2D0]">
                        {selectedUnitDef.sqMeters.toFixed(2)} m²
                      </code>
                    </span>
                    <span>
                      ={" "}
                      <code className="bg-white px-1.5 py-0.5 rounded border border-[#C6E2D0]">
                        {selectedUnitDef.hectares.toFixed(6)} ha
                      </code>
                    </span>
                    <span>
                      ={" "}
                      <code className="bg-white px-1.5 py-0.5 rounded border border-[#C6E2D0]">
                        {selectedUnitDef.acres.toFixed(4)} acres
                      </code>
                    </span>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      Season
                    </label>
                    <select
                      value={season}
                      onChange={(e) =>
                        setSeason(e.target.value as "Rabi" | "Kharif" | "Zaid" | "Annual")
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    >
                      <option value="Rabi">Rabi</option>
                      <option value="Kharif">Kharif</option>
                      <option value="Zaid">Zaid</option>
                      <option value="Annual">Annual / Perennial</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      Default Soil
                    </label>
                    <select
                      value={defaultSoil}
                      onChange={(e) => setDefaultSoil(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    >
                      {soilTypes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      Default Irrigation
                    </label>
                    <select
                      value={defaultIrrigation}
                      onChange={(e) => setDefaultIrrigation(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    >
                      {irrigationTypes.map((ir) => (
                        <option key={ir} value={ir}>
                          {ir}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      Template Badge
                    </label>
                    <input
                      type="text"
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                      placeholder="e.g., Uttarakhand Hills Standard"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#26352D] block mb-1">
                      {isPerennial ? "Typical Biofix Window" : "Recommended Sowing Window"}
                    </label>
                    <input
                      type="text"
                      value={sowingWindow}
                      onChange={(e) => setSowingWindow(e.target.value)}
                      placeholder={
                        isPerennial ? "e.g., Late Feb – Early April (Elevation-based)" : "e.g., Nov 1 – Nov 25"
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ===================== STEP 2 ===================== */}
            {step === 2 && (
              <div className="space-y-5">
                {!isPerennial ? (
                  <div className="bg-white p-4 rounded-2xl border border-[#E5ECE7] space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0C4B32]">
                      Seasonal Lifecycle Parameters (Linear DAS / DAT)
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setAnchorType("SOWING_DAS")}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          anchorType === "SOWING_DAS"
                            ? "border-[#0C4B32] bg-[#E7F3EB]/60"
                            : "border-[#DCE6DE] bg-white"
                        }`}
                      >
                        <div className="text-xs font-bold text-[#26352D]">
                          Direct-Seeded (DAS)
                        </div>
                        <div className="text-[11px] text-[#55685D]">
                          Anchored to Sowing Date (e.g. Wheat, Pea, Okra)
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnchorType("TRANSPLANTING_DAT")}
                        className={`p-3 rounded-xl border text-left cursor-pointer ${
                          anchorType === "TRANSPLANTING_DAT"
                            ? "border-[#0C4B32] bg-[#E7F3EB]/60"
                            : "border-[#DCE6DE] bg-white"
                        }`}
                      >
                        <div className="text-xs font-bold text-[#26352D]">
                          Nursery-Transplanted (DAT)
                        </div>
                        <div className="text-[11px] text-[#55685D]">
                          Dual anchor: Nursery + Transplanting Date (e.g. Tomato, Capsicum)
                        </div>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-xs font-semibold text-[#26352D] block mb-1">
                          Cycle Duration (Days)
                        </label>
                        <input
                          type="number"
                          min={20}
                          max={365}
                          value={durationDays}
                          onChange={(e) => setDurationDays(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#26352D] block mb-1">
                          Expected Yield Benchmark
                        </label>
                        <input
                          type="text"
                          value={targetYield}
                          onChange={(e) => setTargetYield(e.target.value)}
                          placeholder="45 Quintals/ha"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-[#26352D] block mb-1">
                          Moisture Alert Threshold (%)
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={90}
                          value={moistureThreshold}
                          onChange={(e) => setMoistureThreshold(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white focus:border-[#0C4B32] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white p-4 rounded-2xl border border-[#E5ECE7] space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0C4B32]">
                      Perennial Orchard Lifecycle &amp; Spacing Rules
                    </h3>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Gestation (Non-Bearing Yrs)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={gestationYears}
                          onChange={(e) => setGestationYears(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Bearing Start (Yr)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={bearingStartYear}
                          onChange={(e) => setBearingStartYear(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Commercial End (Yr)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={50}
                          value={bearingEndYear}
                          onChange={(e) => setBearingEndYear(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Canopy Spray (L/tree)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0.2}
                          max={10}
                          value={defaultCanopyL}
                          onChange={(e) => setDefaultCanopyL(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Row Spacing (m)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0.5}
                          value={rowSpacingM}
                          onChange={(e) => setRowSpacingM(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Plant Spacing (m)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min={0.5}
                          value={plantSpacingM}
                          onChange={(e) => setPlantSpacingM(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-[#26352D] block mb-1">
                          Training System
                        </label>
                        <input
                          type="text"
                          value={trainingSystem}
                          onChange={(e) => setTrainingSystem(e.target.value)}
                          placeholder="Tall Spindle / T-Bar"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-white"
                        />
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#E7F3EB] border border-[#C6E2D0] text-center">
                        <span className="text-[10px] text-[#0C4B32] block">Computed Density</span>
                        <span className="text-xs font-bold text-[#0C4B32]">
                          {plantsPerHa.toLocaleString()} plants/ha
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#26352D] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enforcePollinizer}
                          onChange={(e) => setEnforcePollinizer(e.target.checked)}
                          className="rounded border-[#DCE6DE] text-[#0C4B32]"
                        />
                        <span>Enforce minimum pollinizer trees / vines</span>
                      </label>
                      {enforcePollinizer && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[#55685D]">Min Pollinizer %:</span>
                          <input
                            type="number"
                            min={5}
                            max={30}
                            value={minPollinizerPct}
                            onChange={(e) => setMinPollinizerPct(Number(e.target.value))}
                            className="w-16 px-2 py-1 text-xs rounded-lg border border-[#DCE6DE] bg-white"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Dynamic Hybrid Variety & Rootstock Registry */}
                <div className="bg-white p-4 rounded-2xl border border-[#E5ECE7] space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0C4B32]">
                      Dynamic {isPerennial ? "Cultivar, Rootstock & Pollinizer" : "Variety"} Registry
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowCustomVarietyDrawer((v) => !v)}
                      className="text-[11px] font-semibold text-[#0C4B32] bg-[#E7F3EB] hover:bg-[#D4EBDC] border border-[#C6E2D0] px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Custom Variety</span>
                    </button>
                  </div>

                  {/* Typeahead Search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#889B90] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={varietySearch}
                      onChange={(e) => setVarietySearch(e.target.value)}
                      placeholder={`Search curated ${cropName || "crop"} varieties / rootstocks...`}
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#DCE6DE] bg-[#FBFDFB] focus:border-[#0C4B32] outline-none"
                    />
                  </div>

                  {/* Suggestions */}
                  {curatedSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {curatedSuggestions.map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => handleAddCuratedCultivar(entry)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#F8FAF8] hover:bg-[#E7F3EB] text-[#26352D] border border-[#DCE6DE] hover:border-[#0C4B32]/40 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-[#0C4B32]" />
                          <span>{entry.name}</span>
                          {entry.role !== "Standard" && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-white border border-[#DCE6DE] text-[#55685D]">
                              {entry.role}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Inline Custom Variety Drawer */}
                  {showCustomVarietyDrawer && (
                    <div className="p-3.5 rounded-xl bg-[#F4F8F4] border border-[#C6E2D0] space-y-2.5">
                      <div className="text-[11px] font-bold text-[#0C4B32]">
                        Register Custom / Local Cultivar
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={customVarName}
                          onChange={(e) => setCustomVarName(e.target.value)}
                          placeholder="Variety Name"
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-[#C6E2D0] bg-white"
                        />
                        <select
                          value={customVarMaturity}
                          onChange={(e) => setCustomVarMaturity(e.target.value as MaturityClass)}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-[#C6E2D0] bg-white"
                        >
                          <option value="Early">Early Maturity</option>
                          <option value="Mid">Mid Maturity</option>
                          <option value="Late">Late Maturity</option>
                        </select>
                        {isPerennial ? (
                          <select
                            value={customVarRole}
                            onChange={(e) => setCustomVarRole(e.target.value as CultivarRole)}
                            className="px-2.5 py-1.5 text-xs rounded-lg border border-[#C6E2D0] bg-white"
                          >
                            <option value="Scion">Scion Cultivar</option>
                            <option value="Pollinizer">Pollinizer</option>
                            <option value="Female Fruiting">Female Fruiting (Kiwi)</option>
                            <option value="Male Pollinizer">Male Pollinizer (Kiwi)</option>
                          </select>
                        ) : (
                          <input
                            type="number"
                            value={customVarDuration}
                            onChange={(e) => setCustomVarDuration(Number(e.target.value))}
                            placeholder="Days"
                            className="px-2.5 py-1.5 text-xs rounded-lg border border-[#C6E2D0] bg-white"
                          />
                        )}
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setShowCustomVarietyDrawer(false)}
                          className="px-2.5 py-1 text-[11px] font-medium text-[#55685D] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleAddCustomCultivar}
                          className="px-3 py-1 text-[11px] font-semibold rounded-lg bg-[#0C4B32] text-white cursor-pointer"
                        >
                          Add to Template
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Selected Cultivar Chips */}
                  <div className="space-y-2 pt-1">
                    {cultivars.length === 0 ? (
                      <div className="text-[11px] text-[#889B90] italic p-3 rounded-xl bg-[#F8FAF8] border border-dashed border-[#DCE6DE] text-center">
                        No varieties selected yet. Pick from suggestions above or click &ldquo;+ Add Custom Variety&rdquo;.
                      </div>
                    ) : (
                      cultivars.map((c) => (
                        <div
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8FAF8] border border-[#DCE6DE]"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-[#26352D]">{c.name}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#E7F3EB] text-[#0C4B32] font-semibold">
                              {c.role}
                            </span>
                            {c.maturityClass && (
                              <span className="text-[10px] text-[#55685D]">
                                {c.maturityClass}
                              </span>
                            )}
                            {c.pairedWith && (
                              <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                Pair: {c.pairedWith}
                              </span>
                            )}
                            {c.isCustom && (
                              <span className="text-[10px] text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded">
                                Custom
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {isPerennial && cropName.toLowerCase() === "apple" && (
                              <select
                                value={c.rootstock || "M9-T337"}
                                onChange={(e) =>
                                  handleUpdateCultivarRootstock(c.id, e.target.value)
                                }
                                className="px-2 py-1 text-[10px] rounded-lg border border-[#DCE6DE] bg-white"
                              >
                                {APPLE_ROOTSTOCKS.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.id}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setCultivars((prev) => prev.filter((item) => item.id !== c.id))
                              }
                              className="p-1 text-[#889B90] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {hasPollinizerWarning && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        Pollinizer Warning: Add at least one compatible pollinizer cultivar (min {minPollinizerPct}%) for reliable fruit set.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===================== STEP 3 ===================== */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {isPerennial ? (
                    <div className="flex items-center gap-1.5 bg-[#F4F8F4] p-1 rounded-xl border border-[#DCE6DE]">
                      <button
                        type="button"
                        onClick={() => setStageTrackTab("ESTABLISHMENT")}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          stageTrackTab === "ESTABLISHMENT"
                            ? "bg-white text-[#0C4B32] shadow-2xs"
                            : "text-[#55685D]"
                        }`}
                      >
                        Establishment Track (Yr 1–{gestationYears})
                      </button>
                      <button
                        type="button"
                        onClick={() => setStageTrackTab("BEARING")}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          stageTrackTab === "BEARING"
                            ? "bg-white text-[#0C4B32] shadow-2xs"
                            : "text-[#55685D]"
                        }`}
                      >
                        Annual Bearing Track (Yr {bearingStartYear}+)
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0C4B32]">
                      <Layers className="w-4 h-4" />
                      <span>
                        Linear Offset Timeline ({anchorType === "TRANSPLANTING_DAT" ? "DAT" : "DAS"} 0 → {durationDays} Days)
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {!isPerennial ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setStages(WHEAT_SEASONAL_PRESET)}
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-[#F4F8F4] border border-[#DCE6DE] text-[#0C4B32] cursor-pointer hover:bg-[#E7F3EB]"
                        >
                          Load Wheat Preset
                        </button>
                        <button
                          type="button"
                          onClick={() => setStages(TOMATO_DAT_PRESET)}
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-[#F4F8F4] border border-[#DCE6DE] text-[#0C4B32] cursor-pointer hover:bg-[#E7F3EB]"
                        >
                          Load Tomato DAT Preset
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setStages(APPLE_BEARING_PRESET)}
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-[#F4F8F4] border border-[#DCE6DE] text-[#0C4B32] cursor-pointer hover:bg-[#E7F3EB]"
                        >
                          Load Apple Phenology
                        </button>
                        <button
                          type="button"
                          onClick={() => setStages(KIWI_BEARING_PRESET)}
                          className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-[#F4F8F4] border border-[#DCE6DE] text-[#0C4B32] cursor-pointer hover:bg-[#E7F3EB]"
                        >
                          Load Kiwi Phenology
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleAddStage(isPerennial ? stageTrackTab : "BEARING")
                      }
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#0C4B32] text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Stage</span>
                    </button>
                  </div>
                </div>

                {/* Stage Ruler Preview (Seasonal) */}
                {!isPerennial && (
                  <div className="bg-white p-3 rounded-xl border border-[#E5ECE7] flex items-center gap-1 overflow-x-auto">
                    {stages.map((s) => (
                      <div
                        key={s.id}
                        className="px-2.5 py-1 rounded-lg bg-[#E7F3EB] border border-[#C6E2D0] text-[10px] text-[#0C4B32] font-semibold shrink-0"
                      >
                        {anchorType === "TRANSPLANTING_DAT" ? "DAT" : "DAS"} {s.startDay}–{s.endDay}: {s.stageName.split(" ")[0]}
                      </div>
                    ))}
                  </div>
                )}

                {/* Stage Cards */}
                <div className="space-y-3">
                  {activeStageList.map((stage) => (
                    <div
                      key={stage.id}
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        stage.beeSafeLockout
                          ? "bg-amber-50/60 border-amber-300"
                          : stage.isBiofixAnchor
                          ? "bg-[#E7F3EB]/50 border-[#0C4B32]/40"
                          : "bg-white border-[#E5ECE7]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input
                            type="text"
                            value={stage.stageName}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                { stageName: e.target.value }
                              )
                            }
                            className="sm:col-span-5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#DCE6DE] bg-white"
                          />
                          <div className="sm:col-span-4 flex items-center gap-1.5 text-[11px]">
                            <span className="text-[#55685D] shrink-0">
                              {isPerennial && stageTrackTab === "ESTABLISHMENT" ? "M" : "D"}
                            </span>
                            <input
                              type="number"
                              value={stage.startDay}
                              onChange={(e) =>
                                handleStageChange(
                                  isPerennial ? stageTrackTab : "BEARING",
                                  stage.id,
                                  { startDay: Number(e.target.value) }
                                )
                              }
                              className="w-16 px-2 py-1.5 text-xs rounded-lg border border-[#DCE6DE] bg-white"
                            />
                            <span className="text-[#889B90]">–</span>
                            <input
                              type="number"
                              value={stage.endDay}
                              onChange={(e) =>
                                handleStageChange(
                                  isPerennial ? stageTrackTab : "BEARING",
                                  stage.id,
                                  { endDay: Number(e.target.value) }
                                )
                              }
                              className="w-16 px-2 py-1.5 text-xs rounded-lg border border-[#DCE6DE] bg-white"
                            />
                          </div>
                          <select
                            value={stage.irrigationRequirement}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                {
                                  irrigationRequirement: e.target
                                    .value as UniversalStageMilestone["irrigationRequirement"],
                                }
                              )
                            }
                            className="sm:col-span-3 px-2 py-1.5 text-[11px] rounded-lg border border-[#DCE6DE] bg-white"
                          >
                            <option value="Critical">Critical Water</option>
                            <option value="Moderate">Moderate</option>
                            <option value="Low">Low</option>
                            <option value="Withhold">Withhold</option>
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteStage(
                              isPerennial ? stageTrackTab : "BEARING",
                              stage.id
                            )
                          }
                          className="p-1.5 text-[#889B90] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                        <input
                          type="text"
                          value={stage.recommendedActivity}
                          onChange={(e) =>
                            handleStageChange(
                              isPerennial ? stageTrackTab : "BEARING",
                              stage.id,
                              { recommendedActivity: e.target.value }
                            )
                          }
                          placeholder="Agronomic action & notes..."
                          className="sm:col-span-5 px-2.5 py-1.5 text-[11px] rounded-lg border border-[#DCE6DE] bg-white"
                        />
                        <input
                          type="text"
                          value={stage.inputProduct || ""}
                          onChange={(e) =>
                            handleStageChange(
                              isPerennial ? stageTrackTab : "BEARING",
                              stage.id,
                              { inputProduct: e.target.value }
                            )
                          }
                          placeholder="Input product"
                          className="sm:col-span-3 px-2.5 py-1.5 text-[11px] rounded-lg border border-[#DCE6DE] bg-white"
                        />
                        <div className="sm:col-span-4 flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.1"
                            value={stage.baseDoseValue ?? 0}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                { baseDoseValue: Number(e.target.value) }
                              )
                            }
                            placeholder="Dose"
                            className="w-20 px-2 py-1.5 text-[11px] rounded-lg border border-[#DCE6DE] bg-white"
                          />
                          <input
                            type="text"
                            value={stage.baseDoseUnit || ""}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                { baseDoseUnit: e.target.value }
                              )
                            }
                            placeholder="kg/ha | g/L"
                            className="flex-1 min-w-0 px-2 py-1.5 text-[11px] rounded-lg border border-[#DCE6DE] bg-white"
                          />
                        </div>
                      </div>

                      {/* Guardrail Toggles */}
                      <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[10px] font-semibold">
                        {isPerennial && (
                          <label className="inline-flex items-center gap-1 cursor-pointer text-[#0C4B32]">
                            <input
                              type="checkbox"
                              checked={Boolean(stage.isBiofixAnchor)}
                              onChange={(e) =>
                                handleStageChange(stageTrackTab, stage.id, {
                                  isBiofixAnchor: e.target.checked,
                                })
                              }
                            />
                            <span>BIOFIX ANCHOR</span>
                          </label>
                        )}
                        <label className="inline-flex items-center gap-1 cursor-pointer text-sky-800">
                          <input
                            type="checkbox"
                            checked={Boolean(stage.weatherGuardrailRain)}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                { weatherGuardrailRain: e.target.checked }
                              )
                            }
                          />
                          <CloudRain className="w-3 h-3" />
                          <span>Block if Rain &gt; {broadcastConfig.rainProbabilityThresholdPct}%</span>
                        </label>
                        <label className="inline-flex items-center gap-1 cursor-pointer text-slate-700">
                          <input
                            type="checkbox"
                            checked={Boolean(stage.weatherGuardrailWind)}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                { weatherGuardrailWind: e.target.checked }
                              )
                            }
                          />
                          <Wind className="w-3 h-3" />
                          <span>Block if Wind &gt; {broadcastConfig.windSpeedThresholdKmh} km/h</span>
                        </label>
                        <label className="inline-flex items-center gap-1 cursor-pointer text-amber-900">
                          <input
                            type="checkbox"
                            checked={Boolean(stage.beeSafeLockout)}
                            onChange={(e) =>
                              handleStageChange(
                                isPerennial ? stageTrackTab : "BEARING",
                                stage.id,
                                { beeSafeLockout: e.target.checked }
                              )
                            }
                          />
                          <ShieldAlert className="w-3 h-3" />
                          <span>BEE-SAFE LOCKOUT</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Collapsible Diseases / Do's & Don'ts */}
                <div className="bg-white rounded-2xl border border-[#E5ECE7] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowLegacyGuidance((v) => !v)}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#26352D] hover:bg-[#F8FAF8] cursor-pointer"
                  >
                    <span>Disease Risks, Prescription &amp; Do&apos;s / Don&apos;ts</span>
                    <span className="text-[10px] text-[#0C4B32]">
                      {showLegacyGuidance ? "Hide" : "Edit"}
                    </span>
                  </button>
                  {showLegacyGuidance && (
                    <div className="p-4 border-t border-[#E5ECE7] space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="font-semibold text-[#26352D] block mb-1">
                            Major Diseases (comma-separated)
                          </label>
                          <input
                            type="text"
                            value={majorDiseases}
                            onChange={(e) => setMajorDiseases(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE]"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-[#26352D] block mb-1">
                            Standard Prescription Note
                          </label>
                          <input
                            type="text"
                            value={prescription}
                            onChange={(e) => setPrescription(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE]"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="font-semibold text-emerald-800 block mb-1">
                            Recommended Do&apos;s (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={dosText}
                            onChange={(e) => setDosText(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE] text-[11px]"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-red-800 block mb-1">
                            Things to Avoid / Don&apos;ts (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={dontsText}
                            onChange={(e) => setDontsText(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE] text-[11px]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===================== STEP 4 ===================== */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="bg-white p-4 rounded-2xl border border-[#E5ECE7] space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0C4B32] flex items-center gap-1.5">
                    <Radio className="w-4 h-4" />
                    <span>5-Layer Audience Segmentation Rules</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="font-semibold text-[#26352D] block mb-1">
                        Target Districts
                      </label>
                      <input
                        type="text"
                        value={broadcastConfig.targetDistricts}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            targetDistricts: e.target.value,
                          }))
                        }
                        placeholder="e.g., Nainital, Almora"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[#26352D] block mb-1">
                        Elevation Band
                      </label>
                      <input
                        type="text"
                        value={broadcastConfig.elevationBand}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            elevationBand: e.target.value,
                          }))
                        }
                        placeholder="e.g., > 1,500m Hills"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-[#26352D] block mb-1">
                        Irrigation Filter
                      </label>
                      <select
                        value={broadcastConfig.irrigationFilter}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            irrigationFilter: e.target.value as BroadcastRuleConfig["irrigationFilter"],
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[#DCE6DE] bg-white"
                      >
                        <option value="All">All Parcels</option>
                        <option value="Irrigated">Irrigated Only</option>
                        <option value="Rainfed">Rainfed Only</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#E5ECE7] space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0C4B32] flex items-center gap-1.5">
                    <Bell className="w-4 h-4" />
                    <span>Delivery Channel Waterfall &amp; Anti-Spam Governance</span>
                  </h3>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {(
                      [
                        { key: "whatsapp", label: "WhatsApp Rich Card" },
                        { key: "appPush", label: "Khetivo App Push" },
                        { key: "voiceIvr", label: "Voice IVR Fallback" },
                        { key: "sms", label: "Offline SMS Fallback" },
                      ] as const
                    ).map((ch) => (
                      <label
                        key={ch.key}
                        className="px-3 py-2 rounded-xl border border-[#DCE6DE] bg-[#F8FAF8] inline-flex items-center gap-2 cursor-pointer font-medium"
                      >
                        <input
                          type="checkbox"
                          checked={broadcastConfig.channels[ch.key]}
                          onChange={(e) =>
                            setBroadcastConfig((prev) => ({
                              ...prev,
                              channels: { ...prev.channels, [ch.key]: e.target.checked },
                            }))
                          }
                        />
                        <span>{ch.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                    <div>
                      <label className="text-[11px] font-semibold text-[#55685D] block mb-1">
                        Quiet Hours Start
                      </label>
                      <input
                        type="time"
                        value={broadcastConfig.quietHoursStart}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            quietHoursStart: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE6DE]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#55685D] block mb-1">
                        Quiet Hours End
                      </label>
                      <input
                        type="time"
                        value={broadcastConfig.quietHoursEnd}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            quietHoursEnd: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE6DE]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#55685D] block mb-1">
                        Rain Gate (%)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={95}
                        value={broadcastConfig.rainProbabilityThresholdPct}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            rainProbabilityThresholdPct: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE6DE]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-[#55685D] block mb-1">
                        Wind Gate (km/h)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={60}
                        value={broadcastConfig.windSpeedThresholdKmh}
                        onChange={(e) =>
                          setBroadcastConfig((prev) => ({
                            ...prev,
                            windSpeedThresholdKmh: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE6DE]"
                      />
                    </div>
                  </div>
                </div>

                {/* Resolved Token Summary */}
                <div className="bg-[#E7F3EB]/60 p-4 rounded-2xl border border-[#C6E2D0] space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0C4B32]">
                    <span>Rendered Sample Broadcast ({previewLang})</span>
                    <span className="text-[10px] font-medium">
                      Dedup: {broadcastConfig.dedupCooldownHours}h cooldown
                    </span>
                  </div>
                  <p className="text-xs text-[#26352D] leading-relaxed">
                    {renderedPreviewMessage}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT PANE: LIVE FARMER MOBILE PREVIEW */}
          <div className="lg:col-span-4 bg-[#EEF3EF] border-t lg:border-t-0 lg:border-l border-[#DCE6DE] p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0C4B32]">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Live Farmer Preview</span>
              </div>
              <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-[#DCE6DE]">
                {(["EN", "HI"] as const).map((lng) => (
                  <button
                    key={lng}
                    type="button"
                    onClick={() => setPreviewLang(lng)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      previewLang === lng ? "bg-[#0C4B32] text-white" : "text-[#55685D]"
                    }`}
                  >
                    {lng}
                  </button>
                ))}
              </div>
            </div>

            <select
              value={personaId}
              onChange={(e) => setPersonaId(e.target.value)}
              className="w-full px-3 py-2 text-[11px] font-semibold rounded-xl border border-[#DCE6DE] bg-white text-[#26352D]"
            >
              {PREVIEW_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  Persona: {p.label}
                </option>
              ))}
            </select>

            {/* Phone Frame */}
            <div className="bg-[#18221D] rounded-[28px] p-3 shadow-xl border-4 border-[#2C3B33]">
              <div className="bg-[#FBFDFB] rounded-[20px] p-3.5 space-y-3 min-h-[360px] flex flex-col justify-between">
                <div className="space-y-3">
                  {/* App Header */}
                  <div className="flex items-center justify-between border-b border-[#E5ECE7] pb-2">
                    <div>
                      <div className="text-[9px] font-bold tracking-wider uppercase text-[#0C4B32]">
                        KHETIVO FARMER APP
                      </div>
                      <div className="text-xs font-bold text-[#26352D]">
                        {previewLang === "HI" && cropNameHi ? cropNameHi : cropName || "Crop"} • {activePersona.parcelName}
                      </div>
                    </div>
                    <Globe className="w-3.5 h-3.5 text-[#55685D]" />
                  </div>

                  {/* Area & Normalization Card */}
                  <div className="p-2.5 rounded-xl bg-[#F4F8F4] border border-[#DCE6DE] space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#55685D]">Parcel Area</span>
                      <span className="font-bold text-[#26352D]">
                        {activePersona.areaValue}{" "}
                        {REGIONAL_AREA_UNITS[activePersona.areaUnit].shortLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#55685D]">
                      <span>Normalized Base</span>
                      <span>
                        {toSquareMeters(
                          activePersona.areaValue,
                          activePersona.areaUnit
                        ).toFixed(0)}{" "}
                        m² ({(toSquareMeters(activePersona.areaValue, activePersona.areaUnit) / 10000).toFixed(3)} ha)
                      </span>
                    </div>
                    {isPerennial && (
                      <div className="flex items-center justify-between text-[10px] text-[#0C4B32] font-semibold pt-0.5 border-t border-[#DCE6DE]">
                        <span>Orchard Stand</span>
                        <span>
                          {orchardMath.totalPlants} trees • {orchardMath.sprayVolumeL} L
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Active Stage & Advisory Card */}
                  <div className="p-3 rounded-xl bg-white border border-[#C6E2D0] shadow-2xs space-y-2">
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#E7F3EB] text-[#0C4B32]">
                        {previewStage?.isBiofixAnchor
                          ? "BIOFIX MILESTONE"
                          : isPerennial
                          ? "PHENOLOGY STAGE"
                          : anchorType === "TRANSPLANTING_DAT"
                          ? `DAT ${previewStage?.startDay ?? 0}–${previewStage?.endDay ?? 0}`
                          : `DAS ${previewStage?.startDay ?? 0}–${previewStage?.endDay ?? 0}`}
                      </span>
                      {previewStage?.beeSafeLockout && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          BEE-SAFE
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold text-[#26352D]">
                      {previewStage?.stageName || "Stage Preview"}
                    </div>

                    <p className="text-[11px] text-[#55685D] leading-snug">
                      {renderedPreviewMessage}
                    </p>

                    <div className="p-2 rounded-lg bg-[#F8FAF8] border border-[#E5ECE7] text-[10px] flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-[#0C4B32] shrink-0" />
                      <span className="font-semibold text-[#26352D] truncate">
                        {previewScaledDose}
                      </span>
                    </div>

                    {isPerennial && previewStage?.isBiofixAnchor && (
                      <div className="w-full py-1.5 rounded-lg bg-[#0C4B32] text-white text-[11px] font-bold text-center flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {previewLang === "HI"
                            ? "1-टैप पुष्टि करें (Biofix Lock)"
                            : "1-Tap Confirm Biofix"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Weather & Quiet Hours Footer */}
                <div className="flex items-center justify-between text-[10px] text-[#55685D] pt-2 border-t border-[#E5ECE7]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    <span>{activePersona.weatherSummary}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>
                      {activePersona.windKmh <= broadcastConfig.windSpeedThresholdKmh
                        ? "Spray OK"
                        : "Hold"}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="text-[10px] text-[#55685D] text-center">
              All formulas run on canonical m² / ha and render back in the farmer&apos;s local unit.
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 bg-white border-t border-[#DCE6DE] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep((step - 1) as 1 | 2 | 3 | 4) : onClose())}
            className="px-4 py-2 rounded-xl border border-[#DCE6DE] text-xs font-semibold text-[#55685D] hover:bg-[#F4F8F4] inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{step > 1 ? "Back" : "Cancel"}</span>
          </button>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !cropName.trim()) {
                    return;
                  }
                  setStep((step + 1) as 1 | 2 | 3 | 4);
                }}
                className="px-5 py-2 rounded-xl bg-[#0C4B32] hover:bg-[#083624] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Continue to Step {step + 1}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-5 py-2 rounded-xl bg-[#0C4B32] hover:bg-[#083624] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {editingCrop ? "Update Universal Template" : "Publish Universal Template"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
