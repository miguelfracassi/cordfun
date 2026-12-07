const { getSql } = require('./_db');

const CARGOS = ['publicitario', 'discord-builder', 'designer', 'outros'];
const DISP = [
  'Manhã', 'Tarde', 'Noite',
  'Manhã e Tarde', 'Tarde e Noite', 'Manhã e Noite', 'Manhã, Tarde e Noite'
];

const s = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });
  const b = req.body || {};

  if (b.site) return res.status(200).json({ ok: true }); // honeypot (robôs)
  if (b.termos !== true) return res.status(400).json({ erro: 'É preciso aceitar os termos.' });

  const nome = s(b.nome, 120);
  const nascimento = s(b.nascimento, 10);
  const discord = s(b.discord, 80);
  const email = s(b.email, 160);
  const telefone = s(b.telefone, 30);
  const disponibilidade = s(b.disponibilidade, 40);
  const cargo = s(b.cargo, 30);
  const cargoOutro = s(b.cargo_outro, 120);

  if (nome.length < 3) return res.status(400).json({ erro: 'Informe seu nome completo.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento) || isNaN(Date.parse(nascimento)) ||
      Date.parse(nascimento) > Date.now() || Date.parse(nascimento) < Date.parse('1920-01-01'))
    return res.status(400).json({ erro: 'Data de nascimento inválida.' });
  if (discord.length < 2) return res.status(400).json({ erro: 'Informe seu Discord.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ erro: 'E-mail inválido.' });
  if (telefone.replace(/\D/g, '').length < 10) return res.status(400).json({ erro: 'Telefone inválido.' });
  if (!DISP.includes(disponibilidade)) return res.status(400).json({ erro: 'Escolha sua disponibilidade.' });
  if (!CARGOS.includes(cargo)) return res.status(400).json({ erro: 'Escolha um cargo.' });
  if (cargo === 'outros' && cargoOutro.length < 2) return res.status(400).json({ erro: 'Diga qual cargo.' });

  const respostas = (Array.isArray(b.respostas) ? b.respostas : []).slice(0, 15).map((r) => ({
    pergunta: s(r && r.pergunta, 200),
    resposta: s(r && r.resposta, 2000)
  })).filter((r) => r.pergunta);

  try {
    const sql = await getSql();
    await sql`INSERT INTO candidaturas
      (nome, nascimento, discord, email, telefone, disponibilidade, cargo, cargo_outro, respostas)
      VALUES (${nome}, ${nascimento}::date, ${discord}, ${email}, ${telefone}, ${disponibilidade},
              ${cargo}, ${cargo === 'outros' ? cargoOutro : null}, ${JSON.stringify(respostas)}::jsonb)`;
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ erro: 'Não foi possível salvar agora. Tente de novo em instantes.' });
  }
};
