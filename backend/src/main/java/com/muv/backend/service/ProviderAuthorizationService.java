package com.muv.backend.service;

import com.muv.backend.dto.ProviderAuthorizationDtos.*;
import com.muv.backend.repository.ProviderAuthorizationRepository;
import com.muv.backend.repository.ProviderAuthorizationRepository.AccountBase;
import com.muv.backend.security.PassengerPrivacy;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProviderAuthorizationService {
    private final ProviderAuthorizationRepository repository;
    private final PassengerPrivacy privacy;
    private final MotoristaAutonomoService motoristaAutonomo;

    public ProviderAuthorizationService(ProviderAuthorizationRepository repository, PassengerPrivacy privacy,
                                        MotoristaAutonomoService motoristaAutonomo) {
        this.repository = repository;
        this.privacy = privacy;
        this.motoristaAutonomo = motoristaAutonomo;
    }

    @Transactional(readOnly = true)
    public AccountProfiles profiles(long accountId) {
        AccountBase account = account(accountId);
        Provider provider = account.providerType() == null ? null : new Provider(
                account.providerType(), account.razaoSocial(), account.nomeFantasia(),
                mask(account.providerType().equals("EMPRESA") ? account.cnpj() : account.cpf()),
                repository.regions(accountId), repository.authorizations(accountId));
        return new AccountProfiles(account.id(), account.nome(), account.email(), account.cliente(), account.admin(), provider);
    }

    @Transactional
    public AccountProfiles request(long accountId, ProviderRequest request) {
        AccountBase account = account(accountId);
        String type = request.tipo().toUpperCase(Locale.ROOT);
        if (account.providerType() != null && !account.providerType().equals(type)) {
            throw conflict("A conta já possui outro tipo de prestador.");
        }
        if (account.providerType() == null) createProvider(account, request, type);

        List<Region> regions = normalizeRegions(request.regioes());
        List<String> modalities = request.modalidades().stream().map(value -> value.toUpperCase(Locale.ROOT)).distinct().toList();
        for (String modality : modalities) {
            if (repository.hasAuthorization(accountId, modality)) {
                throw conflict("Já existe uma solicitação para " + label(modality) + ".");
            }
        }

        repository.replaceRegions(accountId, regions);
        for (String modality : modalities) {
            long id = repository.insertAuthorization(accountId, modality);
            repository.insertHistory(id, accountId, modality, null, "PENDENTE", null, accountId);
        }
        return profiles(accountId);
    }

    @Transactional
    public AccountProfiles updateRegions(long accountId, List<Region> regions) {
        AccountBase account = account(accountId);
        if (account.providerType() == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil de prestador não encontrado.");
        repository.replaceRegions(accountId, normalizeRegions(regions));
        return profiles(accountId);
    }

    @Transactional(readOnly = true)
    public Page<AdminItem> adminList(String term, String modality, String status, int page, int size) {
        String normalizedModality = enumFilter(modality, "PESSOA", "ENCOMENDA");
        String normalizedStatus = enumFilter(status, "PENDENTE", "APROVADO", "REJEITADO");
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        String trimmed = term == null ? "" : term.trim();
        String digits = trimmed.replaceAll("[^0-9]", "");
        String index = digits.length() == 11 ? privacy.cpfIndex(digits) : "";
        List<AdminItem> items = repository.adminList(trimmed, index, normalizedModality, normalizedStatus,
                safeSize, safePage * safeSize);
        long total = repository.adminCount(trimmed, index, normalizedModality, normalizedStatus);
        return new Page<>(items, safePage, safeSize, total);
    }

    @Transactional(readOnly = true)
    public AdminDetail detail(long authorizationId) {
        AdminItem item = repository.adminItem(authorizationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitação não encontrada."));
        return new AdminDetail(item, repository.history(authorizationId));
    }

    @Transactional
    public AdminDetail decide(long authorizationId, long adminId, DecisionRequest request) {
        String justification = request.justificativa().trim();
        AdminItem current = repository.adminItem(authorizationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitação não encontrada."));
        if (!current.situacao().equals("PENDENTE")) throw conflict("A solicitação já foi decidida.");
        if (!repository.decide(authorizationId, adminId, request.decisao(), justification)) {
            throw conflict("A solicitação foi decidida por outro administrador.");
        }
        repository.insertHistory(authorizationId, current.prestadorId(), current.modalidade(),
                "PENDENTE", request.decisao(), justification, adminId);
        return detail(authorizationId);
    }

    private void createProvider(AccountBase account, ProviderRequest request, String type) {
        if (type.equals("AUTONOMO")) {
            String cpf = digits(required(request.cpf(), "Informe o CPF."));
            if (!AuthService.isValidCpf(cpf) || !repository.passengerOwnsCpf(account.id(), cpf, privacy.cpfIndex(cpf))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O CPF deve corresponder à conta autenticada.");
            }
            String cnh = required(request.cnh(), "Informe a CNH.");
            String category = required(request.categoriaCnh(), "Informe a categoria da CNH.");
            repository.insertProvider(account.id());
            repository.insertIndependent(account.id(), privacy.encrypt(cnh + "\n" + category, account.id()));
            motoristaAutonomo.criarParaNovoCadastro(account.id(), cnh, category);
            return;
        }
        String cnpj = digits(required(request.cnpj(), "Informe o CNPJ."));
        if (!AuthService.isValidCnpj(cnpj)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um CNPJ válido.");
        if (repository.companyDocumentExists(cnpj)) throw conflict("Já existe uma empresa com esse CNPJ.");
        String legal = required(request.razaoSocial(), "Informe a razão social.");
        String trade = required(request.nomeFantasia(), "Informe o nome fantasia.");
        repository.insertProvider(account.id());
        repository.insertCompany(account.id(), cnpj, legal, trade);
    }

    private AccountBase account(long id) {
        return repository.account(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private static List<Region> normalizeRegions(List<Region> input) {
        Map<String, Region> unique = new LinkedHashMap<>();
        for (Region region : input) {
            String city = region.cidade().trim().replaceAll("\\s+", " ");
            String state = region.estado().trim().toUpperCase(Locale.ROOT);
            if (city.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe a cidade.");
            unique.put((city + "|" + state).toLowerCase(Locale.ROOT), new Region(city, state));
        }
        if (unique.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe ao menos uma região.");
        return new ArrayList<>(unique.values());
    }

    private static String enumFilter(String value, String... allowed) {
        if (value == null || value.isBlank()) return "";
        String normalized = value.trim().toUpperCase(Locale.ROOT);
        for (String candidate : allowed) if (candidate.equals(normalized)) return normalized;
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Filtro inválido.");
    }

    private static String required(String value, String message) {
        if (value == null || value.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        return value.trim();
    }
    private static String digits(String value) { return value.replaceAll("[^0-9]", ""); }
    private static String label(String modality) { return modality.equals("PESSOA") ? "pessoas" : "encomendas"; }
    private static ResponseStatusException conflict(String message) { return new ResponseStatusException(HttpStatus.CONFLICT, message); }
    private static String mask(String value) {
        if (value == null) return "Documento protegido";
        String digits = digits(value);
        if (digits.length() == 14) return "**.***.***/****-" + digits.substring(12);
        if (digits.length() == 11) return "***.***.***-" + digits.substring(9);
        return "Documento protegido";
    }
}
