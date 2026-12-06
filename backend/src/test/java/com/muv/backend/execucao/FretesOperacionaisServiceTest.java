package com.muv.backend.execucao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

import com.muv.backend.execucao.FretesOperacionaisService.Contexto;
import com.muv.backend.execucao.FretesOperacionaisService.Cursor;
import com.muv.backend.execucao.FretesOperacionaisService.Situacao;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class FretesOperacionaisServiceTest {
    private final FretesOperacionaisRepository repositorio = mock(FretesOperacionaisRepository.class);
    private final FretesOperacionaisService servico = new FretesOperacionaisService(repositorio);

    @Test
    void geraCursorDoUltimoFreteEntreguePreservandoMicrossegundos() {
        var partida = LocalDateTime.parse("2026-12-06T10:00:00.123456");
        var primeiro = new FreteOperacionalDto(11, "PESSOA", "A", "B", partida, Situacao.PRONTO_INICIO, null, null, null);
        var segundo = new FreteOperacionalDto(12, "PESSOA", "A", "B", partida, Situacao.PRONTO_INICIO, null, null, null);
        when(repositorio.podeConsultar(1, Contexto.EMPRESA)).thenReturn(true);
        when(repositorio.listar(1, Contexto.EMPRESA, null, null, 2)).thenReturn(List.of(primeiro, segundo));

        var pagina = servico.listar(1, Contexto.EMPRESA, null, null, 1);

        assertThat(pagina.itens()).containsExactly(primeiro);
        assertThat(Cursor.ler(pagina.proximoCursor())).isEqualTo(new Cursor(partida, 11));
    }

    @Test
    void consultaNegadaNaoBuscaFretes() {
        assertThatThrownBy(() -> servico.listar(1, Contexto.EMPRESA, null, null, 20))
                .isInstanceOfSatisfying(ResponseStatusException.class, erro ->
                        assertThat(erro.getStatusCode().value()).isEqualTo(403));
        verify(repositorio).podeConsultar(1, Contexto.EMPRESA);
        verifyNoMoreInteractions(repositorio);
    }
}
