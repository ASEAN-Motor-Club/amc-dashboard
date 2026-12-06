import type {
  CatalogSortKey,
  DecalSummary,
  RentalsTabId,
  VehicleCatalogItem,
  VehicleFilterScope,
  VehicleLocation,
  VehiclePowerBreakdown,
  VehicleSummary,
} from '$lib/api/types/vehicles';

export function isValidVehicleId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseRentalsTab(value: string | null | undefined): RentalsTabId {
  return value === 'own' ? 'own' : 'market';
}

export function vehicleDisplayName(
  vehicle: Pick<VehicleSummary, 'alias' | 'label' | 'vehicle_name' | 'vehicle_key' | 'id'>,
): string {
  const modelLabel =
    vehicle.label || vehicle.vehicle_name || vehicle.vehicle_key || `Vehicle #${vehicle.id}`;
  if (vehicle.alias && vehicle.alias.trim()) {
    return vehicle.alias.trim();
  }
  return modelLabel;
}

export function vehicleModelLabel(
  vehicle: Pick<VehicleSummary, 'label' | 'vehicle_name' | 'vehicle_key' | 'id'>,
): string {
  return vehicle.label || vehicle.vehicle_name || vehicle.vehicle_key || `Vehicle #${vehicle.id}`;
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatMassKg(kg: number | null | undefined): string {
  if (kg === null || kg === undefined || !Number.isFinite(kg)) {
    return 'Unknown';
  }
  return `${Math.round(kg).toLocaleString('en-US')} kg`;
}

export function formatLocation(loc: VehicleLocation | null | undefined): string {
  if (!loc) return 'Not recorded';
  return `${Math.round(loc.x).toLocaleString('en-US')}, ${Math.round(loc.y).toLocaleString('en-US')}, ${Math.round(loc.z).toLocaleString('en-US')}`;
}

export function formatPowerSummary(power: VehiclePowerBreakdown | undefined): string {
  if (!power || power.peak_hp === null || power.peak_hp === undefined) {
    return 'Unknown';
  }
  if (power.is_ev) {
    return `${power.peak_hp.toFixed(0)} hp (EV)`;
  }
  const rpm = power.peak_power_rpm ? ` @ ${power.peak_power_rpm.toLocaleString('en-US')} rpm` : '';
  return `${power.peak_hp.toFixed(1)} hp${rpm}`;
}

export function formatDamagePercent(damage: number | null | undefined): string {
  if (damage === null || damage === undefined || !Number.isFinite(damage)) {
    return '—';
  }
  return `${Math.round(damage * 100)}%`;
}

export function filterVehicles(
  items: readonly VehicleSummary[],
  query: string,
  scope: VehicleFilterScope = 'all',
): VehicleSummary[] {
  const q = query.trim().toLowerCase();
  return items.filter((v) => {
    if (scope === 'personal' && v.is_company) return false;
    if (scope === 'company' && !v.is_company) return false;
    if (scope === 'rental' && !v.rental) return false;
    if (!q) return true;
    const haystack = [
      v.alias ?? '',
      v.label ?? '',
      v.vehicle_name ?? '',
      v.vehicle_key ?? '',
      v.company_name ?? '',
      v.owner_name ?? '',
      String(v.id),
      v.vehicle_id ? String(v.vehicle_id) : '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function filterCatalog(
  items: readonly VehicleCatalogItem[],
  query: string,
  vehicleType: string = 'all',
  stockedOnly: boolean = false,
  sort: CatalogSortKey = 'cost_asc',
): VehicleCatalogItem[] {
  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (vehicleType !== 'all' && (item.vehicle_type ?? 'Other') !== vehicleType) return false;
    if (stockedOnly && item.dealership_count <= 0) return false;
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) ||
      item.key.toLowerCase().includes(q) ||
      (item.vehicle_type ?? '').toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sort) {
      case 'cost_desc':
        return b.cost - a.cost || a.label.localeCompare(b.label);
      case 'label_asc':
        return a.label.localeCompare(b.label);
      case 'mass_desc':
        return (b.chassis_kg ?? -1) - (a.chassis_kg ?? -1) || a.label.localeCompare(b.label);
      case 'cost_asc':
      default:
        return a.cost - b.cost || a.label.localeCompare(b.label);
    }
  });
  return sorted;
}

export function filterDecals(items: readonly DecalSummary[], query: string): DecalSummary[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter((d) =>
    [d.name, d.hash ?? '', d.vehicle_label ?? '', d.vehicle_key ?? '']
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

export function vehicleErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'offline':
      return 'Your character must be online in game to spawn or despawn a vehicle.';
    case 'forbidden':
      return 'You do not have permission to manage that vehicle or decal.';
    case 'not_found':
      return 'That vehicle or decal could not be found.';
    case 'not_for_rental':
      return 'That vehicle is no longer listed for rental.';
    case 'invalid_character':
      return 'Selected character is invalid or does not belong to you.';
    case 'alias_too_long':
      return 'Vehicle alias must be 32 characters or fewer.';
    case 'mod_unavailable':
      return 'The game mod server is currently unavailable. Try again shortly.';
    case 'spawn_failed':
      return 'Failed to spawn the rental vehicle in game. Try again shortly.';
    case 'despawn_failed':
      return 'Failed to despawn the active vehicle in game. Try again shortly.';
    default:
      return 'The garage action could not be completed right now.';
  }
}
