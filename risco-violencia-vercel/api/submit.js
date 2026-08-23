// api/submit.js
// Recebe o formulário preenchido (respostas + PDF já gerado no navegador),
// calcula o hash do documento no servidor, salva o registro no jsonbin e
// envia o PDF por e-mail para o destinatário configurado.

const { readBin, writeBin } = require('../lib/jsonbin');
const { sendEmail } = require('../lib/email');
const crypto = require('crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Método não permitido' });
  }

  try {
    const { victimName, answers, deviceHash, pdfBase64 } = req.body || {};

    if (!victimName || !answers || !pdfBase64) {
      return res.status(400).json({ ok: false, message: 'Dados incompletos do formulário' });
    }

    // Hash SHA-256 do documento, calculado no servidor a partir do PDF recebido.
    const pdfBuffer = Buffer.from(pdfBase64, 'base64');
    const documentHash = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

    const RECORDS_BIN = process.env.JSONBIN_RECORDS_BIN_ID;
    const records = (await readBin(RECORDS_BIN)) || [];

    const novoRegistro = {
      id: crypto.randomUUID(),
      victimName,
      answers,
      deviceHash: deviceHash || null,
      documentHash,
      submittedAt: new Date().toISOString(),
      emailStatus: 'pendente',
      emailSentAt: null,
    };

    records.push(novoRegistro);
    await writeBin(RECORDS_BIN, records);

    // Tenta enviar o e-mail. Se falhar, o registro já está salvo — apenas
    // marcamos o status para o painel administrativo poder reenviar depois.
    const destinatario = process.env.DESTINATION_EMAIL;
    let emailSent = false;
    let emailError = null;

    if (destinatario) {
      try {
        await sendEmail({
          to: destinatario,
          subject: `Formulário de Avaliação de Risco — ${victimName}`,
          html: `<p>Novo formulário de avaliação de risco preenchido.</p>
                 <p><b>Nome da vítima:</b> ${victimName}</p>
                 <p><b>Data de envio:</b> ${new Date().toLocaleString('pt-BR')}</p>
                 <p><b>Hash do documento (SHA-256):</b> ${documentHash}</p>
                 <p>O relatório completo está em anexo (PDF).</p>`,
          attachmentBase64: pdfBase64,
          filename: `avaliacao-risco-${victimName.replace(/\s+/g, '-')}.pdf`,
        });
        emailSent = true;
      } catch (err) {
        emailError = err.message;
      }
    } else {
      emailError = 'DESTINATION_EMAIL não configurado';
    }

    // Atualiza o status de envio no registro salvo.
    const updatedRecords = (await readBin(RECORDS_BIN)) || [];
    const idx = updatedRecords.findIndex((r) => r.id === novoRegistro.id);
    if (idx !== -1) {
      updatedRecords[idx].emailStatus = emailSent ? 'enviado' : 'falhou';
      updatedRecords[idx].emailSentAt = emailSent ? new Date().toISOString() : null;
      updatedRecords[idx].emailError = emailError;
      await writeBin(RECORDS_BIN, updatedRecords);
    }

    return res.status(201).json({
      ok: true,
      id: novoRegistro.id,
      documentHash,
      emailSent,
      emailError,
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Erro no servidor: ' + err.message });
  }
};
