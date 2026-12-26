// =========================================================================
// KHETIVO UNIVERSAL CROP TEMPLATE ENGINE (v2.0)
// Unified Seasonal & Perennial Horticulture Schema, Area Normalization,
// Cultivar/Rootstock Registry, Dual-Logic Scheduling & Token Rendering
// =========================================================================

export type CropCategory = "SEASONAL" | "PERENNIAL_HORTICULTURE";

export type RegionalAreaUnit =
  | "NALI"
  | "BIGHA_PUCCA"
  | "BIGHA_KACHHA"
  | "KANAL"
  | "ACRE"
  | "HECTARE";

export type AnchorType = "SOWING_DAS" | "TRANSPLANTING_DAT" | "PHENOLOGY_BIOFIX";

export type CultivarRole =
  | "Standard"
  | "Scion"
  | "Pollinizer"
  | "Female Fruiting"
  | "Male Pollinizer"
  | "Custom";

export type MaturityClass = "Early" | "Mid" | "Late";

export interface AreaUnitDefinition {
  code: RegionalAreaUnit;
  label: string;
  shortLabel: string;
  region: string;
  sqMeters: number;
  hectares: number;
  acres: number;
}

export const REGIONAL_AREA_UNITS: Record<RegionalAreaUnit, AreaUnitDefinition> = {
  NALI: {
    code: "NALI",
    label: "Nali (UK Hills — Kumaon & Garhwal)",
    shortLabel: "Nali",
    region: "Uttarakhand Hills",
    sqMeters: 200.67,
    hectares: 0.020067,
    acres: 0.04959,
  },
  BIGHA_PUCCA: {
    code: "BIGHA_PUCCA",
    label: "Bigha — Pucca (UP / UK Plains / Terai)",
    shortLabel: "Bigha (Pucca)",
    region: "UP & UK Plains",
    sqMeters: 2529.29,
    hectares: 0.252929,
    acres: 0.625,
  },
  BIGHA_KACHHA: {
    code: "BIGHA_KACHHA",
    label: "Bigha — Kachha (HP & Sub-montane Hills)",
    shortLabel: "Bigha (Kachha)",
    region: "Himachal Pradesh",
    sqMeters: 809.37,
    hectares: 0.080937,
    acres: 0.2,
  },
  KANAL: {
    code: "KANAL",
    label: "Kanal (HP, J&K, Punjab, Haryana)",
    shortLabel: "Kanal",
    region: "North India",
    sqMeters: 505.86,
    hectares: 0.050586,
    acres: 0.125,
  },
  ACRE: {
    code: "ACRE",
    label: "Acre (Pan-India Standard)",
    shortLabel: "Acre",
    region: "Pan-India",
    sqMeters: 4046.86,
    hectares: 0.404686,
    acres: 1.0,
  },
  HECTARE: {
    code: "HECTARE",
    label: "Hectare (Canonical Agronomic Base)",
    shortLabel: "Hectare",
    region: "Canonical Base",
    sqMeters: 10000.0,
    hectares: 1.0,
    acres: 2.47105,
  },
};

export const AREA_UNIT_LIST: AreaUnitDefinition[] = [
  REGIONAL_AREA_UNITS.NALI,
  REGIONAL_AREA_UNITS.BIGHA_PUCCA,
  REGIONAL_AREA_UNITS.BIGHA_KACHHA,
  REGIONAL_AREA_UNITS.KANAL,
  REGIONAL_AREA_UNITS.ACRE,
  REGIONAL_AREA_UNITS.HECTARE,
];

/**
 * Resolves the appropriate Bigha sub-variant from state/district context.
 */
export function resolveBighaUnitByState(stateOrDistrict: string): RegionalAreaUnit {
  const s = (stateOrDistrict || "").toLowerCase();
  if (
    s.includes("himachal") ||
    s.includes("hp") ||
    s.includes("shimla") ||
    s.includes("kullu") ||
    s.includes("kinnaur") ||
    s.includes("solan") ||
    s.includes("sub-montane")
  ) {
    return "BIGHA_KACHHA";
  }
  return "BIGHA_PUCCA";
}

export function toSquareMeters(value: number, unit: RegionalAreaUnit): number {
  const def = REGIONAL_AREA_UNITS[unit] || REGIONAL_AREA_UNITS.HECTARE;
  return Math.max(0, Number(value) || 0) * def.sqMeters;
}

export function fromSquareMeters(sqMeters: number, unit: RegionalAreaUnit): number {
  const def = REGIONAL_AREA_UNITS[unit] || REGIONAL_AREA_UNITS.HECTARE;
  return sqMeters / def.sqMeters;
}

