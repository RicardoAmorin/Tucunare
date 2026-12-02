const path = require("node:path");
const Database = require("better-sqlite3");

const matricula = process.argv[2];

if (!matricula) {
  console.error("Informe a matrícula.");
  console.error("Exemplo: node backend/remover-participante.cjs 2026001");
  process.exit(1);
}

const db = new Database(path.join(__dirname, "data", "oficinas.sqlite"));

try {
  const participante = db.prepare(`
    SELECT id, nome, matricula
    FROM participantes
    WHERE matricula = ?
  `).get(matricula);

  if (!participante) {
    console.log("Participante não encontrado.");
    process.exitCode = 1;
  } else {
    const excluirParticipante = db.transaction(() => {
      db.prepare(`
        DELETE FROM inscricoes
        WHERE participante_id = ?
      `).run(participante.id);

      db.prepare(`
        DELETE FROM participantes
        WHERE id = ?
      `).run(participante.id);
    });

    excluirParticipante.immediate();

    console.log("Participante removido com sucesso.");
    console.log(`Nome: ${participante.nome}`);
    console.log(`Matrícula: ${participante.matricula}`);
  }
} finally {
  db.close();
}
