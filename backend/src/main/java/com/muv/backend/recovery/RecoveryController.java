package com.muv.backend.recovery;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.muv.backend.auth.AuthenticationController;
import com.muv.backend.auth.AbuseProtection;
import com.muv.backend.auth.EmailAddress;
import com.muv.backend.auth.PasswordPolicy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping(AuthenticationController.PATH)
class RecoveryController {
    private final RecoveryRequests requests;
    private final RecoveryTransactions transactions;
    private final AbuseProtection limits;

    RecoveryController(RecoveryRequests requests, RecoveryTransactions transactions, AbuseProtection limits) {
        this.requests = requests;
        this.transactions = transactions;
        this.limits = limits;
    }

    @PostMapping(path = "/forgot-password", consumes = "application/json")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Message forgot(@Valid @RequestBody ForgotRequest request) {
        if (limits.allowRecovery(request.email())) {
            requests.submit(request.email());
        }
        return new Message("solicitacao_recebida", "Se houver uma conta para este e-mail, enviaremos instruções de recuperação.");
    }

    @PostMapping(path = "/reset-password", consumes = "application/json")
    ResponseEntity<Message> reset(@Valid @RequestBody ResetRequest request) {
        if (!PasswordPolicy.isValid(request.novaSenha())) {
            return ResponseEntity.badRequest().body(new Message("senha_invalida", "Use ao menos 8 caracteres, com letra e número, e até 72 bytes em UTF-8."));
        }
        if (!request.novaSenha().equals(request.confirmacaoSenha())) {
            return ResponseEntity.badRequest().body(new Message("confirmacao_divergente", "A confirmação deve corresponder à senha."));
        }
        transactions.reset(request.token(), request.novaSenha());
        return ResponseEntity.noContent().build();
    }

    @PostMapping(path = "/change-password", consumes = "application/json")
    ResponseEntity<Message> change(@Valid @RequestBody ChangeRequest request, java.security.Principal principal) {
        if (!PasswordPolicy.isValid(request.novaSenha()) || !request.novaSenha().equals(request.confirmacaoSenha())) {
            return ResponseEntity.badRequest().body(new Message("senha_invalida", "Confira a nova senha e sua confirmação."));
        }
        if (!transactions.change(principal.getName(), request.senhaAtual(), request.novaSenha())) {
            return ResponseEntity.badRequest().body(new Message("senha_atual_invalida", "Senha atual incorreta."));
        }
        return ResponseEntity.noContent().build();
    }

    record ChangeRequest(
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String senhaAtual,
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String novaSenha,
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String confirmacaoSenha
    ) {
        @Override public String toString() { return "ChangeRequest"; }
    }

    @ExceptionHandler(RecoveryTransactions.InvalidToken.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Message invalidToken() {
        return new Message("token_invalido", "O link de recuperação é inválido, expirou ou já foi utilizado.");
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    Message invalidRequest() {
        return new Message("recuperacao_invalida", "Informe os dados de recuperação válidos.");
    }

    record ForgotRequest(@NotBlank @Email @Size(max = 255) String email) {
        ForgotRequest {
            email = EmailAddress.normalize(email);
        }
    }

    record ResetRequest(
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Pattern(regexp = "[A-Za-z0-9_-]{43}") String token,
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = PasswordPolicy.MAX_BCRYPT_BYTES) String novaSenha,
            @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = PasswordPolicy.MAX_BCRYPT_BYTES) String confirmacaoSenha
    ) {
        @Override
        public String toString() {
            return "ResetRequest";
        }
    }

    record Message(String codigo, String mensagem) {}
}
