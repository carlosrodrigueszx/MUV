package com.muv.backend.registration;

import com.muv.backend.model.Passageiro;
import com.muv.backend.model.Usuario;
import com.muv.backend.repository.PassageiroRepository;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.security.PassengerPrivacy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.muv.backend.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class RegistrationService {
    private static final String VERSAO_EXPERIMENTAL = "MUV-ACADEMICO-P012-V1";
    private final UsuarioRepository usuarios;
    private final PassageiroRepository passageiros;
    private final PasswordEncoder passwords;
    private final RegistrationAgePolicy ages;
    private final AuthRepository accounts;
    private final PassengerPrivacy privacy;
    private final ProfessionalRegistrationService professional;
    private final boolean experimental;
    private final String termsVersion;
    private final String termsUrl;

    public RegistrationService(UsuarioRepository usuarios, PassageiroRepository passageiros, PasswordEncoder passwords, RegistrationAgePolicy ages, AuthRepository accounts,
                               @org.springframework.context.annotation.Lazy PassengerPrivacy privacy, ProfessionalRegistrationService professional,
                               @Value("${muv.registration.experimental:false}") boolean experimental,
                               @Value("${muv.registration.terms-version:}") String termsVersion,
                               @Value("${muv.registration.terms-url:}") String termsUrl) {
        this.usuarios = usuarios;
        this.passageiros = passageiros;
        this.passwords = passwords;
        this.ages = ages;
        this.accounts = accounts;
        this.privacy = privacy;
        this.professional = professional;
        this.experimental = experimental;
        this.termsVersion = termsVersion.strip();
        this.termsUrl = termsUrl.strip();
    }

    public record Terms(boolean experimental, boolean disponivel, String versao, String url) {}

    Terms terms() {
        boolean valid = false;
        try {
            var uri = java.net.URI.create(termsUrl);
            valid = "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                    && uri.getUserInfo() == null && uri.getFragment() == null
                    && !termsVersion.isBlank() && termsVersion.length() <= 64;
        } catch (IllegalArgumentException ignored) {
            // Cadastro oficial permanece indisponível até haver configuração válida.
        }
        return experimental ? new Terms(true, true, VERSAO_EXPERIMENTAL, "")
                : new Terms(false, valid, termsVersion, valid ? termsUrl : "");
    }

    @Transactional
    public RegistrationResponse register(RegistrationRequest request) {
        Terms documents = terms();
        if (!documents.disponivel()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Documentos de cadastro indisponíveis.");
        }
        if (request.perfilInicial() == null) {
            throw new RegistrationValidation.Invalid("perfilInicial", "Selecione um perfil inicial.");
        }
        if ((!experimental || request.versaoTermos() != null) && !documents.versao().equals(request.versaoTermos())) {
            throw new RegistrationValidation.Invalid("aceiteTermos", experimental ? "Confira seus dados e confirme novamente."
                    : "Confira a versão atual dos documentos e confirme o aceite.");
        }
        if (!Boolean.TRUE.equals(request.aceiteTermos())) {
            throw new RegistrationValidation.Invalid("aceiteTermos", experimental ? "Confirme que os dados informados estão corretos."
                    : "Confirme o aceite dos documentos de cadastro.");
        }
        if (experimental && (request.email() == null || !request.email().endsWith(".invalid"))) {
            throw new RegistrationValidation.Invalid("email", "Informe um e-mail com domínio terminado em .invalid.");
        }
        if (request.genero() == null) {
            throw new RegistrationValidation.Invalid("genero", "Selecione um gênero.");
        }
        ages.validate(request.dataNascimento());
        String cpf = RegistrationValidation.cpf(request.cpf());
        String telefone = RegistrationValidation.phone(request.telefone());
        RegistrationValidation.password(request.senha(), request.confirmacaoSenha());

        professional.validate(request, experimental);

        if (usuarios.findIdByNormalizedEmail(request.email()).isPresent()) throw new DuplicateEmail();
        String cpfIndice = privacy.cpfIndex(cpf);
        if (accounts.hasCpf(cpf, cpfIndice)) throw new DuplicateCpf();

        var usuario = new Usuario();
        usuario.setNome(request.nome());
        usuario.setTelefone(telefone);
        usuario.setEmail(request.email());
        usuario.setSenha(passwords.encode(request.senha()));
        usuario.setAdmin(false);
        usuarios.save(usuario);
        String dados = cpf + "\n" + request.dataNascimento() + "\n" + request.genero().name();
        passageiros.saveAndFlush(Passageiro.protegido(usuario, cpfIndice,
                privacy.encrypt(dados, usuario.getId()), request.perfilInicial(), Instant.now(), documents.versao()));
        if (!experimental) accounts.recordTermsAcceptance(usuario.getId());
        professional.persist(request, usuario, telefone);

        return new RegistrationResponse(usuario.getId(), usuario.getNome(), usuario.getEmail(), request.perfilInicial());
    }
    static final class DuplicateEmail extends RuntimeException {}

    static final class DuplicateCpf extends RuntimeException {}
}
