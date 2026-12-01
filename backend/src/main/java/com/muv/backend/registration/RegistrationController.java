package com.muv.backend.registration;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class RegistrationController {
    public static final String PATH = "/api/auth/register";

    public static final String REFERENCE_PATH = PATH + "/reference";

    private final AccountMaintenance account;
    private final RegistrationService registrations;
    private final ProfessionalRegistrationService professional;
    private final RegistrationAgePolicy ages;

    public RegistrationController(RegistrationService registrations, RegistrationAgePolicy ages,
                                  ProfessionalRegistrationService professional, AccountMaintenance account) {
        this.registrations = registrations;
        this.ages = ages;
        this.professional = professional;
        this.account = account;
    }

    @GetMapping(path = REFERENCE_PATH, produces = "application/json")
    public ResponseEntity<RegistrationAgePolicy.Reference> reference() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(ages.reference());
    }

    @GetMapping(path = PATH + "/terms", produces = "application/json")
    public ResponseEntity<RegistrationService.Terms> terms() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(registrations.terms());
    }

    @GetMapping(path = PATH + "/professional", produces = "application/json")
    public ResponseEntity<ProfessionalRegistration> professional(java.security.Principal principal) {
        var data = professional.readOwnData(principal.getName());
        return data == null ? ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build()
                : ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(data);
    }

    @GetMapping("/api/auth/account")
    ResponseEntity<AccountMaintenance.Details> account(java.security.Principal principal) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(account.details(principal.getName()));
    }

    @PostMapping(path = "/api/auth/account", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateAccount(java.security.Principal principal, @Valid @RequestBody AccountMaintenance.Personal form) {
        account.updatePersonal(principal.getName(), form);
    }

    @PostMapping(path = "/api/auth/account/professional", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void updateProfessional(java.security.Principal principal, @Valid @RequestBody AccountMaintenance.Professional form) {
        account.updateProfessional(principal.getName(), form);
    }

    @PostMapping(path = "/api/auth/account/professional/add", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void addProfessional(java.security.Principal principal, @Valid @RequestBody AccountMaintenance.Professional form) {
        account.addProfessional(principal.getName(), form);
    }

    @PostMapping(path = PATH, consumes = "application/json", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse register(@Valid @RequestBody RegistrationRequest request) {
        return registrations.register(request);
    }
}
