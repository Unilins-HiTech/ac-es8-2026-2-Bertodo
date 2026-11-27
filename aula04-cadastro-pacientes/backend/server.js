const express = require('express');
const cors = require('cors');
const pool = require('./banco');

const app = express();

app.use(cors());
app.use(express.json());

const COLUNAS = 'id, nome, email, nascimento, cep, logradouro, bairro, cidade, uf';
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function idValido(id) {
  return Number.isInteger(id) && id > 0;
}

function tratarErro(res, erro) {
  console.error(erro);

  if (erro.code === '23505') {
    return res.status(409).json({ erro: 'Já existe um paciente com este e-mail' });
  }

  res.status(500).json({ erro: 'Erro interno do servidor' });
}

app.get('/pacientes/total', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT COUNT(*)::int AS total FROM pacientes');
    res.json(resultado.rows[0]);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

app.get('/pacientes', async (req, res) => {
  const nomeFiltro = req.query.nome;

  try {
    const resultado = nomeFiltro
      ? await pool.query(
          `SELECT ${COLUNAS} FROM pacientes WHERE nome ILIKE $1 ORDER BY id`,
          [`%${nomeFiltro}%`]
        )
      : await pool.query(`SELECT ${COLUNAS} FROM pacientes ORDER BY id`);

    res.json(resultado.rows);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

app.get('/pacientes/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  try {
    const resultado = await pool.query(
      `SELECT ${COLUNAS} FROM pacientes WHERE id = $1`,
      [id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({ erro: 'Paciente não encontrado' });
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

app.post('/pacientes', async (req, res) => {
  const { nome, email, nascimento, cep, logradouro, bairro, cidade, uf } = req.body ?? {};

  if (!nome || !email || !nascimento) {
    return res.status(400).json({ erro: 'Nome, e-mail e nascimento são obrigatórios' });
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json({ erro: 'O formato do e-mail é inválido' });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO pacientes (nome, email, nascimento, cep, logradouro, bairro, cidade, uf)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING ${COLUNAS}`,
      [nome, email, nascimento, cep ?? null, logradouro ?? null, bairro ?? null, cidade ?? null, uf ?? null]
    );

    res.status(201).json(resultado.rows[0]);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

app.put('/pacientes/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  const { nome, email, nascimento, cep, logradouro, bairro, cidade, uf } = req.body ?? {};

  if (!nome || !email || !nascimento) {
    return res.status(400).json({ erro: 'Nome, e-mail e nascimento são obrigatórios' });
  }

  if (!emailRegex.test(email)) {
    return res.status(400).json({ erro: 'O formato do e-mail é inválido' });
  }

  try {
    const resultado = await pool.query(
      `UPDATE pacientes
          SET nome = $1, email = $2, nascimento = $3,
              cep = $4, logradouro = $5, bairro = $6, cidade = $7, uf = $8
        WHERE id = $9
        RETURNING ${COLUNAS}`,
      [nome, email, nascimento, cep ?? null, logradouro ?? null, bairro ?? null, cidade ?? null, uf ?? null, id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({ erro: 'Paciente não encontrado' });
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

app.patch('/pacientes/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  const { nome, email, nascimento } = req.body ?? {};

  if (nascimento && new Date(nascimento) > new Date()) {
    return res.status(400).json({ erro: 'Data de nascimento não pode estar no futuro' });
  }

  if (email && !emailRegex.test(email)) {
    return res.status(400).json({ erro: 'O formato do e-mail é inválido' });
  }

  try {
    const resultado = await pool.query(
      `UPDATE pacientes
          SET nome = COALESCE($1, nome),
              email = COALESCE($2, email),
              nascimento = COALESCE($3, nascimento)
        WHERE id = $4
        RETURNING ${COLUNAS}`,
      [nome ?? null, email ?? null, nascimento ?? null, id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({ erro: 'Paciente não encontrado' });
    }

    res.json(resultado.rows[0]);
  } catch (erro) {
    tratarErro(res, erro);
  }
});

app.delete('/pacientes/:id', async (req, res) => {
  const id = Number(req.params.id);

  if (!idValido(id)) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  try {
    const resultado = await pool.query('DELETE FROM pacientes WHERE id = $1', [id]);

    if (resultado.rowCount === 0) {
      return res.status(404).json({ erro: 'Paciente não encontrado' });
    }

    res.status(204).send();
  } catch (erro) {
    tratarErro(res, erro);
  }
});

const PORTA = process.env.PORT || 3000;

app.listen(PORTA, () => {
  console.log(`Servidor rodando na porta ${PORTA}`);
});