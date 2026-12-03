"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Oficina = {
  id: number;
  titulo: string;
  data: string;
  total_vagas: number;
  inscritos: number;
  vagas_disponiveis: number;
};

type Inscricao = {
  id: number;
  oficina_id: number;
  participante_id: number;
  nome: string;
  matricula: string;
  criado_em: string;
};

type ApiError = { erro?: string };

async function api<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      (data as ApiError).erro ?? "Não foi possível concluir a operação.",
    );
  }

  return data as T;
}

function formatarData(data: string): string {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

export default function Home() {
  const [oficinas, setOficinas] = useState<Oficina[]>([]);
  const [oficinaId, setOficinaId] = useState<number | null>(null);
  const [inscricoes, setInscricoes] = useState<Inscricao[]>([]);
  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [tipoMensagem, setTipoMensagem] = useState<"sucesso" | "erro" | "">("");
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const oficinaAtual =
    oficinas.find((oficina) => oficina.id === oficinaId) ?? null;

  const carregarInscricoes = useCallback(async (id: number) => {
    const dados = await api<Inscricao[]>(`/api/oficinas/${id}/inscricoes`);
    setInscricoes(dados);
  }, []);

  const carregarOficinas = useCallback(async () => {
    const dados = await api<Oficina[]>("/api/oficinas");
    setOficinas(dados);
    return dados;
  }, []);

  const atualizarTudo = useCallback(
    async (idSelecionado = oficinaId) => {
      const dados = await carregarOficinas();
      if (
        idSelecionado !== null &&
        dados.some((oficina) => oficina.id === idSelecionado)
      ) {
        await carregarInscricoes(idSelecionado);
      } else {
        setInscricoes([]);
      }
    },
    [carregarInscricoes, carregarOficinas, oficinaId],
  );

  useEffect(() => {
    let ativo = true;

    async function inicializar() {
      try {
        const dados = await api<Oficina[]>("/api/oficinas");
        if (!ativo) return;
        setOficinas(dados);

        if (dados.length > 0) {
          setOficinaId(dados[0].id);
          const lista = await api<Inscricao[]>(
            `/api/oficinas/${dados[0].id}/inscricoes`,
          );
          if (ativo) setInscricoes(lista);
        }
      } catch (error) {
        if (ativo) {
          setMensagem(
            error instanceof Error
              ? error.message
              : "Erro ao carregar oficinas.",
          );
          setTipoMensagem("erro");
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void inicializar();
    return () => {
      ativo = false;
    };
  }, []);

  async function selecionarOficina(id: number) {
    setOficinaId(id);
    setMensagem("");
    setTipoMensagem("");
    try {
      await carregarInscricoes(id);
    } catch (error) {
      setInscricoes([]);
      setMensagem(
        error instanceof Error ? error.message : "Erro ao carregar inscrições.",
      );
      setTipoMensagem("erro");
    }
  }

  async function realizarInscricao(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!oficinaAtual) {
      setMensagem("Selecione uma oficina primeiro.");
      setTipoMensagem("erro");
      return;
    }

    setEnviando(true);
    setMensagem("");
    setTipoMensagem("");

    try {
      const resultado = await api<{ mensagem: string }>(
        `/api/oficinas/${oficinaAtual.id}/inscricoes`,
        {
          method: "POST",
          body: JSON.stringify({ nome, matricula }),
        },
      );

      setMensagem(resultado.mensagem);
      setTipoMensagem("sucesso");
      setNome("");
      setMatricula("");
      await atualizarTudo(oficinaAtual.id);
    } catch (error) {
      setMensagem(
        error instanceof Error ? error.message : "Erro ao realizar inscrição.",
      );
      setTipoMensagem("erro");
      await atualizarTudo(oficinaAtual.id).catch(() => undefined);
    } finally {
      setEnviando(false);
    }
  }

  async function cancelarInscricao(id: number) {
    const confirmar = window.confirm(
      "Deseja realmente cancelar esta inscrição?",
    );
    if (!confirmar) return;

    try {
      const resultado = await api<{ mensagem: string }>(
        `/api/inscricoes/${id}`,
        {
          method: "DELETE",
        },
      );
      setMensagem(resultado.mensagem);
      setTipoMensagem("sucesso");
      await atualizarTudo(oficinaId);
    } catch (error) {
      setMensagem(
        error instanceof Error ? error.message : "Erro ao cancelar inscrição.",
      );
      setTipoMensagem("erro");
    }
  }

  async function atualizar() {
    try {
      await atualizarTudo(oficinaId);
      setMensagem("Dados atualizados com sucesso!");
      setTipoMensagem("sucesso");
    } catch (error) {
      setMensagem(
        error instanceof Error ? error.message : "Erro ao atualizar os dados.",
      );
      setTipoMensagem("erro");
    }
  }

  return (
    <>
      <header className="topo">
        <div className="topo-conteudo">
          <p className="identificacao">GRUPO 05 · TUCUNARÉ</p>
          <h1>Inscrições em oficinas</h1>
          <p className="descricao">
            A semana acadêmica oferece oficinas com vagas limitadas. Faça sua
            inscrição e acompanhe a disponibilidade de vagas.
          </p>
        </div>
      </header>

      <main className="container">
        <section className="painel">
          <div className="titulo-secao">
            <div>
              <h2>Oficinas disponíveis</h2>
              <p>Selecione uma oficina para visualizar os inscritos.</p>
            </div>
            <button
              className="botao botao-secundario"
              type="button"
              onClick={atualizar}
            >
              Atualizar
            </button>
          </div>

          {carregando ? (
            <p className="vazio">Carregando oficinas...</p>
          ) : oficinas.length === 0 ? (
            <p className="vazio">Nenhuma oficina cadastrada.</p>
          ) : (
            <div className="oficinas-grid">
              {oficinas.map((oficina) => (
                <button
                  type="button"
                  key={oficina.id}
                  onClick={() => void selecionarOficina(oficina.id)}
                  className={`oficina-card ${oficinaId === oficina.id ? "selecionada" : ""}`}
                  aria-pressed={oficinaId === oficina.id}
                >
                  <h3>{oficina.titulo}</h3>
                  <span className="data-oficina">
                    {formatarData(oficina.data)}
                  </span>
                  <span
                    className={`vagas ${oficina.vagas_disponiveis === 0 ? "esgotadas" : ""}`}
                  >
                    {oficina.vagas_disponiveis} de {oficina.total_vagas} vagas
                    disponíveis
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="conteudo-grid">
          <section className="painel">
            <h2>Realizar inscrição</h2>
            <p className="texto-ajuda">
              {oficinaAtual
                ? `${oficinaAtual.titulo} · ${oficinaAtual.vagas_disponiveis} vaga(s) disponível(is)`
                : "Selecione uma oficina acima."}
            </p>

            <form onSubmit={realizarInscricao}>
              <label htmlFor="nome">Nome completo do Aluno</label>
              <input
                id="nome"
                name="nome"
                type="text"
                maxLength={120}
                required
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Digite seu nome"
              />

              <label htmlFor="matricula">Matrícula completa</label>
              <input
                id="matricula"
                name="matricula"
                type="text"
                maxLength={40}
                required
                value={matricula}
                onChange={(event) => setMatricula(event.target.value)}
                placeholder="Digite sua matrícula"
              />

              <button
                className="botao botao-principal"
                type="submit"
                disabled={
                  !oficinaAtual ||
                  oficinaAtual.vagas_disponiveis <= 0 ||
                  enviando
                }
              >
                {enviando ? "Enviando..." : "Confirmar inscrição"}
              </button>
            </form>

            {mensagem && (
              <p
                className={`mensagem ${tipoMensagem}`}
                role="status"
                aria-live="polite"
              >
                {mensagem}
              </p>
            )}
            <p className="nota-regra">
              A matrícula identifica uma única pessoa e pode ser usada em
              oficinas diferentes.
            </p>
          </section>

          <section className="painel">
            <div className="titulo-secao">
              <div>
                <h2>Inscrições</h2>
                <p>Lista de pessoas inscritas na oficina selecionada.</p>
              </div>
            </div>

            {!oficinaAtual ? (
              <p className="vazio">
                Selecione uma oficina para ver as inscrições.
              </p>
            ) : inscricoes.length === 0 ? (
              <p className="vazio">Ainda não há inscritos nesta oficina.</p>
            ) : (
              <div className="tabela-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>Matrícula</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inscricoes.map((inscricao) => (
                      <tr key={inscricao.id}>
                        <td>{inscricao.nome}</td>
                        <td>{inscricao.matricula}</td>
                        <td>
                          <button
                            className="cancelar"
                            type="button"
                            onClick={() => void cancelarInscricao(inscricao.id)}
                          >
                            Cancelar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </section>
      </main>

      <footer>Projeto acadêmico · Grupo 05 – Tucunaré</footer>
    </>
  );
}
