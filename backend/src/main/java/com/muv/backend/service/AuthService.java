package com.muv.backend.service;

import com.muv.backend.dto.AuthRequests.CompanyRegistration;
import com.muv.backend.dto.AuthRequests.IndependentActivation;
import com.muv.backend.dto.AuthRequests.IndependentRegistration;
import com.muv.backend.dto.AuthRequests.Registration;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.security.PassengerPrivacy;
import java.security.NoSuchAlgorithmException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.context.annotation.Lazy;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final AuthRepository accounts;
    private final PassengerPrivacy privacy;
    private final PasswordEncoder passwords;
    private final MotoristaAutonomoService motoristaAutonomo;
    @org.springframework.beans.factory.annotation.Value("${muv.registration.experimental:false}")
    private boolean experimentalRegistration;


    public AuthService(AuthRepository accounts, @Lazy PassengerPrivacy privacy, PasswordEncoder passwords,
                       MotoristaAutonomoService motoristaAutonomo) {
        this.accounts = accounts;
        this.privacy = privacy;
        this.passwords = passwords;
        this.motoristaAutonomo = motoristaAutonomo;
    }

    @Transactional
    public void registerCompany(CompanyRegistration request) {
        checkPassword(request.senha(), request.confirmarSenha());
        String cnpj = request.cnpj().replaceAll("[^0-9]", "");
        if (!isValidCnpj(cnpj)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um CNPJ válido.");
        }
        String email = normalizeEmail(request.email());
        if (experimentalRegistration && !email.endsWith(".invalid")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um e-mail com domínio terminado em .invalid.");
        }
        if (accounts.findAccount(email).isPresent() || accounts.hasCompanyDocument(cnpj)) {
            throw duplicateCompany();
        }

        try {
            long id = accounts.insertAccount(request.razaoSocial().trim(), normalizePhone(request.telefone()),
                    email, passwords.encode(request.senha()));
            accounts.insertProvider(id);
            accounts.insertCompany(id, cnpj, request.razaoSocial().trim(), request.nomeFantasia().trim());
        } catch (DuplicateKeyException exception) {
            throw duplicateCompany();
        }
    }

    @Transactional
    public void registerIndependent(IndependentRegistration request) {
        long id = insertPassengerAccount(request.conta());
        try {
            addIndependentProfile(id, request.cnh(), request.categoriaCnh());
        } catch (DuplicateKeyException exception) {
            throw duplicateRegistration();
        }
    }

    @Transactional
    public void activateIndependent(String email, IndependentActivation request) {
        long id = accounts.findAccount(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)).id();
        accounts.lockAccount(id);
        if (!accounts.canActivateIndependent(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Esta conta não pode ativar um novo perfil de prestador autônomo.");
        }
        addIndependentProfile(id, request.cnh(), request.categoriaCnh());
    }

    @Transactional
    public long addIndependentProfile(long id, String license, String category) {
        String encryptedLicense = privacy.encrypt(license + "\n" + category, id);
        accounts.insertProvider(id);
        accounts.insertIndependent(id, encryptedLicense);
        return motoristaAutonomo.criarParaNovoCadastro(id, license, category);
    }

    private long insertPassengerAccount(Registration request) {
        checkPassword(request.senha(), request.confirmarSenha());
        String cpf = request.cpf().replaceAll("[^0-9]", "");
        if (!isValidCpf(cpf)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um CPF válido.");
        }
        String telefone = normalizePhone(request.telefone());
        String email = normalizeEmail(request.email());
        if (experimentalRegistration && !email.endsWith(".invalid")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um e-mail com domínio terminado em .invalid.");
        }
        String index = privacy.cpfIndex(cpf);
        if (accounts.findAccount(email).isPresent() || accounts.hasCpf(cpf, index)) {
            throw duplicateRegistration();
        }

        try {
            long id = accounts.insertAccount(request.nome().trim(), telefone, email,
                    passwords.encode(request.senha()));
            String personalData = cpf + "\n" + request.nascimento() + "\n" + request.genero().trim();
            accounts.insertPassenger(id, index, privacy.encrypt(personalData, id));
            return id;
        } catch (DuplicateKeyException exception) {
            throw duplicateRegistration();
        }
    }

    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String normalizePhone(String phone) {
        String digits = phone.replaceAll("[^0-9]", "");
        if (!digits.matches("(?:55)?[0-9]{10,11}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um telefone com DDD.");
        }
        return digits;
    }

    public static boolean isValidCnpj(String cnpj) {
        if (!cnpj.matches("[0-9]{14}") || cnpj.chars().distinct().count() == 1) return false;
        for (int length = 12; length <= 13; length++) {
            int sum = 0;
            for (int i = 0; i < length; i++) {
                sum += (cnpj.charAt(i) - '0') * (2 + (length - 1 - i) % 8);
            }
            int remainder = sum % 11;
            int digit = remainder < 2 ? 0 : 11 - remainder;
            if (digit != cnpj.charAt(length) - '0') return false;
        }
        return true;
    }

    private static ResponseStatusException duplicateCompany() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma conta com esse e-mail ou CNPJ.");
    }

    public static boolean isValidCpf(String cpf) {
        if (!cpf.matches("[0-9]{11}") || cpf.chars().distinct().count() == 1) return false;
        for (int length = 9; length <= 10; length++) {
            int sum = 0;
            for (int i = 0; i < length; i++) sum += (cpf.charAt(i) - '0') * (length + 1 - i);
            if ((sum * 10 % 11) % 10 != cpf.charAt(length) - '0') return false;
        }
        return true;
    }


    private static void checkPassword(String password, String confirmation) {
        if (!password.equals(confirmation)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "As senhas não coincidem.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A senha excede o limite de 72 bytes.");
        }
    }

    private static ResponseStatusException duplicateRegistration() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Já existe uma conta com esse e-mail ou CPF.");
    }

}
