import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendKey = Deno.env.get("RESEND_API_KEY")!;
    const resendFrom = Deno.env.get("RESEND_FROM")!;
    const adminEmail = Deno.env.get("ADMIN_EMAIL")!;

    if (!supabaseUrl || !serviceKey || !resendKey || !resendFrom || !adminEmail) {
      throw new Error("Faltam configurações obrigatórias.");
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    // Teste manual de envio de e-mail
    const requestBody = await req.json().catch(() => ({}));

    if (requestBody.testEmail === true) {
      const testResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: ["anderblah79@gmail.com"],
          subject: "Teste de e-mail - Academia Tática de Combate",
          html: `
            <h2>Academia Tática de Combate</h2>
            <p>Teste de envio realizado com sucesso!</p>
            <p>O sistema financeiro está conectado ao serviço de e-mail.</p>
          `,
        }),
      });

      const testResult = await testResponse.json();

      if (!testResponse.ok) {
        throw new Error(testResult.message || "Falha no envio pelo Resend.");
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "E-mail de teste enviado ao administrador.",
          resend: testResult,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    }
    // Data atual no horário de Brasília
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    // Busca cobranças vencidas ainda não pagas
    const { data: pending, error } = await supabase
      .from("finance_entries")
      .select("description, amount, entry_date, category, students(name)")
      .eq("type", "pending")
      .is("cancelled_at", null)
      .lt("entry_date", today)
      .order("entry_date", { ascending: true });

    if (error) throw error;

    // Não envia e-mail quando não existem pendências
    if (!pending || pending.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: "Nenhuma cobrança em atraso.",
        }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    }

    const money = (value: number) =>
      Number(value).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });

    const dateBR = (value: string) =>
      new Date(value + "T12:00:00").toLocaleDateString("pt-BR");

    const escapeHtml = (value: string) =>
      String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]!);

    const categories = [
      "Mensalidade",
      "Graduação",
      "Uniforme",
    ];

    const grouped = categories.map((category) => {
      const items = pending.filter(
        (entry) => entry.category === category,
      );

      const total = items.reduce(
        (sum, entry) => sum + Number(entry.amount),
        0,
      );

      return { category, items, total };
    });

    const totalGeneral = pending.reduce(
      (sum, entry) => sum + Number(entry.amount),
      0,
    );

    const rows = grouped
      .filter((group) => group.items.length > 0)
      .map((group) => `
        <h3>${group.category}</h3>
        <p>
          ${group.items.map((entry) => `
            <strong>${escapeHtml(entry.students?.name || "Aluno não identificado")}</strong><br>
            ${escapeHtml(entry.description)}<br>
            Vencimento: ${dateBR(entry.entry_date)}<br>
            Valor: ${money(Number(entry.amount))}
            <br><br>
          `).join("")}
        </p>
        <strong>Subtotal: ${money(group.total)}</strong>
      `)
      .join("<hr>");

    const html = `
      <div style="font-family:Arial,sans-serif;color:#222;max-width:650px">
        <h2 style="color:#b58a32">
          Academia Tática de Combate
        </h2>

        <h3>Aviso diário de cobranças em atraso</h3>

        <p>Foram identificadas cobranças vencidas e ainda pendentes:</p>

        ${rows}

        <hr>

        <h2>Total em atraso: ${money(totalGeneral)}</h2>

        <p>Quantidade de cobranças: ${pending.length}</p>

        <p style="color:#777;font-size:12px">
          Mensagem automática do sistema financeiro da Academia Tática de Combate.
        </p>
      </div>
    `;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [adminEmail],
        subject: `Aviso financeiro - ${pending.length} cobrança(s) em atraso`,
        html,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Erro ao enviar e-mail pelo Resend.",
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Aviso enviado ao administrador.",
        totalPendencias: pending.length,
        totalEmAtraso: totalGeneral,
      }),
      {
        headers: { "Content-Type": "application/json" },
      },
    );

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
});