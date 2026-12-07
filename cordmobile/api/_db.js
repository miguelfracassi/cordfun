const { neon } = require('@neondatabase/serverless');

let pronto = false;

async function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL não configurada');
  const sql = neon(process.env.DATABASE_URL);
  if (!pronto) {
    await sql`CREATE TABLE IF NOT EXISTS candidaturas (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      nascimento DATE NOT NULL,
      discord TEXT NOT NULL,
      email TEXT NOT NULL,
      telefone TEXT NOT NULL,
      disponibilidade TEXT NOT NULL,
      cargo TEXT NOT NULL,
      cargo_outro TEXT,
      respostas JSONB NOT NULL DEFAULT '[]'::jsonb,
      criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    pronto = true;
  }
  return sql;
}

module.exports = { getSql };
