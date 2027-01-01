// Envia um resumo diário de atrasos somente ao e-mail do administrador.
// Configure SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY,
// RESEND_FROM e ADMIN_EMAIL nos secrets da Edge Function.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM");
  const adminEmail = Deno.env.get("ADMIN_EMAIL");
  if (!supabaseUrl || !serviceRoleKey || !apiKey || !from || !adminEmail) {
    return new Response("Configure os secrets do Supabase e do Resend.", { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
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
    return new Response("Sem mensalidades vencidas; nenhum e-mail enviado.");
  }

  const total = rows.reduce((sum, item) => sum + Number(item.amount), 0);
  const htmlEscapes: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => htmlEscapes[character] ?? character);
  const lines = rows.slice(0, 30).map((item) => {
    const name = item.students?.name ?? "Aluno não identificado";
    const due = new Date(item.entry_date + "T12:00:00").toLocaleDateString("pt-BR");
    const amount = `R$ ${Number(item.amount).toFixed(2).replace(".", ",")}`;
    return { text: `- ${name}: ${amount} (venc. ${due})`, html: `<tr><td>${escapeHtml(name)}</td><td>${due}</td><td>${amount}</td></tr>` };
  });
  const totalFormatted = `R$ ${total.toFixed(2).replace(".", ",")}`;
  const text = [
    "ACADEMIA TÁTICA DE COMBATE",
    "",
    "Aviso administrativo: mensalidades em atraso",
    ...lines.map((line) => line.text),
    "",
    `Total pendente: ${totalFormatted}`,
    "",
    "E-mail enviado somente ao administrador.",
  ].join("\n");
  const html = `<main style="font-family:Arial,sans-serif;color:#202124;max-width:680px;margin:auto">
    <h1 style="font-size:20px">ACADEMIA TÁTICA DE COMBATE</h1>
    <p>Aviso administrativo: mensalidades em atraso</p>
    <table style="border-collapse:collapse;width:100%">
      <thead><tr><th style="text-align:left;border-bottom:1px solid #ddd;padding:8px">Aluno</th><th style="text-align:left;border-bottom:1px solid #ddd;padding:8px">Vencimento</th><th style="text-align:left;border-bottom:1px solid #ddd;padding:8px">Valor</th></tr></thead>
      <tbody>${lines.map((line) => line.html).join("")}</tbody>
    </table>
    <p><strong>Total pendente: ${totalFormatted}</strong></p>
    <small>E-mail enviado somente ao administrador.</small>
  </main>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [adminEmail], subject: "Mensalidades em atraso — Academia Tática de Combate", text, html }),
  });

  const result = await response.text();
  return new Response(result || (response.ok ? "E-mail enviado ao administrador." : "Falha ao enviar e-mail."), {
    status: response.ok ? 200 : 502,
    headers: { "Content-Type": response.ok ? "application/json" : "text/plain; charset=utf-8" },
  });
});
