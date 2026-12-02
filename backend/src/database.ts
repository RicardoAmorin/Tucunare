import path from "node:path";
import fs from "node:fs";
import Database from "better-sqlite3";

const dataDirectory = path.join(__dirname, "..", "data");
fs.mkdirSync(dataDirectory, { recursive: true });

const databasePath = path.join(dataDirectory, "oficinas.sqlite");
const db = new Database(databasePath);

db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 5000");

db.exec(`
  CREATE TABLE IF NOT EXISTS participantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    matricula TEXT NOT NULL UNIQUE,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS oficinas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    data TEXT NOT NULL,
    total_vagas INTEGER NOT NULL CHECK (total_vagas > 0)
  );

  CREATE TABLE IF NOT EXISTS inscricoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    participante_id INTEGER NOT NULL,
    oficina_id INTEGER NOT NULL,
    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (participante_id) REFERENCES participantes(id),
    FOREIGN KEY (oficina_id) REFERENCES oficinas(id),
    UNIQUE (participante_id, oficina_id)
  );
`);

const totalOficinas = db
  .prepare("SELECT COUNT(*) AS total FROM oficinas")
  .get() as { total: number };

if (totalOficinas.total === 0) {
  const inserirOficina = db.prepare(`
    INSERT INTO oficinas (titulo, data, total_vagas)
    VALUES (?, ?, ?)
  `);

  const inserirOficinas = db.transaction(() => {
    inserirOficina.run("Introdução à Programação", "2026-12-10", 2);
    inserirOficina.run("Desenvolvimento Web", "2026-12-11", 15);
    inserirOficina.run("Segurança da Informação", "2026-12-12", 10);
  });

  inserirOficinas();
}

export default db;
