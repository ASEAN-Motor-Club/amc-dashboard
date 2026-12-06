import { withCharacter } from './_helpers';

export const settingsEndpoints = {
  loans: (characterGuid: string | null = null) => withCharacter('/dashboard/loans', characterGuid),
  sessions: (characterGuid: string | null = null, days = 30, limit = 50) =>
    withCharacter(`/dashboard/sessions?days=${days}&limit=${limit}`, characterGuid),
  character: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/character', characterGuid),
  characterLocation: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/character/location', characterGuid),
  deliveriesSummary: (characterGuid: string | null = null, days = 30) =>
    withCharacter(`/dashboard/deliveries/summary?days=${days}`, characterGuid),
  bankPreview: () => '/dashboard/bank/preview',
  bankDonate: () => '/dashboard/bank/donate',
  bankLoan: () => '/dashboard/bank/loan',
  bankBurn: () => '/dashboard/bank/burn',
  savingRate: () => '/dashboard/character/saving-rate',
  repaymentRate: () => '/dashboard/character/repayment-rate',
  ubi: () => '/dashboard/character/ubi',
  redeemVoucher: () => '/dashboard/vouchers/redeem',
  govActivate: () => '/dashboard/gov/activate',
  rename: () => '/dashboard/character/rename',
  settings: () => '/dashboard/settings',
  language: () => '/dashboard/settings/language',
  rpMode: () => '/dashboard/character/rp-mode',
  player: () => '/dashboard/player',
} as const;
