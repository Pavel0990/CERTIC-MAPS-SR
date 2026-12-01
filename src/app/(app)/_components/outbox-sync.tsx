'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { uploadPhotos } from '@/modules/media';
import { useToast } from '@/components/ui/toast';
import { flushOutbox } from '@/lib/outbox';
import { reasonMessage } from '@/lib/vocabulary';

let flushing = false; // una sola ejecución a la vez (StrictMode monta dos veces; 'online' puede repetirse)

/**
 * Envía la cola de reportes hechos sin conexión (§6.4) al abrir la app y al volver la red.
 * Cada item lleva su idempotency_key: aunque se envíe dos veces, el servidor crea un solo reporte.
 */
export function OutboxSync({ viewerId }: { viewerId: string }) {
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    const sync = async () => {
      if (flushing || !navigator.onLine) return;
      flushing = true;
      try {
        const { sent, rejected, photoErrors } = await flushOutbox(viewerId, (entity, id, blobs) => uploadPhotos(entity, id, blobs));
        if (sent > 0) {
          toast.show(sent === 1 ? 'Enviamos el reporte que tenías pendiente.' : `Enviamos ${sent} reportes que tenías pendientes.`);
          router.refresh();
        }
        if (photoErrors > 0) toast.show('El reporte llegó, pero no pudimos subir su foto.', 'error');
        // Un reporte guardado que el municipio no acepta (fuera de la provincia, límite de envíos…) se avisa con el motivo
        for (const reason of rejected) toast.show(`Un reporte guardado no se pudo enviar: ${reasonMessage(reason)}`, 'error');
      } catch {
        // IndexedDB no disponible (modo privado): no hay cola que enviar
      } finally {
        flushing = false;
      }
    };
    void sync();
    window.addEventListener('online', sync);
    // Si falló el servidor (no la señal) no llega ningún evento 'online': se reintenta cada 2 minutos
    const retry = window.setInterval(sync, 120_000);
    return () => { window.removeEventListener('online', sync); window.clearInterval(retry); };
  }, [toast, router, viewerId]);

  return null;
}
