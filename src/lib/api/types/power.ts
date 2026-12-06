export interface PowerVehicle {
  id: string;
  name: string;
  default_engine: string;
  category: string | null;
  fuel: string;
  chassis_kg: number | null;
}

export interface PowerClass {
  id: number;
  name: string;
  max_hp: number;
}

export interface PowerVehiclesResponse {
  vehicles: PowerVehicle[];
  classes: PowerClass[];
}

export interface PowerEnginePart {
  id: string;
  slot: 'engine';
  type: 'Engine';
  engine_asset: string | null;
  category: string | null;
  mass_kg: number | null;
  cost: number | null;
  fuel: string;
  is_default: boolean;
}

export interface PowerIntakePart {
  id: string;
  slot: 'intake';
  type: 'Intake';
  cost: number;
  slope: number;
  base_rpm_ratio: number;
  mass_kg: number | null;
}

export interface PowerTurboPart {
  id: string;
  slot: 'turbocharger';
  type: 'Turbocharger';
  cost: number;
  torque_multiplier: number;
  base_torque_multiplier: number;
  is_eco: boolean;
  mass_kg: number | null;
}

export interface PowerProvenanceSummary {
  model_version?: string;
  data_version?: string;
  generated?: string;
}

export interface PowerPartsResponse {
  vehicle: string | null;
  vehicle_name: string | null;
  default_engine: string | null;
  chassis_kg: number | null;
  parts: Record<string, unknown>[];
  engines: PowerEnginePart[];
  intakes: PowerIntakePart[];
  turbochargers: PowerTurboPart[];
  provenance: PowerProvenanceSummary;
}

export interface PowerCurvePoint {
  rpm: number;
  torque_nm: number;
  power_hp: number;
}

export interface PowerSetupResponse {
  vehicle: string | null;
  vehicle_name: string | null;
  engine_part: string;
  engine_asset: string;
  intake_part: string | null;
  turbo_part: string | null;
  fuel: string;
  is_ev: boolean;
  max_rpm: number;
  hp: number | null;
  peak_power_kw: number | null;
  peak_power_rpm: number | null;
  peak_torque_nm: number | null;
  peak_torque_rpm: number | null;
  engine_mass_kg: number | null;
  chassis_kg: number | null;
  parts_kg: number | null;
  weight_kg: number | null;
  power_to_weight: number | null;
  cost: number | null;
  model_version: string;
  data_version: string;
  curve_points: PowerCurvePoint[];
}

export interface PowerRecommendHit {
  engine_part: string;
  engine_asset: string;
  intake_part: string | null;
  turbo_part: string | null;
  branch: string;
  peak_power_hp: number;
  peak_torque_nm: number;
  peak_power_rpm: number;
  peak_torque_rpm: number;
  mass_kg: number;
  category: string;
  cost: number;
}

export interface PowerRecommendResponse {
  vehicle: string | null;
  target_hp: number;
  target_class: string | null;
  tolerance: number;
  results: PowerRecommendHit[];
}

export interface PowerValidationCase {
  method?: string;
  case?: string;
  residual?: string;
  in_game?: Record<string, number>;
  model?: Record<string, number>;
}

export interface PowerSourceInfo {
  mod?: string | null;
  game_version?: string | null;
  workshop_file?: string | null;
  note?: string | null;
}

export interface PowerVersionResponse {
  model_version: string;
  data_version: string;
  generated: string;
  validation: PowerValidationCase;
  validation_integra: PowerValidationCase;
  sources: Record<string, PowerSourceInfo>;
}
