package com.muv.backend.controller;

import com.muv.backend.dto.ProviderAuthorizationDtos.*;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.service.ProviderAuthorizationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.security.Principal;
import java.util.List;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/conta")
@Validated
public class ProviderAuthorizationController {
    private final ProviderAuthorizationService service;
    private final AuthRepository accounts;

    public ProviderAuthorizationController(ProviderAuthorizationService service, AuthRepository accounts) {
        this.service = service;
        this.accounts = accounts;
    }

    @GetMapping("/perfis")
    public AccountProfiles profiles(Principal principal) { return service.profiles(account(principal)); }

    @PostMapping("/prestador/solicitacoes")
    public AccountProfiles request(Principal principal, @RequestBody @Valid ProviderRequest request) {
        return service.request(account(principal), request);
    }

    public record RegionsRequest(@Valid @NotEmpty List<Region> regioes) {}

    @PutMapping("/prestador/regioes")
    public AccountProfiles regions(Principal principal, @RequestBody @Valid RegionsRequest request) {
        return service.updateRegions(account(principal), request.regioes());
    }

    private long account(Principal principal) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return accounts.findAccount(principal.getName()).map(AuthRepository.Account::id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
