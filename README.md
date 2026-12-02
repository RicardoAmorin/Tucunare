<div align="center">

# 🐟 Tucunaré — Inscrições em Oficinas

**Sistema web para gerenciamento de inscrições em oficinas acadêmicas, com controle de vagas e matrícula única por participante.**

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?logo=sqlite&logoColor=white)

</div>

---

## 📌 Sobre o projeto

O **Tucunare** é uma aplicação acadêmica para organizar inscrições em oficinas durante uma semana acadêmica. O sistema apresenta as oficinas disponíveis, informa a quantidade de vagas restantes e permite realizar ou cancelar inscrições.

O projeto utiliza uma arquitetura separada em **frontend** e **backend**: a interface é construída com Next.js e TypeScript, enquanto a API REST utiliza Node.js, Express e SQLite.


## 👥 Equipe do projeto

O projeto foi desenvolvido pelos seguintes integrantes:

- Ricardo Amorin Machado Júnior
- Agnaldo Santos Silva Júnior
- Artur Oliveira Ximenes de Almeida
- Carlos Vitor Camara Gomes
- Christyanns Juan Lima de Oliveira
- Giovanna Secundo Penso
- Guilherme Cavalcante Bandeira
- Vinícius de Oliveira Mateus

## 🖥️ Prévia da aplicação

![Tela do sistema de inscrições em oficinas](docs/images/preview-oficinas.webp)

## ✨ Funcionalidades

- Listagem de oficinas com data, capacidade total, número de inscritos e vagas disponíveis.
- Inscrição de participantes por nome e matrícula.
- Identificação única de cada pessoa por matrícula.
- Bloqueio de uso da mesma matrícula com nomes diferentes.
- Permissão para uma pessoa participar de várias oficinas.
- Bloqueio de inscrição duplicada da mesma pessoa na mesma oficina.
- Bloqueio automático quando todas as vagas forem preenchidas.
- Cancelamento de inscrição com liberação automática da vaga.
- Persistência dos dados em banco SQLite.

## 🧰 Tecnologias

| Camada | Tecnologias | Responsabilidade |
|---|---|---|
| Frontend | Next.js, React, TypeScript, CSS | Interface e interação com o usuário |
| Backend | Node.js, Express, TypeScript | API REST e regras de negócio |
| Banco de dados | SQLite, better-sqlite3 | Persistência de participantes, oficinas e inscrições |
| Desenvolvimento | npm, concurrently, tsx | Dependências, execução simultânea e recarga automática |

## 🏗️ Arquitetura

```mermaid
flowchart TD
    A[ navegador ] --> B[Frontend — Next.js]
    B -->|Requisições HTTP /api| C[Backend — Express]
    C --> D[Regras de negócio]
    D --> E[(SQLite)]
```

O Next.js encaminha as chamadas feitas para `/api/*` ao servidor Express na porta `3001`, por meio de `frontend/next.config.ts`.

## 📂 Estrutura de pastas

```text
Tucunare/
├── backend/
│   ├── src/
│   │   ├── database.ts       # Conexão, tabelas e dados iniciais
│   │   └── server.ts         # API REST e regras de inscrição
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── app/
│   │   ├── globals.css       # Estilos globais
│   │   ├── layout.tsx        # Layout e metadados
│   │   └── page.tsx          # Tela principal
│   ├── next.config.ts        # Encaminhamento /api para o Express
│   ├── package.json
│   └── tsconfig.json
├── docs/
│   └── images/
│       └── preview-oficinas.webp
├── .gitignore
├── package.json
└── README.md
```

> O banco `backend/data/oficinas.sqlite` é criado automaticamente na primeira execução. Os arquivos do banco e os arquivos auxiliares WAL/SHM não devem ser enviados ao Git.

## ⚙️ Requisitos

- Node.js **20.9 ou superior**.
- npm (instalado junto com o Node.js).
- Git (para clonar o repositório).

## 🚀 Como executar localmente

### 1. Clonar o repositório

```bash
git clone https://github.com/RicardoAmorin/Tucunare.git
cd Tucunare
```

### 2. Instalar as dependências

Execute na pasta raiz, onde está o `package.json` principal:

```bash
npm install
```

### 3. Iniciar frontend e backend

```bash
npm run dev
```

A aplicação inicia os dois serviços em paralelo.

| Serviço | Endereço |
|---|---|
| Frontend Next.js | http://localhost:3000 |
| API Express | http://localhost:3001 |
| Verificação da API | http://localhost:3001/api/health |

