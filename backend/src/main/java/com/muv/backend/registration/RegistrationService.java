package com.muv.backend.registration;

import com.muv.backend.model.Passageiro;
import com.muv.backend.model.Usuario;
import com.muv.backend.repository.PassageiroRepository;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.security.PassengerPrivacy;
import com.muv.backend.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Service
public class RegistrationService {
    private final UsuarioRepository usuarios;
    private final PassageiroRepository passageiros;
    private final PasswordEncoder passwords;
    private final RegistrationAgePolicy ages;
    private final AuthRepository accounts;
    private final PassengerPrivacy privacy;
    private final ProfessionalRegistrationService professional;

    public RegistrationService(UsuarioRepository usuarios, PassageiroRepository passageiros, PasswordEncoder passwords, RegistrationAgePolicy ages, AuthRepository accounts,
                               @org.springframework.context.annotation.Lazy PassengerPrivacy privacy, ProfessionalRegistrationService professional) {
        this.usuarios = usuarios;
        this.passageiros = passageiros;
        this.passwords = passwords;
        this.ages = ages;
        this.accounts = accounts;
        this.privacy = privacy;
        this.professional = professional;
    }

    @Transactional
    public RegistrationResponse register(RegistrationRequest request) {
        if (request.perfilInicial() == null) {
            throw new RegistrationValidation.Invalid("perfilInicial", "Selecione um perfil inicial.");
        }
        if (request.genero() == null) {
            throw new RegistrationValidation.Invalid("genero", "Selecione um gênero.");
        }
        ages.validate(request.dataNascimento());
        String cpf = RegistrationValidation.cpf(request.cpf());
        String telefone = RegistrationValidation.phone(request.telefone());
        RegistrationValidation.password(request.senha(), request.confirmacaoSenha());

        professional.validate(request);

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
                privacy.encrypt(dados, usuario.getId()), request.perfilInicial(), null, null));
        professional.persist(request, usuario, telefone);

        return new RegistrationResponse(usuario.getId(), usuario.getNome(), usuario.getEmail(), request.perfilInicial());
    }
    static final class DuplicateEmail extends RuntimeException {}

    static final class DuplicateCpf extends RuntimeException {}
}
