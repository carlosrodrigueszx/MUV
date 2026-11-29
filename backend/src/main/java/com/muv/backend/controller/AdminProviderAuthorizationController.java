package com.muv.backend.controller;

import com.muv.backend.dto.ProviderAuthorizationDtos.*;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.service.ProviderAuthorizationService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/autorizacoes")
public class AdminProviderAuthorizationController {
    private final ProviderAuthorizationService service;
    private final AuthRepository accounts;

    public AdminProviderAuthorizationController(ProviderAuthorizationService service, AuthRepository accounts) {
        this.service = service;
        this.accounts = accounts;
    }

    @GetMapping
    public Page<AdminItem> list(@RequestParam(defaultValue = "") String termo,
            @RequestParam(defaultValue = "") String modalidade,
            @RequestParam(defaultValue = "") String situacao,
            @RequestParam(defaultValue = "0") int pagina,
            @RequestParam(defaultValue = "20") int tamanho) {
        return service.adminList(termo, modalidade, situacao, pagina, tamanho);
    }

    @GetMapping("/{id}")
    public AdminDetail detail(@PathVariable long id) { return service.detail(id); }

    @PostMapping("/{id}/decisao")
    public AdminDetail decide(@PathVariable long id, Principal principal,
                              @RequestBody @Valid DecisionRequest request) {
        return service.decide(id, account(principal), request);
    }

    private long account(Principal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return accounts.findAccount(principal.getName()).map(AuthRepository.Account::id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
