import { describe, expect, test } from 'bun:test';
import { calculateTaskPrice, KZ_PER_CREDIT } from '../src/lib/taskPricing';

describe('preços por voz ou partição', () => {
  test('arranjo custa 100 Kz e 2 créditos por voz', () => {
    expect(calculateTaskPrice('arranjo', 1)).toEqual({ voiceCount: 1, kz: 100, credits: 2 });
  });

  test('transcrição custa 50 Kz e 1 crédito por voz', () => {
    expect(calculateTaskPrice('transcricao', 1)).toEqual({ voiceCount: 1, kz: 50, credits: 1 });
  });

  test('multiplica o total pela quantidade escolhida', () => {
    expect(calculateTaskPrice('arranjo', 4)).toEqual({ voiceCount: 4, kz: 400, credits: 8 });
  });

  test('mantém a conversão de 50 Kz por crédito', () => {
    expect(KZ_PER_CREDIT).toBe(50);
  });
});