'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Cartel de pantalla completa: Electro Parque ahora es VOLT. Tapa toda la tienda y no deja usarla; solo lleva a VOLT.
// Se prende/apaga y se cambian textos y link en /admin/configuracion → "Aviso: ahora somos VOLT".
// No aparece en el panel (/admin) ni en las pantallas de pago (/checkout), que VOLT sigue usando.
export function AvisoVolt({ settings }: { settings: Record<string, string> }) {
  const path = usePathname() || '/';
  const activo = settings.aviso_volt !== 'off' && !path.startsWith('/admin') && !path.startsWith('/checkout');
  const url = settings.aviso_volt_url || 'https://voltargentina.com';
  const titulo = settings.aviso_volt_titulo || 'Electro Parque ahora es VOLT';
  const texto = settings.aviso_volt_texto || 'Nos transformamos: los mismos CarPlay para moto, la misma atención y garantía, ahora con nombre nuevo. Toda nuestra tienda está en VOLT.';
  const boton = settings.aviso_volt_boton || 'Ir a VOLT';

  useEffect(() => {
    if (!activo) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [activo]);

  if (!activo) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="aviso-volt-t"
      style={{ position: 'fixed', inset: 0, zIndex: 2147483647, display: 'grid', placeItems: 'center', padding: 24, background: 'radial-gradient(circle at 50% 30%, #0d2a44 0%, #05070b 70%)', color: '#fff', textAlign: 'center', overflowY: 'auto' }}>
      <div style={{ maxWidth: 560 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://voltargentina.com/brand/volt-mark.svg" alt="VOLT" style={{ width: 'min(70vw, 300px)', height: 'auto', margin: '0 auto 28px', display: 'block' }} />
        <h1 id="aviso-volt-t" style={{ fontSize: 'clamp(28px, 6vw, 44px)', fontWeight: 800, lineHeight: 1.1, margin: '0 0 16px' }}>{titulo}</h1>
        <p style={{ fontSize: 'clamp(16px, 2.6vw, 19px)', lineHeight: 1.5, opacity: 0.85, margin: '0 0 30px' }}>{texto}</p>
        <a href={url} style={{ display: 'inline-block', padding: '17px 40px', borderRadius: 999, background: '#1d9fe0', color: '#fff', fontWeight: 700, fontSize: 18, textDecoration: 'none', boxShadow: '0 10px 30px rgba(29,159,224,.4)' }}>{boton} →</a>
        <p style={{ marginTop: 18, fontSize: 14, opacity: 0.6 }}>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</p>
      </div>
    </div>
  );
}