export function convertArea(
  value: number,
  fromUnit: RegionalAreaUnit,
  toUnit: RegionalAreaUnit
): number {
  return fromSquareMeters(toSquareMeters(value, fromUnit), toUnit);
}

/**
 * Area-based dosage scaling for seasonal crops.
 * Formula: Parcel Dose = Base Dose (/ha) * (Parcel Area m² / 10,000)
 */
export function calculateScaledAreaDose(
  baseDosePerHa: number,
  parcelAreaValue: number,
  parcelUnit: RegionalAreaUnit
): number {
  const areaSqM = toSquareMeters(parcelAreaValue, parcelUnit);
  return baseDosePerHa * (areaSqM / 10000);
}

/**
 * Plant population & canopy spray volume calculator for perennial orchards.
 */
export function calculateOrchardMetrics(
  parcelAreaValue: number,
  parcelUnit: RegionalAreaUnit,
  rowSpacingM: number,
  plantSpacingM: number,
  litresPerTree: number,
  tankSizeL = 200
) {
  const areaSqM = toSquareMeters(parcelAreaValue, parcelUnit);
  const areaHa = areaSqM / 10000;
  const cellArea = Math.max(0.1, (Number(rowSpacingM) || 3) * (Number(plantSpacingM) || 1));
  const totalPlants = Math.floor(areaSqM / cellArea);
  const plantsPerHa = Math.round(10000 / cellArea);
  const sprayVolumeL = Math.round(totalPlants * (Number(litresPerTree) || 1.5));
  const tanksNeeded = tankSizeL > 0 ? Math.max(1, Math.ceil(sprayVolumeL / tankSizeL)) : 0;

  return {
    areaSqM: Number(areaSqM.toFixed(2)),
    areaHa: Number(areaHa.toFixed(4)),
    plantsPerHa,
    totalPlants,
    sprayVolumeL,
    tanksNeeded,
  };
}

// =========================================================================
// REPRESENTATIVE CROP & VARIETY / ROOTSTOCK CATALOGS
// =========================================================================

export const SEASONAL_CROPS_CATALOG = [
  "Wheat",
  "Paddy",
  "Tomato",
  "Capsicum",
  "Potato",
  "Strawberry",
  "Onion",
  "Garlic",
  "Cauliflower",
  "Cabbage",
  "Broccoli",
  "Pea",
  "French Bean",
  "Brinjal",
  "Lady finger",
  "Carrot",
  "Radish",
  "Cucumber",
  "Other",
] as const;

export const PERENNIAL_CROPS_CATALOG = [
  "Apple",
  "Kiwi",
  "Pear",
  "Cherry",
  "Blueberry",
  "Raspberry",
  "Blackberry",
  "Mulberry",
  "Papaya",
  "Mango",
  "Litchi",
  "Guava",
  "Kinnow",
  "Orange",
  "Mausambi",
  "Plum",
  "Apricot",
  "Peach",
  "Almond",
  "Walnut",
  "Pomegranate",
  "Grapes",
  "Banana",
  "Ber",
  "Anjeer",
  "Other",
] as const;

export const CROP_HINDI_MAP: Record<string, string> = {
  Wheat: "गेहूँ",
  Paddy: "धान",
  Tomato: "टमाटर",
  Capsicum: "शिमला मिर्च",
  Potato: "आलू",
  Strawberry: "स्ट्रॉबेरी",
  Onion: "प्याज़",
  Garlic: "लहसुन",
  Cauliflower: "फूलगोभी",
  Cabbage: "पत्तागोभी",
  Broccoli: "ब्रोकली",
  Pea: "मटर",
  "French Bean": "फ़्रेंच बीन",
  Brinjal: "बैंगन",
  "Lady finger": "भिंडी",
  Carrot: "गाजर",
  Radish: "मूली",
  Cucumber: "खीरा",
  Apple: "सेब",
  Kiwi: "कीवी",
  Pear: "नाशपाती",
  Cherry: "चेरी",
  Mango: "आम",
  Litchi: "लीची",
  Guava: "अमरूद",
  Kinnow: "किन्नू",
  Orange: "संतरा",
  Mausambi: "मौसम्बी",
  Plum: "आलूबुखारा",
  Apricot: "खुबानी",
  Peach: "आड़ू",
  Almond: "बादाम",
  Walnut: "अखरोट",
  Pomegranate: "अनार",
  Grapes: "अंगूर",
  Banana: "केला",
  Papaya: "पपीता",
  Ber: "बेर",
  Anjeer: "अंजीर",
};

