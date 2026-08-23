// lib/email.js
// Envio de e-mail via Resend (https://resend.com). A chave de API fica só
// no servidor (variável de ambiente RESEND_API_KEY na Vercel).

async function sendEmail({ to, subject, html, attachmentBase64, filename }) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY não configurada');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev',
      to: [to],
      subject,
      html,
      attachments: attachmentBase64
        ? [{ filename, content: attachmentBase64 }]
        : undefined,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Falha ao enviar e-mail: HTTP ${response.status}`);
  }
  return data;
}

module.exports = { sendEmail };
