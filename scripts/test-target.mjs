// Destino de las pruebas (hallazgo S-06): las E2E y scripts/staging-test-users.mjs escriben con la clave de servicio
// (cuentas, roles, reputación, contadores). Antes de la primera escritura se comprueba que el proyecto sea uno de
// pruebas declarado a propósito, nunca el que usa el sitio publicado.
//   · Supabase local (localhost / 127.0.0.1): siempre permitido.
//   · Proyecto en la nube: TEST_SUPABASE_REF tiene que coincidir con el de NEXT_PUBLIC_SUPABASE_URL, no puede ser
//     de producción y SUPABASE_ENV no puede decir "prod".

/** Proyectos que nunca reciben pruebas: el de la app publicada (DEPLOYMENT.md §4.1). */
export const PRODUCTION_REFS = ['sdhhuacuevkfvefesapu'];

/** Lanza un error, sin escribir nada, si el destino no es un proyecto de pruebas. Devuelve su referencia. */
export function assertTestTarget(env = process.env) {
  let host;
  try {
    host = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname;
  } catch {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL falta o no es una URL');
  }
  if (host === 'localhost' || host === '127.0.0.1') return 'local';
  const ref = host.endsWith('.supabase.co') ? host.split('.')[0] : null;
  if (!ref) throw new Error(`Destino desconocido (${host}): las pruebas solo corren contra Supabase local o un proyecto de pruebas`);
  if (PRODUCTION_REFS.includes(ref)) throw new Error('Este es el proyecto de la app publicada: las pruebas no pueden escribir aquí');
  if (/prod/i.test(env.SUPABASE_ENV ?? '')) throw new Error('SUPABASE_ENV dice producción: las pruebas no pueden escribir aquí');
  if (env.TEST_SUPABASE_REF !== ref) {
    throw new Error(`Falta confirmar el destino: pon TEST_SUPABASE_REF=${ref} solo si ese es el proyecto de pruebas`);
  }
  return ref;
}