export interface CultivarEntry {
  id: string;
  name: string;
  role: CultivarRole;
  rootstock?: string;
  maturityClass?: MaturityClass;
  expectedDurationDays?: number;
  bearingStartYear?: number;
  pairedWith?: string;
  isCustom?: boolean;
  zoneHint?: string;
}

export const APPLE_ROOTSTOCKS = [
  { id: "M9-T337", label: "M9-T337 (Dwarf / HDP, Bearing Yr 2)", bearingYear: 2, rowM: 3.0, plantM: 1.0 },
  { id: "MM-106", label: "MM-106 (Semi-dwarf, Bearing Yr 3–4)", bearingYear: 3, rowM: 4.5, plantM: 3.0 },
  { id: "MM-111", label: "MM-111 (Semi-vigorous, Bearing Yr 4–5)", bearingYear: 4, rowM: 5.5, plantM: 4.5 },
  { id: "Seedling", label: "Seedling (Traditional, Bearing Yr 6–7)", bearingYear: 6, rowM: 7.0, plantM: 6.0 },
];

export const CURATED_CULTIVARS: Record<string, CultivarEntry[]> = {
  Wheat: [
    { id: "wh-hd2967", name: "HD-2967", role: "Standard", maturityClass: "Mid", expectedDurationDays: 143, zoneHint: "North Plains" },
    { id: "wh-hd3086", name: "HD-3086", role: "Standard", maturityClass: "Mid", expectedDurationDays: 145, zoneHint: "Irrigated Plains" },
    { id: "wh-dbw187", name: "DBW-187", role: "Standard", maturityClass: "Early", expectedDurationDays: 140, zoneHint: "NEPZ & NWPZ" },
    { id: "wh-dbw303", name: "DBW-303", role: "Standard", maturityClass: "Mid", expectedDurationDays: 148, zoneHint: "High Fertility" },
    { id: "wh-wh1105", name: "WH-1105", role: "Standard", maturityClass: "Mid", expectedDurationDays: 144, zoneHint: "Haryana / Terai" },
    { id: "wh-vl907", name: "VL-Gehun-907", role: "Standard", maturityClass: "Late", expectedDurationDays: 155, zoneHint: "UK Hills" },
  ],
  Tomato: [
    { id: "tm-himsona", name: "Himsona", role: "Standard", maturityClass: "Mid", expectedDurationDays: 130, zoneHint: "Mid Hills" },
    { id: "tm-arka", name: "Arka Rakshak", role: "Standard", maturityClass: "Early", expectedDurationDays: 120, zoneHint: "Disease Tolerant" },
    { id: "tm-abhilash", name: "Abhilash", role: "Standard", maturityClass: "Mid", expectedDurationDays: 125, zoneHint: "Plains & Foothills" },
  ],
  Capsicum: [
    { id: "cp-indra", name: "Indra", role: "Standard", maturityClass: "Mid", expectedDurationDays: 135, zoneHint: "Polyhouse & Open" },
    { id: "cp-cw", name: "California Wonder", role: "Standard", maturityClass: "Mid", expectedDurationDays: 120, zoneHint: "Mid Hills" },
  ],
  Potato: [
    { id: "pt-jyoti", name: "Kufri Jyoti", role: "Standard", maturityClass: "Mid", expectedDurationDays: 110, zoneHint: "Hills & Plains" },
    { id: "pt-pukhraj", name: "Kufri Pukhraj", role: "Standard", maturityClass: "Early", expectedDurationDays: 90, zoneHint: "Plains" },
  ],
  Apple: [
    { id: "ap-jeromine", name: "Jeromine", role: "Scion", rootstock: "M9-T337", maturityClass: "Mid", bearingStartYear: 2, zoneHint: "1,500–2,400m" },
    { id: "ap-redlum", name: "Redlum Gala / Gala Schniga", role: "Scion", rootstock: "M9-T337", maturityClass: "Early", bearingStartYear: 2, zoneHint: "1,400–2,100m" },
    { id: "ap-redvelox", name: "Red Velox", role: "Scion", rootstock: "M9-T337", maturityClass: "Mid", bearingStartYear: 2, zoneHint: "1,600–2,400m" },
    { id: "ap-superchief", name: "Super Chief", role: "Scion", rootstock: "MM-106", maturityClass: "Mid", bearingStartYear: 3, zoneHint: "1,700–2,500m" },
    { id: "ap-fuji", name: "Fuji Aztec", role: "Scion", rootstock: "M9-T337", maturityClass: "Late", bearingStartYear: 2, zoneHint: "1,500–2,200m" },
    { id: "ap-golden", name: "Golden Delicious", role: "Pollinizer", rootstock: "M9-T337", maturityClass: "Mid", bearingStartYear: 2, zoneHint: "Universal Pollinizer" },
    { id: "ap-granny", name: "Granny Smith", role: "Pollinizer", rootstock: "M9-T337", maturityClass: "Late", bearingStartYear: 2, zoneHint: "Pollinizer + Fresh" },
  ],
  Kiwi: [
    { id: "kw-hayward", name: "Hayward", role: "Female Fruiting", maturityClass: "Late", bearingStartYear: 3, pairedWith: "Tomuri", zoneHint: "High Chill" },
    { id: "kw-allison", name: "Allison", role: "Female Fruiting", maturityClass: "Mid", bearingStartYear: 3, pairedWith: "Matua", zoneHint: "Mid Hills" },
    { id: "kw-abbott", name: "Abbott", role: "Female Fruiting", maturityClass: "Early", bearingStartYear: 3, pairedWith: "Matua", zoneHint: "Low Chill (UK)" },
    { id: "kw-bruno", name: "Bruno", role: "Female Fruiting", maturityClass: "Mid", bearingStartYear: 3, pairedWith: "Matua", zoneHint: "Mid Hills" },
    { id: "kw-monty", name: "Monty", role: "Female Fruiting", maturityClass: "Mid", bearingStartYear: 3, pairedWith: "Matua", zoneHint: "High Yield" },
    { id: "kw-tomuri", name: "Tomuri", role: "Male Pollinizer", maturityClass: "Late", bearingStartYear: 3, pairedWith: "Hayward", zoneHint: "Male (1:8 ratio)" },
    { id: "kw-matua", name: "Matua", role: "Male Pollinizer", maturityClass: "Mid", bearingStartYear: 3, pairedWith: "Allison / Abbott", zoneHint: "Male (1:8 ratio)" },
  ],
};

