package com.muv.backend.controller;

import com.muv.backend.service.AgendaMotoristaService;
import com.muv.backend.service.AgendaMotoristaService.DadosBloqueio;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.security.Principal;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth/agenda-motorista")
public class AgendaMotoristaController {
    private final AgendaMotoristaService agenda;

    public AgendaMotoristaController(AgendaMotoristaService agenda) {
        this.agenda = agenda;
    }

    @GetMapping
    public AgendaMotoristaService.Mes consultar(Principal principal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate mes) {
        return agenda.consultar(principal.getName(), mes);
    }

    @PostMapping("/bloqueios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void criar(Principal principal, @PathVariable UUID id, @RequestBody @Valid DadosBloqueio dados) {
        agenda.salvar(principal.getName(), id, dados, true);
    }

    @PutMapping("/bloqueios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void editar(Principal principal, @PathVariable UUID id, @RequestBody @Valid DadosBloqueio dados) {
        agenda.salvar(principal.getName(), id, dados, false);
    }

    @DeleteMapping("/bloqueios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remover(Principal principal, @PathVariable UUID id) {
        agenda.remover(principal.getName(), id);
    }

    public record Disponibilidade(@NotNull Boolean online) {}

    @PutMapping("/disponibilidade")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void disponibilidade(Principal principal, @RequestBody @Valid Disponibilidade dados) {
        agenda.disponibilidade(principal.getName(), dados.online());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail rejeitado(ResponseStatusException erro) {
        return erro.getBody();
    }
}
