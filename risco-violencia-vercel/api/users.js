// api/users.js
// Gestão de administradores do painel (não confundir com "vítimas" — o
// formulário em si não exige login nenhum).
// GET    -> lista administradores (sem hash de senha)
// POST   -> cria um novo administrador
// DELETE -> remove um administrador (?id=...)

const { readBin, writeBin } = require('../lib/jsonbin');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

module.exports = async (req, res) => {
  const BIN = process.env.JSONBIN_USERS_BIN_ID;

  try {
    if (req.method === 'GET') {
      const users = (await readBin(BIN)) || [];
      const safeUsers = users.map(({ senhaHash, ...u }) => u);
      return res.status(200).json({ ok: true, users: safeUsers });
    }

    if (req.method === 'POST') {
      const { nome, senha } = req.body || {};
      if (!nome || !senha) {
        return res.status(400).json({ ok: false, message: 'Nome e senha são obrigatórios' });
      }

      const users = (await readBin(BIN)) || [];
      if (users.some((u) => u.nome.trim().toLowerCase() === nome.trim().toLowerCase())) {
        return res.status(409).json({ ok: false, message: 'Já existe um administrador com esse nome' });
      }

      const novoAdmin = {
        id: crypto.randomUUID(),
        nome: nome.toUpperCase().trim(),
        isAdmin: true,
        senhaHash: await bcrypt.hash(senha, 10),
        criadoEm: new Date().toISOString(),
      };

      users.push(novoAdmin);
      await writeBin(BIN, users);

      const { senhaHash, ...safeAdmin } = novoAdmin;
      return res.status(201).json({ ok: true, user: safeAdmin });
    }

    if (req.method === 'DELETE') {
      const { id } = req.query;
      if (!id) return res.status(400).json({ ok: false, message: 'id é obrigatório' });

      const users = (await readBin(BIN)) || [];
      const restantes = users.filter((u) => u.id !== id);
      await writeBin(BIN, restantes);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ ok: false, message: 'Método não permitido' });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Erro no servidor: ' + err.message });
  }
};
