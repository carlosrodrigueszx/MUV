package com.muv.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

public final class ProviderAuthorizationDtos {
    private ProviderAuthorizationDtos() {}

    public record Region(
            @NotBlank @Size(max = 128) String cidade,
            @NotBlank @Pattern(regexp = "[A-Za-z]{2}") String estado) {}

    public record ProviderRequest(
            @NotBlank @Pattern(regexp = "AUTONOMO|EMPRESA") String tipo,
            @Pattern(regexp = "[0-9]{11}|[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}") String cpf,
            @Pattern(regexp = "[0-9]{11}") String cnh,
            @Pattern(regexp = "A|B|C|D|E|AB|AC|AD|AE") String categoriaCnh,
            @Pattern(regexp = "[0-9]{14}|[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}/[0-9]{4}-[0-9]{2}") String cnpj,
            @Size(max = 255) String razaoSocial,
            @Size(max = 255) String nomeFantasia,
            @Valid @NotEmpty @Size(max = 30) List<Region> regioes,
            @NotEmpty @Size(max = 2) List<@Pattern(regexp = "PESSOA|ENCOMENDA") String> modalidades) {}

    public record Authorization(
            long id, String modalidade, String situacao,
            LocalDateTime solicitadaEm, LocalDateTime decididaEm,
            String justificativa) {}

    public record Provider(
            String tipo, String razaoSocial, String nomeFantasia,
            String documentoMascarado, List<Region> regioes,
            List<Authorization> autorizacoes) {}

    public record AccountProfiles(
            long id, String nome, String email, boolean clienteAtivo,
            boolean administrador, Provider prestador) {}

    public record AdminItem(
            long id, long prestadorId, String prestador, String tipo,
            String documentoMascarado, String modalidade, String situacao,
            LocalDateTime solicitadaEm, List<Region> regioes) {}

    public record Page<T>(List<T> itens, int pagina, int tamanho, long total) {}

    public record DecisionRequest(
            @NotBlank @Pattern(regexp = "APROVADO|REJEITADO") String decisao,
            @NotBlank @Size(max = 1000) String justificativa) {}

    public record History(
            long id, String situacaoAnterior, String situacaoNova,
            String justificativa, String autor, LocalDateTime dataHora) {}

    public record AdminDetail(AdminItem autorizacao, List<History> historico) {}
}
