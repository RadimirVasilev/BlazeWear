import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

serve(async (req: Request): Promise<Response> => {
  try {
    if (req.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    if (!resendApiKey) {
      return new Response("Missing RESEND_API_KEY", { status: 500 });
    }

    const { order, items, total, userEmail } = await req.json();

    if (!userEmail || !order || !items || !items.length) {
      return new Response("Missing order data", { status: 400 });
    }

    const orderDate = new Date().toLocaleString("bg-BG");

    const itemsHtml = items.map((item: any) => {
      const name = item.name || "Продукт";
      const price = Number(item.price || 0);
      const qty = Number(item.qty || item.quantity || 1);

      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #eee;">${name}</td>
          <td style="padding:12px;border-bottom:1px solid #eee;text-align:center;">${qty}</td>
          <td style="padding:12px;border-bottom:1px solid #eee;text-align:right;">€${price.toFixed(2)}</td>
        </tr>
      `;
    }).join("");

    const html = `
      <div style="font-family:Arial,sans-serif;background:#f6f6f6;padding:30px;">
        <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.08);">
          <div style="background:linear-gradient(90deg,#ff6a00,#ff2a00);padding:24px;color:#1a0500;">
            <h1 style="margin:0;font-size:26px;">BlazeWear</h1>
            <p style="margin:6px 0 0;font-weight:700;">Поръчката е завършена успешно</p>
          </div>

          <div style="padding:26px;color:#222;">
            <h2 style="margin-top:0;">Благодарим за поръчката!</h2>

            <p>
              Поръчка номер <strong>#${order.id}</strong> на стойност
              <strong>€${Number(total).toFixed(2)}</strong> е завършена на
              <strong>${orderDate}</strong>.
            </p>

            <table style="width:100%;border-collapse:collapse;margin-top:20px;">
              <thead>
                <tr style="background:#fafafa;">
                  <th style="padding:12px;text-align:left;">Продукт</th>
                  <th style="padding:12px;text-align:center;">Брой</th>
                  <th style="padding:12px;text-align:right;">Цена</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <div style="margin-top:22px;padding:16px;background:#fff4ed;border-radius:12px;">
              <strong>Общо: €${Number(total).toFixed(2)}</strong>
            </div>

            <p style="margin-top:24px;color:#666;font-size:14px;">
              Това е автоматично съобщение от BlazeWear. Ще се свържем с вас при нужда от допълнителна информация.
            </p>
          </div>
        </div>
      </div>
    `;

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "BlazeWear <onboarding@resend.dev>",
        to: [userEmail],
        subject: `Поръчка #${order.id} е завършена`,
        html: html,
      }),
    });

    const result = await resendRes.json();

    if (!resendRes.ok) {
      return new Response(JSON.stringify(result), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, result: result }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});