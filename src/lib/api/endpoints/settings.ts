import { withCharacter } from './_helpers';

export const settingsEndpoints = {
  loans: (characterGuid: string | null = null) => withCharacter('/dashboard/loans', characterGuid),
  sessions: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/sessions', characterGuid),
  character: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/character', characterGuid),
  characterLocation: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/character/location', characterGuid),
  deliveriesSummary: (characterGuid: string | null = null) =>
    withCharacter('/dashboard/deliveries/summary', characterGuid),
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
  language: () => '/dashboard/player/language',
  rpMode: () => '/dashboard/character/rp-mode',
  player: () => '/dashboard/player',
} as const;
