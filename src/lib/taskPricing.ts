export type BillableServiceType = 'arranjo' | 'transcricao';

export const KZ_PER_CREDIT = 50;

const PRICE_PER_VOICE_KZ: Record<BillableServiceType, number> = {
  arranjo: 100,
  transcricao: 50,
};

export function calculateTaskPrice(serviceType: BillableServiceType | null, voiceCount: number) {
  if (!serviceType) return { voiceCount: 0, kz: 0, credits: 0 };

  const count = Number.isFinite(voiceCount) ? Math.max(1, Math.floor(voiceCount)) : 1;
  const kz = PRICE_PER_VOICE_KZ[serviceType] * count;

  return { voiceCount: count, kz, credits: kz / KZ_PER_CREDIT };
}