export function getCuratedCultivarsForCrop(cropName: string): CultivarEntry[] {
  const key = Object.keys(CURATED_CULTIVARS).find(
    (k) => k.toLowerCase() === (cropName || "").trim().toLowerCase()
  );
  return key ? CURATED_CULTIVARS[key] : [];
}

// =========================================================================
// UNIVERSAL STAGE & METADATA INTERFACES
// =========================================================================

export interface UniversalStageMilestone {
  id: string;
  stageName: string;
  startDay: number;
  endDay: number;
  irrigationRequirement: "Critical" | "Moderate" | "Low" | "Withhold";
  recommendedActivity: string;
  // v2 Universal Fields (optional for legacy compatibility)
  track?: "ESTABLISHMENT" | "BEARING";
  isBiofixAnchor?: boolean;
  triggerLabel?: string;
  inputProduct?: string;
  baseDoseValue?: number;
  baseDoseUnit?: string; // e.g., "kg/ha", "g/L", "ml/L"
  canopyLitresPerTree?: number;
  weatherGuardrailRain?: boolean;
  weatherGuardrailWind?: boolean;
  beeSafeLockout?: boolean;
}

export interface BroadcastRuleConfig {
  elevationBand: string;
  targetDistricts: string;
  irrigationFilter: "All" | "Irrigated" | "Rainfed";
  channels: {
    whatsapp: boolean;
    appPush: boolean;
    voiceIvr: boolean;
    sms: boolean;
  };
  quietHoursStart: string;
  quietHoursEnd: string;
  dedupCooldownHours: number;
  rainProbabilityThresholdPct: number;
  windSpeedThresholdKmh: number;
}

export interface UniversalCropTemplateMeta {
  schemaVersion: 2;
  cropCategory: CropCategory;
  cropNameHi?: string;
  defaultAreaUnit: RegionalAreaUnit;
  anchorType: AnchorType;
  // Perennial lifecycle
  gestationYears?: number;
  bearingStartYear?: number;
  bearingEndYear?: number;
  rowSpacingM?: number;
  plantSpacingM?: number;
  defaultCanopyLitresPerTree?: number;
  enforcePollinizer?: boolean;
  minPollinizerPct?: number;
  trainingSystem?: string;
  // Variety & Rootstock registry
  cultivars?: CultivarEntry[];
  // Perennial establishment track (optional Track A)
  establishmentTimeline?: UniversalStageMilestone[];
  // Broadcast & weather guardrail configuration
  broadcastConfig?: BroadcastRuleConfig;
}

// =========================================================================
// DEFAULT STAGE PRESETS (FROM v2.0 SPECIFICATION)
// =========================================================================

