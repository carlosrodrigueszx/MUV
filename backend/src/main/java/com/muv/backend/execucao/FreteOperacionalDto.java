package com.muv.backend.execucao;

import com.muv.backend.execucao.FretesOperacionaisService.Situacao;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record FreteOperacionalDto(
        long freteId, String modalidade, String origem, String destino, LocalDateTime partidaPrevista,
        Situacao situacao, BigDecimal valorContratado, DesignacaoOperacionalDto designacao, Acao acao) {
    public enum Acao { DESIGNAR_RECURSOS, DESIGNAR_VEICULO, ACOMPANHAR_EXECUCAO }
}
