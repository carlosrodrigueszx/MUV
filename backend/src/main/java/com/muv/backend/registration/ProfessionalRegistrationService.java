package com.muv.backend.registration;

import com.muv.backend.auth.EmailAddress;
import com.muv.backend.model.PerfilInicial;
import com.muv.backend.model.Usuario;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.repository.MotoristaAutonomoRepository;
import com.muv.backend.security.PassengerPrivacy;
import com.muv.backend.service.AuthService;
import java.time.Clock;
import java.time.LocalDate;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@Service
class ProfessionalRegistrationService {
    private final AuthRepository accounts;
    private final AuthService auth;
    private final MotoristaAutonomoRepository drivers;
    private final JdbcClient db;
    private final ObjectMapper json;
    private final PassengerPrivacy privacy;
    private final Clock clock;

    ProfessionalRegistrationService(AuthRepository accounts, AuthService auth, MotoristaAutonomoRepository drivers,
                                    JdbcClient db, ObjectMapper json, PassengerPrivacy privacy, Clock clock) {
        this.accounts = accounts;
        this.auth = auth;
        this.drivers = drivers;
        this.db = db;
        this.json = json;
        this.privacy = privacy;
        this.clock = clock;
    }

    void validate(RegistrationRequest request, boolean experimental) {
        validate(request.perfilInicial(), request.dadosProfissionais(), experimental);
    }

    private void validate(PerfilInicial profile, ProfessionalRegistration data, boolean experimental) {
        if (profile == PerfilInicial.CLIENTE) {
            if (data != null) throw invalid("", "O perfil cliente não aceita dados profissionais.");
            return;
        }
        if (data == null || (profile == PerfilInicial.EMPRESA
                ? data.empresa() == null || data.habilitacao() != null
                : data.habilitacao() == null || data.empresa() != null)) {
            throw invalid("", "Preencha os dados profissionais do perfil selecionado.");
        }
        if (profile == PerfilInicial.MOTORISTA_VINCULADO && data.modalidades() != null && !data.modalidades().isEmpty()) {
            throw invalid(".modalidades", "As modalidades são definidas pelo prestador.");
        }
        if (data.habilitacao() != null && data.habilitacao().validade().isBefore(LocalDate.now(clock))) {
            throw invalid(".habilitacao.validade", "Informe uma habilitação dentro da validade.");
        }
        var company = data.empresa();
        if (company != null) {
            if (!AuthService.isValidCnpj(digits(company.cnpj()))) {
                throw invalid(".empresa.cnpj", "Informe um CNPJ válido.");
            }
            try {
                RegistrationValidation.phone(company.telefone());
            } catch (RegistrationValidation.Invalid invalid) {
                throw invalid(".empresa.telefone", invalid.getMessage());
            }
            if (experimental && !EmailAddress.normalize(company.email()).endsWith(".invalid")) {
                throw invalid(".empresa.email", "Informe um e-mail com domínio terminado em .invalid.");
            }
        }
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public ProfessionalRegistration readOwnData(String email) {
        long id = accounts.findAccount(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).id();
        return db.sql("""
                SELECT dados_profissionais_cifrados FROM passageiro
                WHERE id = :id AND dados_profissionais_cifrados IS NOT NULL
                """).param("id", id).query(String.class).optional()
                .map(ciphertext -> json.readValue(privacy.decrypt(ciphertext, id), ProfessionalRegistration.class))
                .orElse(null);
    }

    void update(Usuario user, ProfessionalRegistration data, boolean experimental) {
        long id = user.getId();
        var current = readOwnData(user.getEmail());
        if (current == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "O cadastro profissional precisa ser completado.");
        }
        var profiles = accounts.profiles(id);
        if (data.empresa() != null && current.empresa() != null && profiles.empresa()) {
            validate(PerfilInicial.EMPRESA, data, experimental);
            var company = data.empresa();
            if (!digits(current.empresa().cnpj()).equals(digits(company.cnpj()))) {
                throw invalid(".empresa.cnpj", "O CNPJ vinculado à empresa não pode ser alterado.");
            }
            db.sql("UPDATE prestador_empresa SET razao_social = :razao, nome_fantasia = :fantasia WHERE id = :id")
                    .param("razao", company.razaoSocial().strip())
                    .param("fantasia", company.nomeFantasia() == null ? "" : company.nomeFantasia().strip())
                    .param("id", id).update();
        } else if (data.habilitacao() != null && current.habilitacao() != null && profiles.motorista()) {
            validate(profiles.prestador() && !profiles.empresa() ? PerfilInicial.AUTONOMO
                    : PerfilInicial.MOTORISTA_VINCULADO, data, experimental);
            if (!current.habilitacao().cnh().equals(data.habilitacao().cnh())
                    || !current.habilitacao().categoria().equals(data.habilitacao().categoria())) {
                throw invalid(".habilitacao.cnh", "O número e a categoria da CNH vinculada não podem ser alterados aqui.");
            }
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        saveDetails(id, merge(current, data));
    }

    void add(Usuario user, PerfilInicial profile, ProfessionalRegistration data, boolean experimental) {
        var currentProfiles = accounts.profiles(user.getId());
        if (!currentProfiles.passageiro() || switch (profile) {
            case CLIENTE -> true;
            case MOTORISTA_VINCULADO -> currentProfiles.motorista();
            case EMPRESA, AUTONOMO -> currentProfiles.prestador();
        }) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este perfil não pode ser adicionado à conta.");
        }
        validate(profile, data, experimental);
        if (profile == PerfilInicial.AUTONOMO && currentProfiles.motorista()) {
            boolean sameLicense = db.sql("""
                    SELECT EXISTS (SELECT 1 FROM motorista WHERE usuario_id = :id
                        AND cnh = :cnh AND categoria_cnh = :categoria)
                    """).param("id", user.getId()).param("cnh", data.habilitacao().cnh())
                    .param("categoria", data.habilitacao().categoria()).query(Boolean.class).single();
            if (!sameLicense) throw invalid(".habilitacao.cnh", "Use a habilitação vinculada à sua conta.");
        }
        var existing = readOwnData(user.getEmail());
        persistProfile(profile, data, user, user.getTelefone());
        saveDetails(user.getId(), merge(existing, data));
    }