Na primeira execução, o backend cria o diretório `backend/data`, inicializa o banco SQLite e insere três oficinas de exemplo, caso ainda não existam oficinas cadastradas.

### Executar os serviços separadamente

Backend:

```bash
npm run dev --workspace @oficinas/backend
```

Frontend (em outro terminal):

```bash
npm run dev --workspace @oficinas/frontend
```

## 🗃️ Modelo de dados

O banco utiliza três tabelas relacionadas:

| Tabela | Campos principais | Regra |
|---|---|---|
| `participantes` | `id`, `nome`, `matricula` | `matricula` é única no sistema |
| `oficinas` | `id`, `titulo`, `data`, `total_vagas` | `total_vagas` deve ser maior que zero |
| `inscricoes` | `id`, `participante_id`, `oficina_id` | Não permite a mesma pessoa duas vezes na mesma oficina |

```mermaid
erDiagram
    PARTICIPANTES ||--o{ INSCRICOES : realiza
    OFICINAS ||--o{ INSCRICOES : recebe
    PARTICIPANTES {
        int id PK
        string nome
        string matricula UK
    }
    OFICINAS {
        int id PK
        string titulo
        date data
        int total_vagas
    }
    INSCRICOES {
        int id PK
        int participante_id FK
        int oficina_id FK
    }
```

### Regras de negócio

1. Cada matrícula identifica uma única pessoa em todo o sistema.
2. Uma matrícula cadastrada não pode ser utilizada com outro nome.
3. Uma pessoa pode participar de oficinas diferentes.
4. Uma pessoa não pode se inscrever mais de uma vez na mesma oficina.
5. A API não aceita inscrições acima da capacidade da oficina.
6. O cancelamento remove a inscrição, mas mantém o participante cadastrado.
7. A inscrição é executada em uma transação SQLite para proteger o controle de vagas em operações simultâneas.

## 🔌 Endpoints da API

A API utiliza o prefixo `/api`.

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/health` | Verifica se a API está ativa |
| `GET` | `/api/oficinas` | Lista oficinas e vagas disponíveis |
| `GET` | `/api/oficinas/:id/inscricoes` | Lista inscritos de uma oficina |
| `POST` | `/api/oficinas/:id/inscricoes` | Realiza uma inscrição |
| `DELETE` | `/api/inscricoes/:id` | Cancela uma inscrição |

### Exemplo de inscrição

**Requisição:** `POST /api/oficinas/1/inscricoes`

```json
{
  "nome": "Maria da Silva",
  "matricula": "2026001"
}
```

Respostas de erro mais comuns:

- `400` — dados ou identificador inválidos.
- `404` — oficina ou inscrição não encontrada.
- `409` — matrícula associada a outro nome, inscrição duplicada ou oficina sem vagas.
- `500` — erro interno do servidor.

## ✅ Roteiro de validação do enunciado

A oficina de exemplo **Introdução à Programação** é criada com duas vagas. Use-a para conferir o cenário de teste:

1. Inscreva uma pessoa com matrícula `2026001`.
2. Tente usar `2026001` com outro nome: a API deve recusar.
3. Inscreva a mesma pessoa em outra oficina: a API deve permitir.
4. Tente inscrever novamente essa pessoa na primeira oficina: a API deve recusar.
5. Inscreva uma segunda pessoa na primeira oficina: a API deve permitir.
6. Tente inscrever uma terceira pessoa: a API deve recusar por falta de vagas.
7. Cancele uma das inscrições e confirme que uma vaga foi liberada.

## 🧹 Administração de participantes

Para remover completamente uma pessoa e todas as inscrições dela, pare os servidores e execute na raiz do projeto:

```bash
node backend/remover-participante.cjs 2026001
```

Substitua `2026001` pela matrícula desejada. A operação remove a pessoa e libera as vagas das oficinas em que ela estava inscrita.

## 🛠️ Scripts disponíveis

| Comando | Ação |
|---|---|
| `npm run dev` | Inicia API e frontend em modo de desenvolvimento |
| `npm run build` | Compila o backend e gera a versão de produção do frontend |
| `npm run start:api` | Inicia o backend compilado |
| `npm run start:web` | Inicia o frontend em modo de produção |

Para gerar a versão de produção, execute `npm run build` na raiz do projeto. Depois, inicie a API e o frontend em terminais separados com `npm run start:api` e `npm run start:web`.

## 👥 Grupo

**Grupo 05 — Tucunaré**  
Projeto acadêmico desenvolvido para a atividade de inscrições em oficinas da semana acadêmica.

---

<div align="center">

Feito com TypeScript, Next.js, Express e SQLite.

</div>
