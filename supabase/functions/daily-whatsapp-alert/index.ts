// Envia um resumo diário APENAS ao administrador.
// Configure os secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID e ADMIN_WHATSAPP (formato internacional).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const adminPhone = Deno.env.get("ADMIN_WHATSAPP");
  const token = Deno.env.get("WHATSAPP_TOKEN");
  const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
  if (!adminPhone || !token || !phoneNumberId) {
    return new Response("Configure os secrets do WhatsApp.", { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const { data: pending, error } = await supabase
    .from("finance_entries")
    .select("description,amount,entry_date,student_id,students(name)")
    .eq("type", "pending")
    .lt("entry_date", today)
    .order("entry_date", { ascending: true });

  if (error) return new Response(error.message, { status: 500 });

  const rows = pending ?? [];
  if (rows.length === 0) {
    return new Response("Sem mensalidades vencidas; nenhum WhatsApp enviado.");
  }

  const total = rows.reduce((sum, item) => sum + Number(item.amount), 0);
  const lines = rows.slice(0, 30).map((item: any) => {
    const name = item.students?.name ?? "Aluno não identificado";
    const due = new Date(item.entry_date + "T12:00:00").toLocaleDateString("pt-BR");
    return `• ${name}: R$ ${Number(item.amount).toFixed(2).replace(".", ",")} (venc. ${due})`;
  });
  const message = `🐆 *ACADEMIA TÁTICA DE COMBATE*\n\n*Aviso administrativo: mensalidades em atraso*\n${lines.join("\n")}\n\n*Total pendente listado:* R$ ${total.toFixed(2).replace(".", ",")}\n\nMensagem enviada somente ao administrador.`;

  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: adminPhone,
      type: "text",
      text: { preview_url: false, body: message }
    })
  });

  const result = await response.text();
  return new Response(result, { status: response.ok ? 200 : 502 });
});
