import { describe, expect, it } from 'vitest';
import { assertTestTarget } from '../../scripts/test-target.mjs';

// S-06: las E2E y el script de cuentas de prueba solo escriben en un proyecto de pruebas declarado.
const url = (ref: string) => `https://${ref}.supabase.co`;

describe('assertTestTarget', () => {
  it('permite Supabase local sin más', () => {
    expect(assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321' })).toBe('local');
    expect(assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: 'http://localhost:54321' })).toBe('local');
  });

  it('permite un proyecto en la nube solo si TEST_SUPABASE_REF lo confirma', () => {
    expect(assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: url('pruebas123'), TEST_SUPABASE_REF: 'pruebas123' })).toBe('pruebas123');
    expect(() => assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: url('pruebas123') })).toThrow(/TEST_SUPABASE_REF=pruebas123/);
    expect(() => assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: url('pruebas123'), TEST_SUPABASE_REF: 'otro' })).toThrow();
  });

  it('nunca acepta el proyecto de la app publicada, aunque se confirme', () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: url('sdhhuacuevkfvefesapu'), TEST_SUPABASE_REF: 'sdhhuacuevkfvefesapu' };
    expect(() => assertTestTarget(env)).toThrow(/app publicada/);
  });

  it('rechaza SUPABASE_ENV de producción, destinos desconocidos y URL vacía', () => {
    expect(() => assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: url('pruebas123'), TEST_SUPABASE_REF: 'pruebas123', SUPABASE_ENV: 'production' })).toThrow(/producción/);
    expect(() => assertTestTarget({ NEXT_PUBLIC_SUPABASE_URL: 'https://db.ejemplo.com', TEST_SUPABASE_REF: 'db' })).toThrow(/desconocido/);
    expect(() => assertTestTarget({})).toThrow(/URL/);
  });
});
