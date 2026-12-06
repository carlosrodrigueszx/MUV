package com.muv.backend.service;

import com.muv.backend.dto.FreightHistoryProfile;
import com.muv.backend.repository.FreightHistoryQueryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FreightHistoryServiceTest {

    @Mock
    private FreightHistoryQueryRepository repository;

    private FreightHistoryService service;

    @BeforeEach
    void setUp() {
        service = new FreightHistoryService(repository);
    }

    @Test
    void listsOnlyRecordsReturnedForAuthenticatedClient() {
        var month = YearMonth.of(2026, 11);
        var row = new FreightHistoryQueryRepository.HistoryRow(
                86L,
                3086L,
                "ENCOMENDA",
                "São Paulo",
                "Santos",
                "Rua A, 10, Centro, São Paulo - SP, 01000-000",
                "Rua B, 20, Centro, Santos - SP, 11000-000",
                LocalDateTime.of(2026, 11, 20, 8, 0),
                LocalDateTime.of(2026, 11, 20, 11, 15),
                LocalDateTime.of(2026, 11, 13, 9, 0),
                "Ana Oliveira",
                "12 caixas",
                new BigDecimal("480.00"),
                "Entrega até 12:00.",
                "Rafael Souza",
                "Renault",
                "Master",
                "ABC1D23",
                "CONCLUIDO");
        var proposal = new FreightHistoryQueryRepository.ProposalRow(
                9021L, "Litoral Express", new BigDecimal("480.00"), "ACEITA");
        var event = new FreightHistoryQueryRepository.TimelineRow(
                LocalDateTime.of(2026, 11, 20, 11, 15),
                "CONCLUSAO",
                "Rafael Souza",
                "Recebido por Juliana.",
                null);

        when(repository.hasProfile(10L, FreightHistoryProfile.CLIENTE)).thenReturn(true);
        when(repository.findHistory(10L, FreightHistoryProfile.CLIENTE, "ENCOMENDA", "CONCLUIDO", month))
                .thenReturn(List.of(row));
        when(repository.findProposals(86L, 10L, FreightHistoryProfile.CLIENTE))
                .thenReturn(List.of(proposal));
        when(repository.findTimeline(3086L)).thenReturn(List.of(event));

        var result = service.list(10L, FreightHistoryProfile.CLIENTE, "Encomendas", "Concluído", month);

        assertEquals(1, result.size());
        assertEquals("FR-3086", result.getFirst().id());
        assertEquals("R$ 480,00", result.getFirst().agreedValue());
        assertEquals("Concluído", result.getFirst().status());
        assertEquals(false, result.getFirst().podeAcompanharExecucao());
        assertEquals("Rua A, 10, Centro, São Paulo - SP, 01000-000", result.getFirst().request().originAddress());
        assertEquals("20 nov. 2026", result.getFirst().request().departureDate());
        assertEquals("08:00", result.getFirst().request().departureTime());
        assertEquals("Rafael Souza", result.getFirst().assignment().driver());
        assertEquals("Renault Master", result.getFirst().assignment().vehicle());
        assertEquals("ABC1D23", result.getFirst().assignment().plate());
        assertEquals(1, result.getFirst().proposals().size());
        assertEquals(1, result.getFirst().timeline().size());
        verify(repository).findHistory(10L, FreightHistoryProfile.CLIENTE, "ENCOMENDA", "CONCLUIDO", month);
    }

    @Test
    void distinguePropostaEnviadaDeFreteProntoParaDesignar() {
        var perfil = FreightHistoryProfile.PRESTADOR;
        var data = LocalDateTime.of(2026, 11, 25, 21, 36);
        when(repository.hasProfile(20L, perfil)).thenReturn(true);
        when(repository.findHistory(20L, perfil, null, null, null)).thenReturn(List.of(
                new FreightHistoryQueryRepository.HistoryRow(2L, null, "PESSOA", "Jandira", "São Paulo",
                        "Origem", "Destino", data,
                        data, data, "Passageiro", "1 pessoa", null, null,
                        null, null, null, null, "ABERTA"),
                new FreightHistoryQueryRepository.HistoryRow(3L, 7L, "PESSOA", "Jandira", "São Paulo",
                        "Origem", "Destino", data,
                        data, data, "Passageiro", "1 pessoa", BigDecimal.ONE, null,
                        null, null, null, null, "AGUARDANDO_DESIGNACAO")));
        when(repository.findProposals(2L, 20L, perfil)).thenReturn(List.of(
                new FreightHistoryQueryRepository.ProposalRow(2L, "Empresa", BigDecimal.ONE, "ENVIADA")));
        when(repository.findProposals(3L, 20L, perfil)).thenReturn(List.of(
                new FreightHistoryQueryRepository.ProposalRow(3L, "Empresa", BigDecimal.ONE, "ACEITA")));

        var registros = service.list(20L, perfil, null, null, null);

        assertEquals("Enviada", registros.getFirst().proposals().getFirst().status());
        assertEquals(false, registros.getFirst().podeDesignar());
        assertEquals(true, registros.getLast().podeDesignar());
        assertEquals(false, registros.getLast().podeAcompanharExecucao());
    }

    @Test
    void providerProfileIsPassedToRepositoryForAccessRestriction() {
        when(repository.hasProfile(20L, FreightHistoryProfile.PRESTADOR)).thenReturn(true);
        when(repository.findHistory(20L, FreightHistoryProfile.PRESTADOR, null, null, null))
                .thenReturn(List.of());

        service.list(20L, FreightHistoryProfile.PRESTADOR, "todas", "todas", null);

        verify(repository).findHistory(20L, FreightHistoryProfile.PRESTADOR, null, null, null);
    }

    @Test
    void passesInclusivePeriodRangeToRepository() {
        var start = YearMonth.of(2026, 1);
        var end = YearMonth.of(2026, 6);
        when(repository.hasProfile(20L, FreightHistoryProfile.PRESTADOR)).thenReturn(true);
        when(repository.findHistory(20L, FreightHistoryProfile.PRESTADOR, null, null, start, end))
                .thenReturn(List.of());

        service.list(20L, FreightHistoryProfile.PRESTADOR, null, null, start, end);

        verify(repository).findHistory(20L, FreightHistoryProfile.PRESTADOR, null, null, start, end);
    }

    @Test
    void rejectsIncompleteOrInvertedPeriodRange() {
        assertThrows(IllegalArgumentException.class, () -> service.list(
                20L, FreightHistoryProfile.PRESTADOR, null, null, YearMonth.of(2026, 1), null));
        assertThrows(IllegalArgumentException.class, () -> service.list(
                20L, FreightHistoryProfile.PRESTADOR, null, null,
                YearMonth.of(2026, 6), YearMonth.of(2026, 1)));
    }

    @Test
    void normalizesContractedFilterWithoutNarrowingItsActiveStatuses() {
        when(repository.hasProfile(20L, FreightHistoryProfile.PRESTADOR)).thenReturn(true);
        when(repository.findHistory(20L, FreightHistoryProfile.PRESTADOR, null, "CONTRATADO", null))
                .thenReturn(List.of());

        service.list(20L, FreightHistoryProfile.PRESTADOR, null, "Contratado", null);

        verify(repository).findHistory(20L, FreightHistoryProfile.PRESTADOR, null, "CONTRATADO", null);
    }

    @Test
    void rejectsMissingAuthenticatedAccount() {
        var exception = assertThrows(
                IllegalArgumentException.class,
                () -> service.list(null, FreightHistoryProfile.CLIENTE, null, null, null));

        assertEquals("A conta autenticada é obrigatória.", exception.getMessage());
    }

    @Test
    void rejectsInvalidFiltersBeforeQueryingDatabase() {
        when(repository.hasProfile(10L, FreightHistoryProfile.CLIENTE)).thenReturn(true);
        assertThrows(
                IllegalArgumentException.class,
                () -> service.list(10L, FreightHistoryProfile.CLIENTE, "Mudança", null, null));
        assertThrows(
                IllegalArgumentException.class,
                () -> service.list(10L, FreightHistoryProfile.CLIENTE, null, "Desconhecido", null));
    }

    @Test
    void rejectsProfileNotOwnedByAccount() {
        when(repository.hasProfile(10L, FreightHistoryProfile.PRESTADOR)).thenReturn(false);

        var exception = assertThrows(
                AccessDeniedException.class,
                () -> service.list(10L, FreightHistoryProfile.PRESTADOR, null, null, null));

        assertEquals("A conta não possui o perfil solicitado.", exception.getMessage());
    }

    @Test
    void listsOnlyProfilesOwnedByAuthenticatedAccount() {
        when(repository.hasProfile(10L, FreightHistoryProfile.CLIENTE)).thenReturn(true);
        when(repository.hasProfile(10L, FreightHistoryProfile.PRESTADOR)).thenReturn(false);

        var profiles = service.availableProfiles(10L);

        assertEquals(List.of(FreightHistoryProfile.CLIENTE), profiles);
    }
}
