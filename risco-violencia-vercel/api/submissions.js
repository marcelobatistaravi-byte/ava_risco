// api/submissions.js
// Usado pelo Painel Administrativo:
// GET  -> lista todos os formulários preenchidos
// POST -> reenvia o e-mail de um formulário específico (?action=resend)

const { readBin, writeBin } = require('../lib/jsonbin');
const { sendEmail } = require('../lib/email');

module.exports = async (req, res) => {
  const RECORDS_BIN = process.env.JSONBIN_RECORDS_BIN_ID;

  try {
    if (req.method === 'GET') {
      const records = (await readBin(RECORDS_BIN)) || [];
      records.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
      return res.status(200).json({ ok: true, records });
    }

    if (req.method === 'POST') {
      const { id, pdfBase64 } = req.body || {};
      if (!id || !pdfBase64) {
        return res.status(400).json({ ok: false, message: 'id e pdfBase64 são obrigatórios' });
      }

      const records = (await readBin(RECORDS_BIN)) || [];
      const record = records.find((r) => r.id === id);
      if (!record) return res.status(404).json({ ok: false, message: 'Registro não encontrado' });

      const destinatario = process.env.DESTINATION_EMAIL;
      if (!destinatario) {
        return res.status(400).json({ ok: false, message: 'DESTINATION_EMAIL não configurado' });
      }

      await sendEmail({
        to: destinatario,
        subject: `[Reenvio] Formulário de Avaliação de Risco — ${record.victimName}`,
        html: `<p>Reenvio do relatório de avaliação de risco.</p>
               <p><b>Nome da vítima:</b> ${record.victimName}</p>
               <p><b>Enviado originalmente em:</b> ${new Date(record.submittedAt).toLocaleString('pt-BR')}</p>`,
        attachmentBase64: pdfBase64,
        filename: `avaliacao-risco-${record.victimName.replace(/\s+/g, '-')}.pdf`,
      });

      const idx = records.findIndex((r) => r.id === id);
      records[idx].emailStatus = 'enviado';
      records[idx].emailSentAt = new Date().toISOString();
      records[idx].emailError = null;
      await writeBin(RECORDS_BIN, records);

      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ ok: false, message: 'Método não permitido' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Erro no servidor: ' + err.message });
  }
};
