const crypto = require('crypto');

function assinar(exp) {
  return crypto.createHmac('sha256', process.env.ADMIN_PASSWORD || '')
    .update('cord-admin:' + exp).digest('hex');
}

function criarToken() {
  const exp = Date.now() + 8 * 3600 * 1000; // 8 horas
  return exp + '.' + assinar(exp);
}

function tokenValido(token) {
  if (!process.env.ADMIN_PASSWORD || typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(assinar(exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function senhaCorreta(senha) {
  if (!process.env.ADMIN_PASSWORD || typeof senha !== 'string') return false;
  const h = (v) => crypto.createHash('sha256').update(v).digest();
  return crypto.timingSafeEqual(h(senha), h(process.env.ADMIN_PASSWORD));
}

function exigirAdmin(req, res) {
  const auth = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!tokenValido(token)) {
    res.status(401).json({ erro: 'Não autorizado' });
    return false;
  }
  return true;
}

module.exports = { criarToken, senhaCorreta, exigirAdmin };
