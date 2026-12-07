const { criarToken, senhaCorreta } = require('./_auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ erro: 'ADMIN_PASSWORD não configurada no servidor' });
  const senha = req.body && req.body.senha;
  if (!senhaCorreta(senha)) {
    await new Promise((r) => setTimeout(r, 800)); // freia tentativas em massa
    return res.status(401).json({ erro: 'Senha incorreta' });
  }
  return res.status(200).json({ token: criarToken() });
};
