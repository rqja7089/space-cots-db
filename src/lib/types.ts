export type Role = "ADMIN" | "VIEWER";

export type PartCategory =
  | "RESISTOR"
  | "CAPACITOR"
  | "INDUCTOR"
  | "DIODE"
  | "TRANSISTOR"
  | "IC"
  | "CONNECTOR"
  | "POWER"
  | "SENSOR"
  | "RF"
  | "OTHER";

export type MarketClass = "AUTOMOTIVE" | "INDUSTRIAL";

export type LifecycleStatus = "ACTIVE" | "NRND" | "OBSOLETE";
export type QualificationLevel =
  | "GRADE_1"
  | "GRADE_2"
  | "GRADE_3"
  | "CUSTOM"
  | "UNVERIFIED";

export type SpaceQualification = {
  id: string;
  partId: string;
  radiationTidKrad: number | null;
  radiationSeeStatus: string;
  latchUpTested: "Y" | "N" | null;
  operatingTempMin: number | null;
  operatingTempMax: number | null;
  screeningLevel: string | null;
  deratingApplied: "Y" | "N" | null;
  qualificationLevel: QualificationLevel;
  notes: string | null;
};

export type Heritage = {
  id: string;
  missionName: string;
  agency: string;
  launchDate: string | null;
  orbitType: string;
  result: string;
  notes: string | null;
};

export type TestReport = {
  id: string;
  testType: string;
  testDate: string | null;
  reportFileUrl: string | null;
  resultSummary: string | null;
};

export type Supplier = {
  id: string;
  name: string;
  contactInfo: string | null;
  leadTimeWeeks: number | null;
  country: string | null;
};

export type Part = {
  id: string;
  partNumber: string;
  manufacturer: string;
  category: PartCategory;
  description: string | null;
  packageType: string | null;
  datasheetUrl: string | null;
  userManualUrl?: string | null;
  ratings?: string | null;
  partGrade?: string | null;
  marketClass?: MarketClass;
  registrationNumber?: string | null;
  specSheetUrl?: string | null;
  rohsStatus: string;
  lifecycleStatus: LifecycleStatus;
  isUnverified: boolean;
  esaQplListed?: boolean;
  jaxaQplListed?: boolean;
  qplReference?: string | null;
  createdAt: string;
  updatedAt: string;
  spaceQualification?: SpaceQualification | null;
  heritage?: Heritage[];
  testReports?: TestReport[];
  alternates?: Array<{
    id: string;
    compatibilityNote: string | null;
    alternatePart: Pick<
      Part,
      | "id"
      | "partNumber"
      | "manufacturer"
      | "category"
      | "lifecycleStatus"
      | "isUnverified"
    >;
  }>;
  suppliers?: Array<{
    id: string;
    unitPrice: string | null;
    currency: string | null;
    supplier: Pick<Supplier, "id" | "name" | "country">;
  }>;
  _count?: {
    heritage: number;
    testReports: number;
    alternates: number;
  };
};

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type DashboardData = {
  totals: {
    parts: number;
    unverified: number;
    nrnd: number;
    obsolete: number;
  };
  byQualification: { level: string; count: number }[];
  byCategory: { category: string; count: number }[];
  recentParts: Part[];
  recentAudits: Array<{
    id: string;
    entityType: string;
    entityId: string | null;
    action: string;
    createdAt: string;
    user: { email: string; name: string | null } | null;
  }>;
  alerts: { eolImminent: number; unverified: number };
};

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
};
