export interface VehicleLocation {
  x: number;
  y: number;
  z: number;
}

export interface VehicleSummary {
  id: number;
  vehicle_id?: number | null;
  vehicle_key: string | null;
  vehicle_name?: string | null;
  label?: string;
  alias: string | null;
  rental: boolean;
  for_sale?: boolean;
  spawn_on_restart?: boolean;
  is_company: boolean;
  company_guid?: string | null;
  company_name?: string | null;
  owner_name?: string | null;
  cost?: number | null;
  parts_count?: number;
  has_decal?: boolean;
  location?: VehicleLocation | null;
}

export interface VehicleListResponse {
  character_guid: string | null;
  character_name?: string | null;
  items: VehicleSummary[];
}

export interface VehicleBodyColor {
  MaterialSlotName?: string;
  Color?: { R?: number; G?: number; B?: number; A?: number };
}

export interface VehicleDetailResponse extends VehicleSummary {
  character_guid?: string | null;
  asset_path?: string | null;
  decal_layers_count?: number;
  body_colors?: VehicleBodyColor[];
  profit_share?: number | null;
  can_manage?: boolean;
}

export interface VehiclePartItem {
  key?: string;
  slot?: number;
  slot_name?: string;
  display_name?: string;
  final_drive_ratio?: string | null;
  mass_kg?: number | null;
  damage?: number | null;
  is_custom?: boolean;
  mod_label?: string | null;
  is_incompatible?: boolean;
  incompatible_reason?: string | null;
  [extra: string]: unknown;
}

export interface VehicleCustomPart {
  key: string;
  slot: string;
  slot_value: number;
}

export interface VehicleIncompatiblePart {
  key: string;
  slot: string;
  slot_value: number;
  vehicle_type?: string;
  allowed_types?: string[];
  reason?: string;
}

export interface VehiclePowerBreakdown {
  peak_hp?: number | null;
  peak_power_rpm?: number | null;
  peak_torque_nm?: number | null;
  peak_torque_rpm?: number | null;
  engine_key?: string | null;
  intake_key?: string | null;
  turbo_key?: string | null;
  is_ev?: boolean;
  lines?: string[];
}

export interface VehicleWeightBreakdown {
  chassis_kg?: number | null;
  parts_kg?: number;
  total_kg?: number | null;
  resolved?: number;
  uncounted?: number;
  pwr_hp_per_t?: number | null;
  lines?: string[];
}

export interface VehiclePartsResponse {
  vehicle_id: number;
  in_game_vehicle_id?: number | null;
  vehicle_key?: string | null;
  vehicle_label?: string;
  parts: VehiclePartItem[];
  modded: boolean;
  custom_parts?: VehicleCustomPart[];
  incompatible_parts?: VehicleIncompatiblePart[];
  power?: VehiclePowerBreakdown;
  weight?: VehicleWeightBreakdown;
}

export interface VehicleCatalogItem {
  key: string;
  label: string;
  cost: number;
  asset_path?: string | null;
  object_name?: string | null;
  vehicle_type?: string | null;
  chassis_kg?: number | null;
  dealership_count: number;
}

export interface VehicleCatalogResponse {
  items: VehicleCatalogItem[];
}

export interface DecalSummary {
  id: number;
  name: string;
  hash?: string;
  vehicle_key?: string | null;
  vehicle_label?: string | null;
  private?: boolean;
  price?: number;
  layers_count?: number;
  preview_colors?: string[];
  created_at: string | null;
  can_apply: boolean;
}

export interface DecalListResponse {
  items: DecalSummary[];
}

export interface RentalListResponse {
  character_guid?: string | null;
  character_name?: string | null;
  own: VehicleSummary[];
  market: VehicleSummary[];
}

export interface ActionStatusResponse {
  status: string;
  rental?: boolean | null;
}

export type VehicleFilterScope = 'all' | 'personal' | 'company' | 'rental';
export type RentalsTabId = 'own' | 'market';
export type CatalogSortKey = 'cost_asc' | 'cost_desc' | 'label_asc' | 'mass_desc';
