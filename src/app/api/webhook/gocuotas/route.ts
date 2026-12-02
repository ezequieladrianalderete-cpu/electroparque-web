import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { notifyNewSale } from '@/lib/notify';
import { syncOrderToStockApp } from '@/lib/stockAppSync';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { order_reference_id, status, order_id } = body;
    // Log del cuerpo crudo: si GoCuotas cambia el formato del webhook en algún momento
    // (o manda campos con otro nombre), esto queda visible en los logs de Vercel en vez
    // de fallar en silencio.
    console.log('Webhook GoCuotas recibido:', JSON.stringify(body));

    if (!order_reference_id) return NextResponse.json({ ok: true });

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    let newStatus = 'pending';
    if (status === 'approved') newStatus = 'paid';
    else if (status === 'rejected' || status === 'cancelled' || status === 'expired') newStatus = 'cancelled';

    const { data: existingOrder } = await supabase.from('orders')
      .select('status,order_number,customer_name,customer_phone,customer_email,total,items,shipping_address,tienda')
      .eq('id', order_reference_id).single();

    // Igual que con Mercado Pago: un aviso repetido no tiene que volver atrás un pedido que ya avanzó
    // (Preparando, Enviado...) ni cancelar uno que ya se pagó.
    const previo = existingOrder?.status || 'pending';
    const cambia = newStatus === 'paid' ? (previo === 'pending' || previo === 'cancelled') : previo === 'pending';

    const { error: updateError } = !cambia ? { error: null } : await supabase.from('orders').update({
      status: newStatus,
      payment_id: order_id ? String(order_id) : null,
      updated_at: new Date().toISOString(),
    }).eq('id', order_reference_id);

    if (updateError) {
      console.error(`Webhook GoCuotas: no se pudo actualizar el pedido ${order_reference_id}: ${updateError.message}`);
      return NextResponse.json({ error: 'No se pudo actualizar el pedido, reintentar' }, { status: 502 });
    }

    if (newStatus === 'paid' && cambia && existingOrder && existingOrder.status !== 'paid') {
      await notifyNewSale(existingOrder as any);
    }
    if (newStatus === 'paid') {
      try { await syncOrderToStockApp(supabase, order_reference_id); }
      catch (syncErr: any) { console.error(`Webhook GoCuotas: fallo la sync de stock del pedido ${order_reference_id}: ${syncErr?.message || syncErr}`); }
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('Webhook GoCuotas: error inesperado:', err?.message || err);
    return NextResponse.json({ ok: true });
  }
}
