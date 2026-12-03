import express, { NextFunction, Request, Response } from "express";
import db from "./database";

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

app.use(express.json());

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type OficinaRow = {
  id: number;
  titulo: string;
  data: string;
  total_vagas: number;
  inscritos: number;
  vagas_disponiveis: number;
};

type InscricaoRow = {
  id: number;
  oficina_id: number;
  participante_id: number;
  nome: string;
  matricula: string;
  criado_em: string;
};

function normalizarNome(nome: string): string {
  return nome.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
}

function validarId(valor: string): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, "ID inválido.");
  }
  return id;
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", banco: "SQLite" });
});

// Lista oficinas, inscrições realizadas e vagas restantes.
app.get("/api/oficinas", (_req, res, next) => {
  try {
    const oficinas = db
      .prepare(
        `
      SELECT
        o.id,
        o.titulo,
        o.data,
        o.total_vagas,
        COUNT(i.id) AS inscritos,
        o.total_vagas - COUNT(i.id) AS vagas_disponiveis
      FROM oficinas o
      LEFT JOIN inscricoes i ON i.oficina_id = o.id
      GROUP BY o.id
      ORDER BY o.data, o.titulo
    `,
      )
      .all() as OficinaRow[];

    res.json(oficinas);
  } catch (error) {
    next(error);
  }
});

// Lista os participantes inscritos em uma oficina.
app.get("/api/oficinas/:id/inscricoes", (req, res, next) => {
  try {
    const oficinaId = validarId(req.params.id);
    const oficina = db
      .prepare("SELECT id FROM oficinas WHERE id = ?")
      .get(oficinaId);

    if (!oficina) {
      throw new ApiError(404, "Oficina não encontrada.");
    }

    const inscricoes = db
      .prepare(
        `
      SELECT
        i.id,
        i.oficina_id,
        p.id AS participante_id,
        p.nome,
        p.matricula,
        i.criado_em
      FROM inscricoes i
      INNER JOIN participantes p ON p.id = i.participante_id
      WHERE i.oficina_id = ?
      ORDER BY p.nome COLLATE NOCASE
    `,
      )
      .all(oficinaId) as InscricaoRow[];

    res.json(inscricoes);
  } catch (error) {
    next(error);
  }
});

// Cria ou reutiliza a pessoa pela matrícula e registra a inscrição.
app.post("/api/oficinas/:id/inscricoes", (req, res, next) => {
  try {
    const oficinaId = validarId(req.params.id);
    const nome = typeof req.body?.nome === "string" ? req.body.nome.trim() : "";
    const matricula =
      typeof req.body?.matricula === "string" ? req.body.matricula.trim() : "";

    if (!nome || !matricula) {
      throw new ApiError(400, "Informe nome e matrícula.");
    }

    if (nome.length > 120 || matricula.length > 40) {
      throw new ApiError(400, "Nome ou matrícula excede o tamanho permitido.");
    }

    const criarInscricao = db.transaction(() => {
      const oficina = db
        .prepare(
          `
        SELECT id, total_vagas FROM oficinas WHERE id = ?
      `,
        )
        .get(oficinaId) as { id: number; total_vagas: number } | undefined;

      if (!oficina) {
        throw new ApiError(404, "Oficina não encontrada.");
      }

      const buscarParticipante = db.prepare(`
        SELECT id, nome FROM participantes WHERE matricula = ?
      `);

      let participante = buscarParticipante.get(matricula) as
        | { id: number; nome: string }
        | undefined;

      if (
        participante &&
        normalizarNome(participante.nome) !== normalizarNome(nome)
      ) {
        throw new ApiError(
          409,
          "Esta matrícula já pertence a outra pessoa. Confira o nome informado.",
        );
      }

      if (!participante) {
        const resultado = db
          .prepare(
            `
          INSERT INTO participantes (nome, matricula) VALUES (?, ?)
        `,
          )
          .run(nome, matricula);

        participante = {
          id: Number(resultado.lastInsertRowid),
          nome,
        };
      }

      const inscricaoExistente = db
        .prepare(
          `
        SELECT id FROM inscricoes
        WHERE oficina_id = ? AND participante_id = ?
      `,
        )
        .get(oficinaId, participante.id);

      if (inscricaoExistente) {
        throw new ApiError(409, "Você já possui inscrição nesta oficina.");
      }

      const contagem = db
        .prepare(
          `
        SELECT COUNT(*) AS total FROM inscricoes WHERE oficina_id = ?
      `,
        )
        .get(oficinaId) as { total: number };

      if (contagem.total >= oficina.total_vagas) {
        throw new ApiError(409, "Não há vagas disponíveis nesta oficina.");
      }

      const resultado = db
        .prepare(
          `
        INSERT INTO inscricoes (oficina_id, participante_id)
        VALUES (?, ?)
      `,
        )
        .run(oficinaId, participante.id);

      return Number(resultado.lastInsertRowid);
    });

    const inscricaoId = criarInscricao.immediate();
    res.status(201).json({
      mensagem: "Inscrição realizada com sucesso.",
      inscricaoId,
    });
  } catch (error) {
    next(error);
  }
});

// Cancela a inscrição. O participante continua cadastrado no sistema.
app.delete("/api/inscricoes/:id", (req, res, next) => {
  try {
    const inscricaoId = validarId(req.params.id);
    const resultado = db
      .prepare("DELETE FROM inscricoes WHERE id = ?")
      .run(inscricaoId);

    if (resultado.changes === 0) {
      throw new ApiError(404, "Inscrição não encontrada.");
    }

    res.json({
      mensagem: "Inscrição cancelada. A vaga foi liberada.",
    });
  } catch (error) {
    next(error);
  }
});

// Respostas padronizadas para erros da API.
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ erro: error.message });
    return;
  }

  console.error(error);
  res.status(500).json({ erro: "Erro interno do servidor." });
});

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});
