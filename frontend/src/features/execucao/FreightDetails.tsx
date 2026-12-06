import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import {
  LuUsers,
  LuPackage,
  LuArrowRightLeft,
  LuUserRound,
  LuCalendarDays,
  LuCarFront,
  LuWallet,
  LuContactRound,
} from "react-icons/lu";
import type { Acompanhamento } from "./api";

const painel =
  "min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-5";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const formatoDataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

function Campo({
  titulo,
  icone: Icon,
  children,
}: {
  titulo: string;
  icone: IconType;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-lg bg-[#f5f7f8] p-4">
      <Icon
        aria-hidden="true"
        className="mb-3 size-5 text-[#17695b]"
      />

      <dt className="text-xs font-medium text-[#637479]">
        {titulo}
      </dt>

      <dd className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  );
}

function Participante({
  titulo,
  nome,
  icone: Icon,
  complemento,
}: {
  titulo: string;
  nome: string;
  icone: IconType;
  complemento?: string;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3 py-3">

      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#e5f2ee] text-[#17695b]">
        <Icon aria-hidden="true" className="size-5" />
      </span>

      <div className="min-w-0 flex-1">
        <dt className="text-xs text-[#637479]">
          {titulo}
        </dt>

        <dd className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
          {nome}
          {complemento && (
            <span className="ml-2 inline-block rounded-md border border-[#dfe6e7] bg-[#f5f7f8] px-2 py-1 text-xs font-semibold">
              {complemento}
            </span>
          )}
        </dd>
      </div>

    </div>
  );
}

function DataContratada({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {
  const data = new Date(valor);

  return (
    <Campo titulo={titulo} icone={LuCalendarDays}>
      {Number.isNaN(data.getTime())
        ? "Data indisponível"
        : (
          <time dateTime={valor}>
            {formatoDataHora.format(data)}
          </time>
        )}
    </Campo>
  );
}

export function FreightDetails({
  dados,
}: {
  dados: Acompanhamento;
}) {
  const resumo = dados.resumo;
  const valorContratado = dados.prestadorResponsavel ? resumo?.valor : undefined;
  const recursos = dados.recursos;
  const pessoas = dados.modalidade === "PESSOA";

  return (
    <div className="grid gap-4">

      <section className={painel}>
        <h2 className="font-semibold">
          Informações do serviço
        </h2>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2">

          <Campo
            titulo="Modalidade"
            icone={pessoas ? LuUsers : LuPackage}
          >
            {pessoas ? "Transporte de pessoas" : "Transporte de encomendas"}
          </Campo>

          {pessoas && resumo && (
            <Campo
              titulo="Tipo de viagem"
              icone={LuArrowRightLeft}
            >
              {resumo.retorno
                ? "Ida e volta"
                : "Somente ida"}
            </Campo>
          )}

          {pessoas && resumo?.quantidadePessoas != null && (
            <Campo
              titulo="Passageiros"
              icone={LuUsers}
            >
              {resumo.quantidadePessoas}
              {resumo.quantidadePessoas === 1
                ? " pessoa"
                : " pessoas"}
            </Campo>
          )}

          {resumo?.ida && (
            <DataContratada
              titulo="Saída prevista"
              valor={resumo.ida}
            />
          )}

          {resumo?.retorno && (
            <DataContratada
              titulo="Retorno previsto"
              valor={resumo.retorno}
            />
          )}

        </dl>
      </section>

      {resumo && (
        <section className={painel}>
          <h2 className="font-semibold">
            Participantes do serviço
          </h2>

          <dl className="mt-2 divide-y divide-[#dfe6e7]">

            <Participante
              titulo="Cliente"
              nome={resumo.cliente || "Não informado"}
              icone={LuUserRound}
            />

            <Participante
              titulo="Prestador responsável"
              nome={resumo.prestador || "Não informado"}
              icone={LuContactRound}
            />

          </dl>
        </section>
      )}

      <section className={painel}>
        <h2 className="font-semibold">
          Recursos designados
        </h2>

        {recursos ? (
          <dl className="mt-2 divide-y divide-[#dfe6e7]">

            <Participante
              titulo="Motorista designado"
              nome={recursos.motorista}
              icone={LuUserRound}
            />

            <Participante
              titulo="Veículo designado"
              nome={recursos.veiculo}
              complemento={recursos.placa}
              icone={LuCarFront}
            />

          </dl>
        ) : (
          <p className="mt-4 rounded-lg bg-[#f5f7f8] p-4 text-sm text-[#637479]">
            O motorista e o veículo ainda não foram designados.
          </p>
        )}
      </section>

      {valorContratado != null && (
          <section className={painel}>
            <h2 className="font-semibold">
              Informações financeiras
            </h2>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#e5f2ee] p-5">

              <div className="min-w-0">
                <p className="text-sm font-medium text-[#17695b]">
                  Valor contratado
                </p>

                <p className="mt-2 text-2xl font-bold text-[#17695b] [overflow-wrap:anywhere]">
                  {moeda.format(valorContratado)}
                </p>
              </div>

              <LuWallet
                aria-hidden="true"
                className="size-8 shrink-0 text-[#17695b]"
              />

            </div>
          </section>
      )}

    </div>
  );
}
