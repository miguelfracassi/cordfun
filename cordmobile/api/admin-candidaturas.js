const { getSql } = require('./_db');
const { exigirAdmin } = require('./_auth');

module.exports = async (req, res) => {
  if (!exigirAdmin(req, res)) return;
  try {
    const sql = await getSql();
    if (req.method === 'GET') {
      const rows = await sql`SELECT id, nome, to_char(nascimento,'YYYY-MM-DD') AS nascimento, discord, email,
        telefone, disponibilidade, cargo, cargo_outro, respostas, criado_em
        FROM candidaturas ORDER BY criado_em DESC LIMIT 1000`;
      return res.status(200).json({ candidaturas: rows });
    }
    if (req.method === 'DELETE') {
      const id = parseInt(req.query && req.query.id, 10);
      if (!id) return res.status(400).json({ erro: 'id inválido' });
      await sql`DELETE FROM candidaturas WHERE id = ${id}`;
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ erro: 'Método não permitido' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: 'Erro ao acessar o banco de dados' });
  }
};