    private static ProfessionalRegistration merge(ProfessionalRegistration existing, ProfessionalRegistration update) {
        if (existing == null) return update;
        return new ProfessionalRegistration(
                update.habilitacao() == null ? existing.habilitacao() : update.habilitacao(),
                update.empresa() == null ? existing.empresa() : update.empresa(),
                update.empresa() == null && existing.empresa() != null ? existing.modalidades() : update.modalidades());
    }

    void persist(RegistrationRequest request, Usuario usuario, String telefone) {
        var data = request.dadosProfissionais();
        if (data == null) return;
        persistProfile(request.perfilInicial(), data, usuario, telefone);
        saveDetails(usuario.getId(), data);
    }

    private void persistProfile(PerfilInicial profile, ProfessionalRegistration data, Usuario usuario, String telefone) {
        long id = usuario.getId();
        var license = data.habilitacao();
        switch (profile) {
            case AUTONOMO -> {
                try {
                    auth.addIndependentProfile(id, license.cnh(), license.categoria());
                } catch (ResponseStatusException ex) {
                    if (ex.getStatusCode() != HttpStatus.CONFLICT) throw ex;
                    throw new DuplicateDocument(".habilitacao.cnh", "CNH já cadastrada.");
                }
            }
            case EMPRESA -> {
                var company = data.empresa();
                var cnpj = digits(company.cnpj());
                if (accounts.hasCompanyDocument(cnpj)) {
                    throw new DuplicateDocument(".empresa.cnpj", "CNPJ já cadastrado.");
                }
                accounts.insertProvider(id);
                try {
                    accounts.insertCompany(id, cnpj, company.razaoSocial().strip(),
                            company.nomeFantasia() == null ? "" : company.nomeFantasia().strip());
                } catch (DuplicateKeyException ex) {
                    throw new DuplicateDocument(".empresa.cnpj", "CNPJ já cadastrado.");
                }
            }
            case MOTORISTA_VINCULADO -> {
                try {
                    drivers.inserirMotorista(id, usuario.getNome(), telefone, license.cnh(), license.categoria());
                } catch (DuplicateKeyException ex) {
                    throw new DuplicateDocument(".habilitacao.cnh", "CNH já cadastrada.");
                }
            }
            case CLIENTE -> throw new IllegalStateException("Cadastro profissional incompatível");
        }
    }

    private void saveDetails(long id, ProfessionalRegistration data) {
        db.sql("UPDATE passageiro SET dados_profissionais_cifrados = :dados WHERE id = :id")
                .param("dados", privacy.encrypt(json.writeValueAsString(data), id))
                .param("id", id).update();
    }

    private static String digits(String value) {
        return value.replaceAll("[^0-9]", "");
    }

    private static RegistrationValidation.Invalid invalid(String field, String message) {
        return new RegistrationValidation.Invalid("dadosProfissionais" + field, message);
    }

    static final class DuplicateDocument extends RuntimeException {
        final String field;

        DuplicateDocument(String field, String message) {
            super(message);
            this.field = "dadosProfissionais" + field;
        }
    }
}
