package com.muv.backend.registration;

import java.util.Map;
import java.util.TreeMap;
import tools.jackson.core.JacksonException;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = RegistrationController.class)
public class RegistrationErrors {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse invalidFields(MethodArgumentNotValidException error) {
        Map<String, String> fields = new TreeMap<>();
        error.getBindingResult().getFieldErrors().forEach(field ->
                fields.put(field.getField(), switch (field.getField()) {
                    case "genero" -> "Selecione um gênero.";
                    case "dataNascimento" -> "Informe sua data de nascimento.";
                    default -> "Valor ausente ou inválido";
                }));
        return new ErrorResponse("cadastro_invalido", fields);
    }

    @ExceptionHandler(RegistrationValidation.Invalid.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse invalidValue(RegistrationValidation.Invalid error) {
        return new ErrorResponse("cadastro_invalido", Map.of(error.field(), error.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse invalidBody(HttpMessageNotReadableException error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof JacksonException json) {
                for (var reference : json.getPath()) {
                    String field = reference.getPropertyName();
                    if ("genero".equals(field)) {
                        return new ErrorResponse("cadastro_invalido", Map.of("genero", "Selecione um gênero válido."));
                    }
                    if ("dataNascimento".equals(field)) {
                        return new ErrorResponse("cadastro_invalido",
                                Map.of("dataNascimento", "Informe uma data de nascimento válida."));
                    }
                }
            }
        }
        return new ErrorResponse("cadastro_invalido", Map.of("corpo", "JSON inválido ou campo não aceito"));
    }

    @ExceptionHandler(RegistrationService.DuplicateEmail.class)
    ResponseEntity<ErrorResponse> duplicateEmail() {
        return conflict("email", "E-mail já cadastrado");
    }

    @ExceptionHandler(RegistrationService.DuplicateCpf.class)
    ResponseEntity<ErrorResponse> duplicateCpf() {
        return conflict("cpf", "CPF já cadastrado");
    }

    @ExceptionHandler(ProfessionalRegistrationService.DuplicateDocument.class)
    ResponseEntity<ErrorResponse> duplicateProfessionalDocument(ProfessionalRegistrationService.DuplicateDocument error) {
        return conflict(error.field, error.getMessage());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErrorResponse> integrityViolation(DataIntegrityViolationException error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof ConstraintViolationException violation && "23505".equals(violation.getSQLState())) {
                String constraint = violation.getConstraintName();
                if ("usuario_email_key".equals(constraint) || "usuario_email_normalizado_uq".equals(constraint)) {
                    return conflict("email", "E-mail já cadastrado");
                }
                if ("passageiro_cpf_key".equals(constraint) || "passageiro_cpf_indice_key".equals(constraint)) {
                    return conflict("cpf", "CPF já cadastrado");
                }
            }
        }
        return ResponseEntity.internalServerError().body(new ErrorResponse("falha_no_cadastro", Map.of()));
    }

    private ResponseEntity<ErrorResponse> conflict(String field, String message) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("cadastro_duplicado", Map.of(field, message)));
    }

    record ErrorResponse(String codigo, Map<String, String> campos) {
    }
}