export const WHEAT_SEASONAL_PRESET: UniversalStageMilestone[] = [
  { id: "wh-1", stageName: "Sowing & Basal Fertilization", startDay: 0, endDay: 1, irrigationRequirement: "Moderate", recommendedActivity: "Apply basal DAP/NPK & certified seed treatment", inputProduct: "DAP / NPK", baseDoseValue: 125, baseDoseUnit: "kg/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "wh-2", stageName: "Crown Root Initiation (CRI)", startDay: 20, endDay: 25, irrigationRequirement: "Critical", recommendedActivity: "Critical first irrigation & top-dress Urea split 1", inputProduct: "Urea", baseDoseValue: 65, baseDoseUnit: "kg/ha", weatherGuardrailRain: true, weatherGuardrailWind: false },
  { id: "wh-3", stageName: "Active Tillering & Weed Mgmt", startDay: 40, endDay: 45, irrigationRequirement: "Moderate", recommendedActivity: "Broadleaf/grassy weed management window", inputProduct: "Herbicide", baseDoseValue: 0.4, baseDoseUnit: "kg/ha", weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "wh-4", stageName: "Jointing & Node Elongation", startDay: 60, endDay: 65, irrigationRequirement: "Critical", recommendedActivity: "Irrigation 2 + Urea split 2", inputProduct: "Urea", baseDoseValue: 65, baseDoseUnit: "kg/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "wh-5", stageName: "Booting & Flag Leaf Emergence", startDay: 80, endDay: 85, irrigationRequirement: "Critical", recommendedActivity: "Maintain soil moisture for flag leaf health", inputProduct: "Irrigation", baseDoseValue: 1, baseDoseUnit: "round", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "wh-6", stageName: "Heading & Anthesis (Flowering)", startDay: 95, endDay: 105, irrigationRequirement: "Critical", recommendedActivity: "Rust & aphid scouting alert; protect panicle", inputProduct: "Propiconazole", baseDoseValue: 0.5, baseDoseUnit: "L/ha", weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "wh-7", stageName: "Milking & Dough Grain Filling", startDay: 115, endDay: 125, irrigationRequirement: "Moderate", recommendedActivity: "Terminal heat & moisture stress check", inputProduct: "Light Irrigation", baseDoseValue: 1, baseDoseUnit: "round", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "wh-8", stageName: "Physiological Maturity & Harvest", startDay: 135, endDay: 150, irrigationRequirement: "Withhold", recommendedActivity: "Stop irrigation; prepare combine/manual harvest", inputProduct: "None", baseDoseValue: 0, baseDoseUnit: "kg/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
];

export const TOMATO_DAT_PRESET: UniversalStageMilestone[] = [
  { id: "tm-1", stageName: "Transplanting & Starter Drench", startDay: 0, endDay: 2, irrigationRequirement: "Critical", recommendedActivity: "Main-field transplanting with starter root drench", inputProduct: "NPK 19:19:19", baseDoseValue: 5, baseDoseUnit: "kg/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "tm-2", stageName: "Root Establishment & Gap Filling", startDay: 10, endDay: 15, irrigationRequirement: "Moderate", recommendedActivity: "Replace gaps & maintain gentle drip moisture", inputProduct: "Humic Drench", baseDoseValue: 2.5, baseDoseUnit: "L/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "tm-3", stageName: "Vegetative Branching & Staking", startDay: 25, endDay: 35, irrigationRequirement: "Moderate", recommendedActivity: "Trellis staking & first side-dressing", inputProduct: "Urea / NPK", baseDoseValue: 45, baseDoseUnit: "kg/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "tm-4", stageName: "Flower Initiation & Fruit Set", startDay: 40, endDay: 55, irrigationRequirement: "Critical", recommendedActivity: "Boron + Calcium foliar spray for flower retention", inputProduct: "Boron + Ca", baseDoseValue: 2, baseDoseUnit: "g/L", weatherGuardrailRain: true, weatherGuardrailWind: true, beeSafeLockout: true },
  { id: "tm-5", stageName: "Rapid Fruit Sizing & First Pick", startDay: 60, endDay: 90, irrigationRequirement: "Critical", recommendedActivity: "Monitor blight & fruit-borer; start picking", inputProduct: "Fungicide", baseDoseValue: 2.5, baseDoseUnit: "g/L", weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "tm-6", stageName: "Multi-Pick Harvest & Termination", startDay: 95, endDay: 140, irrigationRequirement: "Low", recommendedActivity: "Scheduled multi-pick harvest & PHI tracking", inputProduct: "None", baseDoseValue: 0, baseDoseUnit: "kg/ha", weatherGuardrailRain: false, weatherGuardrailWind: false },
];

export const APPLE_BEARING_PRESET: UniversalStageMilestone[] = [
  { id: "ap-1", track: "BEARING", stageName: "Dormant / Winter", startDay: 0, endDay: 45, irrigationRequirement: "Low", triggerLabel: "Chill Hours < 7°C", recommendedActivity: "Structural pruning & Dormant HMO spray", inputProduct: "HMO Spray", baseDoseValue: 20, baseDoseUnit: "ml/L", canopyLitresPerTree: 1.5, weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "ap-2", track: "BEARING", stageName: "Silver Tip → Green Tip", startDay: 46, endDay: 60, irrigationRequirement: "Low", isBiofixAnchor: true, triggerLabel: "Chill ≥ 800h + 1-Tap Confirm", recommendedActivity: "Scab prevention; biofix locks spring calendar", inputProduct: "Copper Oxychloride 50% WP", baseDoseValue: 3.0, baseDoseUnit: "g/L", canopyLitresPerTree: 1.5, weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "ap-3", track: "BEARING", stageName: "Tight Cluster → Pink Bud", startDay: 61, endDay: 78, irrigationRequirement: "Moderate", triggerLabel: "+10 to +20 days post-Biofix", recommendedActivity: "Boron + Zinc foliar; powdery mildew spray", inputProduct: "Boron + Zinc", baseDoseValue: 2.0, baseDoseUnit: "g/L", canopyLitresPerTree: 1.5, weatherGuardrailRain: true, weatherGuardrailWind: true, beeSafeLockout: true },
  { id: "ap-4", track: "BEARING", stageName: "Full Bloom / Pollination", startDay: 79, endDay: 90, irrigationRequirement: "Moderate", triggerLabel: "0 to +10 days post-Pink Bud", recommendedActivity: "Pollinizer check & frost watch (NO insecticides)", inputProduct: "Insecticide Lockout", baseDoseValue: 0, baseDoseUnit: "g/L", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false, beeSafeLockout: true },
  { id: "ap-5", track: "BEARING", stageName: "Petal Fall → Fruit Set", startDay: 91, endDay: 112, irrigationRequirement: "Critical", triggerLabel: "10–12mm Fruitlet Stage", recommendedActivity: "Post-bloom scab spray & fruitlet thinning", inputProduct: "Captan / Carbendazim", baseDoseValue: 2.5, baseDoseUnit: "g/L", canopyLitresPerTree: 1.8, weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "ap-6", track: "BEARING", stageName: "Walnut-Sized Fruit Expansion", startDay: 113, endDay: 155, irrigationRequirement: "Critical", triggerLabel: "Cell Expansion Phase", recommendedActivity: "Calcium chloride spray (bitter pit) & hail-net check", inputProduct: "Calcium Chloride", baseDoseValue: 3.0, baseDoseUnit: "g/L", canopyLitresPerTree: 2.0, weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "ap-7", track: "BEARING", stageName: "Color Development & Pre-Harvest", startDay: 156, endDay: 195, irrigationRequirement: "Moderate", triggerLabel: "TSS / Starch-Iodine Check", recommendedActivity: "PHI chemical cutoff enforcement & grading", inputProduct: "None (PHI Active)", baseDoseValue: 0, baseDoseUnit: "g/L", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "ap-8", track: "BEARING", stageName: "Post-Harvest & Leaf Fall", startDay: 196, endDay: 240, irrigationRequirement: "Low", triggerLabel: "Post-Harvest Recovery", recommendedActivity: "Urea + Zinc foliar for reserve replenishment", inputProduct: "Urea + Zinc", baseDoseValue: 5.0, baseDoseUnit: "g/L", canopyLitresPerTree: 1.5, weatherGuardrailRain: true, weatherGuardrailWind: true },
];

export const KIWI_BEARING_PRESET: UniversalStageMilestone[] = [
  { id: "kw-1", track: "BEARING", stageName: "Winter Dormancy", startDay: 0, endDay: 40, irrigationRequirement: "Low", triggerLabel: "Winter Chill Period", recommendedActivity: "Cane pruning, trellis wire tensioning, dormant oil", inputProduct: "Dormant Oil", baseDoseValue: 20, baseDoseUnit: "ml/L", canopyLitresPerTree: 2.0, weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "kw-2", track: "BEARING", stageName: "Bud Swell & Bleeding", startDay: 41, endDay: 60, irrigationRequirement: "Moderate", isBiofixAnchor: true, triggerLabel: "Sap-Flow Start + 1-Tap Confirm", recommendedActivity: "Avoid late pruning cuts; basal organic & NPK", inputProduct: "Basal NPK", baseDoseValue: 150, baseDoseUnit: "g/vine", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "kw-3", track: "BEARING", stageName: "Shoot Elongation & Bud Emergence", startDay: 61, endDay: 85, irrigationRequirement: "Moderate", triggerLabel: "+15 days post-Biofix", recommendedActivity: "Cane tying on T-bar/pergola; 1:8 male:female check", inputProduct: "Micronutrient Mix", baseDoseValue: 2.0, baseDoseUnit: "g/L", canopyLitresPerTree: 2.0, weatherGuardrailRain: true, weatherGuardrailWind: true },
  { id: "kw-4", track: "BEARING", stageName: "Flowering & Pollination", startDay: 86, endDay: 105, irrigationRequirement: "Critical", triggerLabel: "Peak Bloom Window", recommendedActivity: "Bee-hive placement / assisted hand pollination", inputProduct: "Insecticide Lockout", baseDoseValue: 0, baseDoseUnit: "g/L", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false, beeSafeLockout: true },
  { id: "kw-5", track: "BEARING", stageName: "Fruit Set & Early Sizing", startDay: 106, endDay: 135, irrigationRequirement: "Critical", triggerLabel: "Post-Petal Fall", recommendedActivity: "Thin to 3–4 fruits/lateral; ramp drip fertigation", inputProduct: "NPK Fertigation", baseDoseValue: 80, baseDoseUnit: "g/vine", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "kw-6", track: "BEARING", stageName: "Rapid Fruit Growth & Summer Prune", startDay: 136, endDay: 205, irrigationRequirement: "Critical", triggerLabel: "Dry-Matter Phase", recommendedActivity: "Water-shoot tipping, shade & potassium fertigation", inputProduct: "SOP / K2O", baseDoseValue: 100, baseDoseUnit: "g/vine", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "kw-7", track: "BEARING", stageName: "Maturation & Harvest", startDay: 206, endDay: 245, irrigationRequirement: "Withhold", triggerLabel: "Brix ≥ 6.2° Check", recommendedActivity: "Stalk-free gentle picking, curing & cold grading", inputProduct: "None", baseDoseValue: 0, baseDoseUnit: "g/L", canopyLitresPerTree: 0, weatherGuardrailRain: false, weatherGuardrailWind: false },
];

export const PERENNIAL_ESTABLISHMENT_PRESET: UniversalStageMilestone[] = [
  { id: "est-1", track: "ESTABLISHMENT", stageName: "Planting & Root Establishment (M1–M3)", startDay: 1, endDay: 3, irrigationRequirement: "Critical", triggerLabel: "Months After Planting (MAP)", recommendedActivity: "Basin mulching, stake support & gentle irrigation", inputProduct: "Root Booster", baseDoseValue: 5, baseDoseUnit: "g/plant", canopyLitresPerTree: 0.5, weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "est-2", track: "ESTABLISHMENT", stageName: "Canopy Architecture Training (M4–M12)", startDay: 4, endDay: 12, irrigationRequirement: "Moderate", triggerLabel: "Leader / Cordon Training", recommendedActivity: "Central leader / T-bar training; remove premature buds", inputProduct: "Balanced NPK", baseDoseValue: 50, baseDoseUnit: "g/plant", canopyLitresPerTree: 0.8, weatherGuardrailRain: false, weatherGuardrailWind: false },
  { id: "est-3", track: "ESTABLISHMENT", stageName: "Structural Pruning & Scaffold (Yr 2)", startDay: 13, endDay: 24, irrigationRequirement: "Moderate", triggerLabel: "Year 2 Juvenile Track", recommendedActivity: "Deflower if stress-prone; build fruiting wood", inputProduct: "Calcium + Micronutrient", baseDoseValue: 2, baseDoseUnit: "g/L", canopyLitresPerTree: 1.0, weatherGuardrailRain: true, weatherGuardrailWind: true },
];

export const DEFAULT_BROADCAST_CONFIG: BroadcastRuleConfig = {
  elevationBand: "All Elevations",
  targetDistricts: "Nainital, Almora, Udham Singh Nagar",
  irrigationFilter: "All",
  channels: {
    whatsapp: true,
    appPush: true,
    voiceIvr: true,
    sms: false,
  },
  quietHoursStart: "20:30",
  quietHoursEnd: "06:30",
  dedupCooldownHours: 48,
  rainProbabilityThresholdPct: 40,
  windSpeedThresholdKmh: 15,
};

// =========================================================================
// BACKWARD-COMPATIBLE APPWRITE SERIALIZATION (<= 5000 char growthTimeline)
// =========================================================================

/**
 * Unpacks Appwrite's `growthTimeline` field which may be:
 * - A legacy JSON array of stages
 * - A v2 envelope object `{ __v: 2, stages: [...], meta: {...} }`
 */
export function unpackUniversalGrowthTimeline(raw: unknown): {
  stages: UniversalStageMilestone[];
  universalMeta?: UniversalCropTemplateMeta;
} {
  if (!raw) return { stages: [] };

  let parsed: any = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return { stages: [] };
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { stages: [] };
    }
  }

  if (Array.isArray(parsed)) {
    return { stages: parsed as UniversalStageMilestone[] };
  }

  if (parsed && typeof parsed === "object" && parsed.__v === 2) {
    return {
      stages: Array.isArray(parsed.stages) ? parsed.stages : [],
      universalMeta: parsed.meta as UniversalCropTemplateMeta | undefined,
    };
  }

  return { stages: [] };
}

/**
 * Packs stages + universal v2 metadata into a compact JSON string safe for
 * Appwrite's 5000-character `growthTimeline` attribute.
 */
export function packUniversalGrowthTimeline(
  stages: UniversalStageMilestone[],
  universalMeta?: UniversalCropTemplateMeta
): string {
  if (!universalMeta) {
    return JSON.stringify(stages || []);
  }

  const envelope = {
    __v: 2,
    stages: (stages || []).map((s) => ({
      id: s.id,
      stageName: s.stageName,
      startDay: s.startDay,
      endDay: s.endDay,
      irrigationRequirement: s.irrigationRequirement,
      recommendedActivity: s.recommendedActivity,
      ...(s.track ? { track: s.track } : {}),
      ...(s.isBiofixAnchor ? { isBiofixAnchor: true } : {}),
      ...(s.triggerLabel ? { triggerLabel: s.triggerLabel } : {}),
      ...(s.inputProduct ? { inputProduct: s.inputProduct } : {}),
      ...(s.baseDoseValue !== undefined ? { baseDoseValue: s.baseDoseValue } : {}),
      ...(s.baseDoseUnit ? { baseDoseUnit: s.baseDoseUnit } : {}),
      ...(s.canopyLitresPerTree !== undefined ? { canopyLitresPerTree: s.canopyLitresPerTree } : {}),
      ...(s.weatherGuardrailRain ? { weatherGuardrailRain: true } : {}),
      ...(s.weatherGuardrailWind ? { weatherGuardrailWind: true } : {}),
      ...(s.beeSafeLockout ? { beeSafeLockout: true } : {}),
    })),
    meta: universalMeta,
  };

  let json = JSON.stringify(envelope);
  if (json.length <= 4950) return json;

  // Compact fallback if user added many custom varieties/stages
  const trimmedMeta: UniversalCropTemplateMeta = {
    ...universalMeta,
    establishmentTimeline: undefined,
  };
  json = JSON.stringify({ ...envelope, meta: trimmedMeta });
  if (json.length <= 4950) return json;

  // Final safe fallback: preserve stages array directly so save never fails
  return JSON.stringify(envelope.stages).slice(0, 4950);
}

// =========================================================================
// PREVIEW PERSONAS & TOKEN RENDERING
// =========================================================================

export interface FarmerPreviewPersona {
  id: string;
  label: string;
  farmerName: string;
  parcelName: string;
  location: string;
  areaValue: number;
  areaUnit: RegionalAreaUnit;
  weatherSummary: string;
  windKmh: number;
  rainProbPct: number;
}

export const PREVIEW_PERSONAS: FarmerPreviewPersona[] = [
  {
    id: "hill-orchard",
    label: "8 Nali Apple (Mukteshwar, UK Hills)",
    farmerName: "Deepak",
    parcelName: "Upper Orchard",
    location: "Mukteshwar, Nainital (2,100m)",
    areaValue: 8,
    areaUnit: "NALI",
    weatherSummary: "Clear, 14°C",
    windKmh: 6,
    rainProbPct: 10,
  },
  {
    id: "plains-field",
    label: "3 Bigha Wheat (Rudrapur, Terai)",
    farmerName: "Ramesh",
    parcelName: "Plot 2 (Canal Side)",
    location: "Rudrapur, US Nagar (Plains)",
    areaValue: 3,
    areaUnit: "BIGHA_PUCCA",
    weatherSummary: "Sunny, 21°C",
    windKmh: 8,
    rainProbPct: 5,
  },
];

export function renderAdvisoryTokens(
  template: string,
  tokens: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    tokens[key] !== undefined ? String(tokens[key]) : `{{${key}}}`
  );
}
