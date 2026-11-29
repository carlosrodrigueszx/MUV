package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.muv.backend.dto.ProviderAuthorizationDtos.DecisionRequest;
import com.muv.backend.dto.ProviderAuthorizationDtos.ProviderRequest;
import com.muv.backend.dto.ProviderAuthorizationDtos.Region;
import com.muv.backend.repository.ProviderAuthorizationRepository;
import com.muv.backend.repository.ProviderAuthorizationRepository.AccountBase;
import com.muv.backend.security.PassengerPrivacy;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class ProviderAuthorizationServiceTest {
    private final ProviderAuthorizationRepository repository = mock(ProviderAuthorizationRepository.class);
    private final PassengerPrivacy privacy = mock(PassengerPrivacy.class);
    private final MotoristaAutonomoService motoristaAutonomo = mock(MotoristaAutonomoService.class);
    private ProviderAuthorizationService service;

    @BeforeEach
    void setUp() {
        service = new ProviderAuthorizationService(repository, privacy, motoristaAutonomo);
        when(repository.account(21L)).thenReturn(Optional.of(new AccountBase(
                21L, "Ana", "ana@example.test", true, false,
                "AUTONOMO", null, null, null, null)));
        when(repository.regions(21L)).thenReturn(List.of(new Region("Fortaleza", "CE")));
        when(repository.authorizations(21L)).thenReturn(List.of());
    }

    @Test
    void createsIndependentPendingRequestsAndNormalizesRegions() {
        when(repository.insertAuthorization(21L, "PESSOA")).thenReturn(101L);
        when(repository.insertAuthorization(21L, "ENCOMENDA")).thenReturn(102L);
        ProviderRequest request = new ProviderRequest("AUTONOMO", null, null, null, null, null, null,
                List.of(new Region(" Fortaleza ", "ce"), new Region("Fortaleza", "CE")),
                List.of("PESSOA", "ENCOMENDA"));

        var result = service.request(21L, request);

        assertThat(result.prestador()).isNotNull();
        verify(repository).replaceRegions(21L, List.of(new Region("Fortaleza", "CE")));
        var order = inOrder(repository);
        order.verify(repository).insertAuthorization(21L, "PESSOA");
        order.verify(repository).insertHistory(101L, 21L, "PESSOA", null, "PENDENTE", null, 21L);
        order.verify(repository).insertAuthorization(21L, "ENCOMENDA");
        order.verify(repository).insertHistory(102L, 21L, "ENCOMENDA", null, "PENDENTE", null, 21L);
    }

    @Test
    void rejectsResubmissionWithoutChangingRegions() {
        when(repository.hasAuthorization(21L, "PESSOA")).thenReturn(true);
        ProviderRequest request = new ProviderRequest("AUTONOMO", null, null, null, null, null, null,
                List.of(new Region("Fortaleza", "CE")), List.of("PESSOA"));

        assertThatThrownBy(() -> service.request(21L, request))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("Já existe");
        verify(repository, never()).replaceRegions(any(Long.class), any());
        verify(repository, never()).insertAuthorization(any(Long.class), any());
    }

    @Test
    void decidesOnlyPendingAuthorizationAndAuditsAdministrator() {
        var item = new com.muv.backend.dto.ProviderAuthorizationDtos.AdminItem(
                101L, 21L, "Ana", "AUTONOMO", "Documento protegido", "PESSOA", "PENDENTE",
                LocalDateTime.now(), List.of());
        when(repository.adminItem(101L)).thenReturn(Optional.of(item));
        when(repository.decide(101L, 99L, "APROVADO", "Dados verificados.")).thenReturn(true);
        when(repository.history(101L)).thenReturn(List.of());

        var result = service.decide(101L, 99L, new DecisionRequest("APROVADO", "  Dados verificados.  "));

        assertThat(result.autorizacao()).isEqualTo(item);
        verify(repository).insertHistory(101L, 21L, "PESSOA", "PENDENTE", "APROVADO", "Dados verificados.", 99L);
    }

    @Test
    void reportsConcurrentDecisionAsConflictWithoutHistory() {
        var item = new com.muv.backend.dto.ProviderAuthorizationDtos.AdminItem(
                101L, 21L, "Ana", "AUTONOMO", "Documento protegido", "PESSOA", "PENDENTE",
                LocalDateTime.now(), List.of());
        when(repository.adminItem(101L)).thenReturn(Optional.of(item));
        when(repository.decide(eq(101L), eq(99L), eq("REJEITADO"), any())).thenReturn(false);

        assertThatThrownBy(() -> service.decide(101L, 99L, new DecisionRequest("REJEITADO", "Incompleto")))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("outro administrador");
        verify(repository, never()).insertHistory(any(Long.class), any(Long.class), any(), any(), any(), any(), any(Long.class));
    }
}
