package com.muv.backend.execucao;

import com.muv.backend.execucao.FreteOperacionalDto.Acao;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.Base64;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FretesOperacionaisService {
    public enum Contexto { AUTONOMO, EMPRESA, MOTORISTA_VINCULADO }

    public enum Situacao {
        AGUARDANDO_DESIGNACAO, PRONTO_INICIO, EM_EXECUCAO, INTERROMPIDO;

        static Situacao opcional(String valor) {
            if (valor == null) return null;
            try {
                return valueOf(valor);
            } catch (IllegalArgumentException erro) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Situação operacional inválida.");
            }
        }
    }

    record Cursor(LocalDateTime partida, long freteId) {
        static Cursor ler(String valor) {
            if (valor == null) return null;
            if (valor.isEmpty() || valor.length() > 96) throw invalido();
            try {
                String texto = new String(Base64.getUrlDecoder().decode(valor), StandardCharsets.UTF_8);
                String[] partes = texto.split("\\|", -1);
                if (partes.length != 2) throw invalido();
                Cursor cursor = new Cursor(LocalDateTime.parse(partes[0]), Long.parseLong(partes[1]));
                int ano = cursor.partida().getYear();
                if (cursor.freteId() <= 0 || ano < -4712 || ano > 294276 || !cursor.codificar().equals(valor)) {
                    throw invalido();
                }
                return cursor;
            } catch (IllegalArgumentException | DateTimeParseException erro) {
                throw invalido();
            }
        }

        private static ResponseStatusException invalido() {
            return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cursor inválido.");
        }

        String codificar() {
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString((partida + "|" + freteId).getBytes(StandardCharsets.UTF_8));
        }
    }

    private final FretesOperacionaisRepository repositorio;

    FretesOperacionaisService(FretesOperacionaisRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public PaginaFretesOperacionais listar(long conta, Contexto contexto, Situacao situacao, String cursor, int tamanho) {
        if (tamanho < 1 || tamanho > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tamanho deve estar entre 1 e 100.");
        }
        Cursor partida = Cursor.ler(cursor);
        if (!repositorio.podeConsultar(conta, contexto)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "A conta não pode consultar este contexto.");
        }

        var resultado = repositorio.listar(conta, contexto, situacao, partida, tamanho + 1);
        if (resultado.size() <= tamanho) return new PaginaFretesOperacionais(resultado, null);
        List<FreteOperacionalDto> itens = List.copyOf(resultado.subList(0, tamanho));
        var ultimo = itens.getLast();
        return new PaginaFretesOperacionais(itens, new Cursor(ultimo.partidaPrevista(), ultimo.freteId()).codificar());
    }

    static Acao acao(Contexto contexto, Situacao situacao) {
        if (situacao != Situacao.AGUARDANDO_DESIGNACAO) return Acao.ACOMPANHAR_EXECUCAO;
        return switch (contexto) {
            case EMPRESA -> Acao.DESIGNAR_RECURSOS;
            case AUTONOMO -> Acao.DESIGNAR_VEICULO;
            case MOTORISTA_VINCULADO -> null;
        };
    }
}
