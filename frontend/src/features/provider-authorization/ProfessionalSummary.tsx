import type { ProfessionalData } from "./types";

export function ProfessionalSummary({ data }: { data: ProfessionalData }) {
  const company = data.empresa;
  const license = data.habilitacao;
  const validity = license?.validade.split("-").reverse().join("/");
  const items = company ? [
    ["CNPJ", company.cnpj], ["Razão social", company.razaoSocial],
    ["Nome fantasia", company.nomeFantasia], ["Telefone comercial", company.telefone],
    ["E-mail comercial", company.email],
    ["Endereço", [company.logradouro, company.numero, company.complemento, company.bairro,
      company.municipio, company.uf, company.cep].filter(Boolean).join(", ")],
    ["Responsabilidade pela empresa", company.declarouResponsabilidade ? "Declarada" : "Não declarada"],
  ] : license ? [
    ["CNH", license.cnh], ["Categoria", license.categoria], ["Validade", validity],
    ["Exerce atividade remunerada (EAR)", license.ear ? "Sim" : "Não"],
  ] : [];
  if (data.modalidades?.length) {
    items.push(["Modalidades pretendidas", data.modalidades
      .map(value => value === "PESSOAS" ? "Frete de pessoas" : "Frete de encomendas").join(", ")]);
  }
  return <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6">
    <h2 className="text-xl font-bold">Dados profissionais informados no cadastro</h2>
    <dl className="mt-4 grid min-w-0 gap-3 text-sm sm:grid-cols-2">
      {items.filter(([, value]) => value).map(([label, value]) => <div key={label} className="min-w-0 break-words">
        <dt className="font-semibold">{label}</dt><dd>{value}</dd>
      </div>)}
    </dl>
  </section>;
}
