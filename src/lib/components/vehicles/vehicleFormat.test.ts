import { describe, expect, it } from 'vitest';
import type { DecalSummary, VehicleCatalogItem, VehicleSummary } from '$lib/api/types/vehicles';
import {
  filterCatalog,
  filterDecals,
  filterVehicles,
  formatCurrency,
  formatDamagePercent,
  formatLocation,
  formatMassKg,
  formatPowerSummary,
  isValidVehicleId,
  parseRentalsTab,
  vehicleDisplayName,
  vehicleErrorMessage,
} from './vehicleFormat';

const SAMPLE_VEHICLES: VehicleSummary[] = [
  {
    id: 1,
    vehicle_id: 101,
    vehicle_key: 'Elisa2',
    vehicle_name: 'Elisa2',
    label: 'Elisa 2',
    alias: 'Track Pony',
    rental: false,
    is_company: false,
    cost: 20000,
  },
  {
    id: 2,
    vehicle_id: 202,
    vehicle_key: 'SemiTruck_01',
    vehicle_name: 'FL1',
    label: 'FL1',
    alias: null,
    rental: true,
    is_company: true,
    company_name: 'Jeju Freight',
    cost: 160000,
  },
];

const SAMPLE_CATALOG: VehicleCatalogItem[] = [
  {
    key: 'Daffy',
    label: 'Daffy',
    cost: 8000,
    vehicle_type: 'Passenger',
    chassis_kg: 920,
    dealership_count: 2,
  },
  {
    key: 'Titan',
    label: 'Titan',
    cost: 180000,
    vehicle_type: 'Truck',
    chassis_kg: 6800,
    dealership_count: 0,
  },
  {
    key: 'Elisa2',
    label: 'Elisa 2',
    cost: 20000,
    vehicle_type: 'Passenger',
    chassis_kg: 1240,
    dealership_count: 1,
  },
];

const SAMPLE_DECALS: DecalSummary[] = [
  {
    id: 10,
    name: 'Club Stripe',
    hash: 'deadbeef00112233',
    vehicle_key: 'Elisa2',
    vehicle_label: 'Elisa 2',
    created_at: null,
    can_apply: true,
  },
  {
    id: 11,
    name: 'Cargo Blue',
    hash: 'cafebabe44556677',
    vehicle_key: 'Titan',
    vehicle_label: 'Titan',
    created_at: null,
    can_apply: false,
  },
];

describe('vehicleFormat helpers', () => {
  it('validates positive integer vehicle IDs', () => {
    expect(isValidVehicleId('42')).toBe(42);
    expect(isValidVehicleId('0')).toBeNull();
    expect(isValidVehicleId('-5')).toBeNull();
    expect(isValidVehicleId('catalog')).toBeNull();
    expect(isValidVehicleId(undefined)).toBeNull();
  });

  it('parses rentals tab with market fallback', () => {
    expect(parseRentalsTab('own')).toBe('own');
    expect(parseRentalsTab('market')).toBe('market');
    expect(parseRentalsTab('unknown')).toBe('market');
    expect(parseRentalsTab(null)).toBe('market');
  });

  it('formats display name, currency, mass, location, damage, and power', () => {
    expect(vehicleDisplayName(SAMPLE_VEHICLES[0])).toBe('Track Pony');
    expect(vehicleDisplayName(SAMPLE_VEHICLES[1])).toBe('FL1');
    expect(formatCurrency(20000)).toBe('$20,000');
    expect(formatCurrency(null)).toBe('—');
    expect(formatMassKg(1420.4)).toBe('1,420 kg');
    expect(formatMassKg(null)).toBe('Unknown');
    expect(formatLocation({ x: 10.6, y: -20.2, z: 5.1 })).toBe('11, -20, 5');
    expect(formatLocation(null)).toBe('Not recorded');
    expect(formatDamagePercent(0.25)).toBe('25%');
    expect(formatDamagePercent(null)).toBe('—');
    expect(formatPowerSummary({ peak_hp: 312.4, peak_power_rpm: 6800 })).toBe(
      '312.4 hp @ 6,800 rpm',
    );
    expect(formatPowerSummary({ peak_hp: 200, is_ev: true })).toBe('200 hp (EV)');
    expect(formatPowerSummary(undefined)).toBe('Unknown');
  });

  it('filters vehicles by scope and search query', () => {
    expect(filterVehicles(SAMPLE_VEHICLES, '', 'all')).toHaveLength(2);
    expect(filterVehicles(SAMPLE_VEHICLES, '', 'personal').map((v) => v.id)).toEqual([1]);
    expect(filterVehicles(SAMPLE_VEHICLES, '', 'company').map((v) => v.id)).toEqual([2]);
    expect(filterVehicles(SAMPLE_VEHICLES, '', 'rental').map((v) => v.id)).toEqual([2]);
    expect(filterVehicles(SAMPLE_VEHICLES, 'jeju', 'all').map((v) => v.id)).toEqual([2]);
    expect(filterVehicles(SAMPLE_VEHICLES, 'pony', 'all').map((v) => v.id)).toEqual([1]);
  });

  it('filters and sorts catalog items cleanly', () => {
    expect(filterCatalog(SAMPLE_CATALOG, '', 'all', false, 'cost_asc').map((c) => c.key)).toEqual([
      'Daffy',
      'Elisa2',
      'Titan',
    ]);
    expect(filterCatalog(SAMPLE_CATALOG, '', 'all', false, 'cost_desc').map((c) => c.key)).toEqual([
      'Titan',
      'Elisa2',
      'Daffy',
    ]);
    expect(
      filterCatalog(SAMPLE_CATALOG, '', 'Passenger', true, 'label_asc').map((c) => c.key),
    ).toEqual(['Daffy', 'Elisa2']);
    expect(filterCatalog(SAMPLE_CATALOG, '', 'all', false, 'mass_desc').map((c) => c.key)).toEqual([
      'Titan',
      'Elisa2',
      'Daffy',
    ]);
  });

  it('filters decals and maps error codes', () => {
    expect(filterDecals(SAMPLE_DECALS, 'deadbeef').map((d) => d.id)).toEqual([10]);
    expect(filterDecals(SAMPLE_DECALS, 'titan').map((d) => d.id)).toEqual([11]);
    expect(vehicleErrorMessage('offline')).toContain('online');
    expect(vehicleErrorMessage('alias_too_long')).toContain('32');
  });
});
