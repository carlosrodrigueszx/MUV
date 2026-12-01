package com.muv.backend.registration;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.muv.backend.auth.PasswordPolicy;
import com.muv.backend.model.Usuario;
import com.muv.backend.repository.UsuarioRepository;
import com.muv.backend.security.DriverPersonalData;
import com.muv.backend.security.PassengerPrivacy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AccountMaintenance {
    private final UsuarioRepository users;
    private final JdbcClient db;
    private final PassengerPrivacy privacy;
    private final DriverPersonalData driverPrivacy;
    private final PasswordEncoder passwords;
    private final ProfessionalRegistrationService professional;
    private final boolean experimental;

    AccountMaintenance(UsuarioRepository users, JdbcClient db, PassengerPrivacy privacy,
                       @Lazy DriverPersonalData driverPrivacy, PasswordEncoder passwords,
                       ProfessionalRegistrationService professional,
                       @Value("${muv.registration.experimental:false}") boolean experimental) {
        this.users = users;
        this.db = db;
        this.privacy = privacy;
        this.driverPrivacy = driverPrivacy;
        this.passwords = passwords;
        this.professional = professional;
        this.experimental = experimental;
    }

    record Details(String nome, String email, String telefone, String cpf, String perfilInicial,
                   LocalDateTime criadoEm, boolean motorista) {}

    record Personal(@NotBlank @Size(max = 255) String nome,
                    @NotBlank @Size(max = 20) @Pattern(regexp = "[+0-9() -]+") String telefone) {}

    record Professional(com.muv.backend.model.PerfilInicial perfil, @NotNull @Valid ProfessionalRegistration dadosProfissionais,
                        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String senhaAtual) {
        @Override public String toString() { return "ProfessionalUpdate"; }
    }

    @Transactional(readOnly = true)
    public Details details(String email) {
        Usuario user = users.findByNormalizedEmail(email).orElseThrow(AccountMaintenance::unauthorized);
        return db.sql("""
                SELECT p.cpf, p.dados_cifrados, p.perfil_inicial, m.id AS motorista_id,
                       m.dados_cifrados AS motorista_dados
                FROM usuario u LEFT JOIN passageiro p ON p.id = u.id
                LEFT JOIN motorista m ON m.usuario_id = u.id WHERE u.id = :id
                """).param("id", user.getId()).query((rs, row) -> {
            String cpf = rs.getString("cpf");
            String encrypted = rs.getString("dados_cifrados");
            String driverEncrypted = rs.getString("motorista_dados");
            if (encrypted != null) cpf = privacy.decrypt(encrypted, user.getId()).split("\\n", 2)[0];
            else if (cpf == null && driverEncrypted != null) {
                cpf = driverPrivacy.decrypt(driverEncrypted, user.getId()).split("\\n", 2)[0];
            }
            return new Details(user.getNome(), user.getEmail(), user.getTelefone(), cpf,
                    rs.getString("perfil_inicial"), user.getCriadoEm(), rs.getObject("motorista_id") != null);
        }).single();
    }

    @Transactional
    public void updatePersonal(String email, Personal form) {
        Usuario user = lock(email);
        user.setNome(form.nome().strip());
        user.setTelefone(RegistrationValidation.phone(form.telefone().strip()));
        db.sql("UPDATE motorista SET nome = :nome, telefone = :telefone WHERE usuario_id = :id")
                .param("nome", user.getNome()).param("telefone", user.getTelefone()).param("id", user.getId()).update();
    }

    @Transactional
    public void updateProfessional(String email, Professional form) {
        Usuario user = verified(email, form.senhaAtual());
        professional.update(user, form.dadosProfissionais(), experimental);
    }

    @Transactional
    public void addProfessional(String email, Professional form) {
        if (form.perfil() == null) throw new RegistrationValidation.Invalid("perfil", "Selecione um perfil.");
        Usuario user = verified(email, form.senhaAtual());
        professional.add(user, form.perfil(), form.dadosProfissionais(), experimental);
    }

    private Usuario verified(String email, String senha) {
        Usuario user = lock(email);
        if (!PasswordPolicy.fitsBcrypt(senha) || !passwords.matches(senha, user.getSenha())) {
            throw new RegistrationValidation.Invalid("senhaAtual", "Senha atual incorreta.");
        }
        return user;
    }

    private Usuario lock(String email) {
        return users.findIdByNormalizedEmail(email).flatMap(users::lockId).flatMap(users::findById)
                .orElseThrow(AccountMaintenance::unauthorized);
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }
}
