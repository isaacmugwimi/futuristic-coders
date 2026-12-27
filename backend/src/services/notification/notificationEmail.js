const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const notificationEmail = ({ subject, message }) => `
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3fa;padding:24px 12px;font-family:Arial,sans-serif;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;">
      <tr><td style="background:#6d28d9;border-radius:12px 12px 0 0;padding:24px;color:#ffffff;">
        <div style="font-size:22px;font-weight:bold;">Futuristic Coders</div>
        <div style="font-size:13px;">Innovate | Build | Lead</div>
      </td></tr>
      <tr><td style="padding:28px 24px;color:#1f2937;font-size:15px;line-height:1.6;">
        <h1 style="margin:0 0 16px;font-size:20px;">${escapeHtml(subject)}</h1>
        ${escapeHtml(message).replace(/\n/g, "<br>")}
      </td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid #e5e7eb;color:#6b7280;font-size:12px;">
        Questions? Reply to this email.<br>futuristiccoders.co.ke
      </td></tr>
    </table>
  </td></tr>
</table>`;