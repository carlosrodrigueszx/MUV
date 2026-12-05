package com.muv.backend.service;

import com.muv.backend.repository.AgendaMotoristaRepository;
import com.muv.backend.repository.AgendaMotoristaRepository.Bloqueio;
import com.muv.backend.repository.AgendaMotoristaRepository.Negociacao;
import com.muv.backend.repository.AgendaMotoristaRepository.Viagem;
import com.muv.backend.repository.AuthRepository;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AgendaMotoristaService {
    private final AuthRepository contas;
    private final AgendaMotoristaRepository agenda;
    private final Clock relogio;

    public AgendaMotoristaService(AuthRepository contas, AgendaMotoristaRepository agenda, Clock relogio) {
        this.contas = contas;
        this.agenda = agenda;
        this.relogio = relogio;
    }

    public record Mes(long contaId, LocalDate hoje, boolean online, List<Bloqueio> bloqueios,
                      List<Viagem> viagens, List<Negociacao> negociacoes, Viagem proximaViagem) {}
    public record DadosBloqueio(@NotNull LocalDate data, LocalTime inicio, LocalTime fim,
                               @Size(max = 255) String motivo, boolean semanal) {}
    private record Motorista(long id, boolean autonomo) {}

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Mes consultar(String email, LocalDate data) {
        var motorista = motorista(email);
        var agora = LocalDateTime.now(relogio);
        var mes = YearMonth.from(data == null ? agora.toLocalDate() : data);
        var inicio = mes.atDay(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY));
        var fim = mes.atEndOfMonth().with(TemporalAdjusters.nextOrSame(DayOfWeek.SATURDAY)).plusDays(1);
        return new Mes(motorista.id(), agora.toLocalDate(), agenda.online(motorista.id()), agenda.bloqueios(motorista.id(), inicio, fim),
                agenda.viagens(motorista.id(), motorista.autonomo(), inicio.atStartOfDay(), fim.atStartOfDay()),
                motorista.autonomo() ? agenda.negociacoes(motorista.id(), inicio.atStartOfDay(), fim.atStartOfDay())
                        : List.of(), agenda.proximaViagem(motorista.id(), motorista.autonomo(), agora));
    }

    @Transactional
    public void salvar(String email, UUID id, DadosBloqueio dados, boolean novo) {
        var motorista = motorista(email);
        if ((dados.inicio() == null) != (dados.fim() == null)
                || (dados.inicio() != null && !dados.inicio().isBefore(dados.fim()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O fim deve ser posterior ao início.");
        }
        var bloqueio = new Bloqueio(id, dados.data(), dados.inicio(), dados.fim(),
                dados.motivo() == null ? "" : dados.motivo().strip(), dados.semanal());
        agenda.serializarAlteracoes(motorista.id());
        var atual = agenda.bloqueio(motorista.id(), id).orElse(null);
        if (novo && atual != null) return;
        if (!novo && atual == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bloqueio não encontrado.");
        boolean alterouHorario = atual == null || !atual.data().equals(bloqueio.data())
                || atual.semanal() != bloqueio.semanal() || !Objects.equals(atual.inicio(), bloqueio.inicio())
                || !Objects.equals(atual.fim(), bloqueio.fim());
        if (alterouHorario && agenda.sobrepoeBloqueio(motorista.id(), bloqueio)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "O período coincide com um bloqueio existente.");
        }
        if (!agenda.salvar(motorista.id(), bloqueio, novo)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bloqueio não encontrado.");
        }
    }

    public void verificarNegociacao(long prestador, long solicitacao) {
        if (!contas.profiles(prestador).empresa()) verificarNovoEvento(prestador, solicitacao);
    }

    public void verificarNovaAtribuicao(long frete, long motorista) {
        agenda.novaAtribuicao(frete, motorista)
                .ifPresent(alvo -> verificarNovoEvento(alvo.conta(), alvo.solicitacao()));
    }

    private void verificarNovoEvento(long conta, long solicitacao) {
        agenda.serializarAlteracoes(conta);
        if (agenda.diaInteiroBloqueadoParaSolicitacao(conta, solicitacao)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "O motorista bloqueou o dia inteiro para o período desta viagem.");
        }
    }

    @Transactional
    public void remover(String email, UUID id) {
        var motorista = motorista(email);
        agenda.serializarAlteracoes(motorista.id());
        if (!agenda.remover(motorista.id(), id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Bloqueio não encontrado.");
        }
    }

    @Transactional
    public void disponibilidade(String email, boolean online) {
        var motorista = motorista(email);
        agenda.serializarAlteracoes(motorista.id());
        agenda.atualizarDisponibilidade(motorista.id(), online);
    }

    private Motorista motorista(String email) {
        long id = contas.findAccount(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).id();
        var perfis = contas.profiles(id);
        boolean autonomo = perfis.prestador() && !perfis.empresa();
        if (!perfis.motorista() && !autonomo) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return new Motorista(id, autonomo);
    }
}
