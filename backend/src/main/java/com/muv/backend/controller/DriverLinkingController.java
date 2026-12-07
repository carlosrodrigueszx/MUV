package com.muv.backend.controller;

import com.muv.backend.dto.MotoristaCadastroRequest;
import com.muv.backend.dto.MotoristaConsultaResponse;
import com.muv.backend.dto.MotoristaEdicaoRequest;
import com.muv.backend.dto.MotoristaVerificacaoRequest;
import com.muv.backend.dto.MotoristaVinculacaoPerfilResponse;
import com.muv.backend.dto.PrestadorConsultaResponse;
import com.muv.backend.service.DriverLinkingService;
import com.muv.backend.service.PrestadorConsultaService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/prestadores")
public class DriverLinkingController {
    private static final Logger log = LoggerFactory.getLogger(DriverLinkingController.class);

    @Autowired
    private DriverLinkingService driverLinkingService;

    @Autowired private com.muv.backend.service.DriverAccountService driverAccounts;

    @Value("${muv.demo.dispensar-verificacao:false}")
    private boolean dispensarVerificacao;

    private final PrestadorConsultaService prestadorConsultaService;

    public DriverLinkingController(PrestadorConsultaService prestadorConsultaService) {
        this.prestadorConsultaService = prestadorConsultaService;
    }

    @CrossOrigin(origins = "*")
    @GetMapping("/consulta")
    public ResponseEntity<List<PrestadorConsultaResponse>> buscarPrestadores(
            @RequestParam(required = false) String modalidade,
            @RequestParam(required = false) String cidade,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) Integer quantidadePassageiros,
            @RequestParam(required = false) Integer municipioCodigo) {
        return ResponseEntity.ok(prestadorConsultaService.buscar(
                modalidade, cidade, estado, tipo, quantidadePassageiros, municipioCodigo));
    }

    @CrossOrigin(origins = "*")
    @GetMapping("/consulta/municipios")
    public List<PrestadorConsultaResponse.Municipio> listarMunicipios() {
        return prestadorConsultaService.listarMunicipios();
    }

    @GetMapping("/consulta/veiculos/{id}/fotos/{posicao}")
    public ResponseEntity<byte[]> buscarFotoVeiculo(@PathVariable long id, @PathVariable int posicao) {
        var foto = prestadorConsultaService.buscarFoto(id, posicao);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(foto.tipo()))
                .body(foto.conteudo());
    }

    @GetMapping("/motoristas/perfil")
    public MotoristaVinculacaoPerfilResponse perfil(Principal principal) {
        return driverLinkingService.perfil(email(principal));
    }

    @GetMapping("/{prestadorId}/motoristas")
    public List<MotoristaConsultaResponse> listarMotoristas(
            @PathVariable Long prestadorId, @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "false") boolean aptos, Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        String query = search.trim().toLowerCase(java.util.Locale.ROOT);
        String document = query.replaceAll("[^0-9]", "");
        return driverLinkingService.listarMotoristasPorPrestador(prestadorId).stream()
                .filter(v -> !aptos || "VERIFICADO".equals(v.getStatusVerificacao())
                        || (dispensarVerificacao && "PENDENTE".equals(v.getStatusVerificacao())))
                .map(driverAccounts::resposta)
                .filter(m -> m.nome().toLowerCase(java.util.Locale.ROOT).contains(query)
                        || m.cnh().contains(query)
                        || (m.cpf() != null && !document.isEmpty()
                            && query.matches("[0-9. -]+") && m.cpf().contains(document)))
                .toList();
    }

    @GetMapping("/{prestadorId}/motoristas/busca")
    public MotoristaConsultaResponse buscarMotorista(@PathVariable Long prestadorId,
            @RequestParam String identifier, Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        return driverAccounts.resposta(driverAccounts.buscar(identifier));
    }

    @PostMapping("/{prestadorId}/motoristas")
    @ResponseStatus(HttpStatus.CREATED)
    public MotoristaConsultaResponse cadastrarMotorista(@PathVariable Long prestadorId,
            @Valid @RequestBody MotoristaCadastroRequest data,
            Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        return driverAccounts.resposta(driverLinkingService.cadastrarEVincularMotorista(prestadorId, data));
    }

    @PostMapping("/{prestadorId}/motoristas/{motoristaId}")
    @ResponseStatus(HttpStatus.CREATED)
    public MotoristaConsultaResponse vincularMotorista(@PathVariable Long prestadorId,
            @PathVariable Long motoristaId, Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        return driverAccounts.resposta(
                driverLinkingService.vincularMotorista(prestadorId, motoristaId));
    }

    @PatchMapping("/{prestadorId}/motoristas/{motoristaId}/verificacao")
    public MotoristaConsultaResponse atualizarVerificacao(@PathVariable Long prestadorId,
            @PathVariable Long motoristaId,
            @Valid @RequestBody MotoristaVerificacaoRequest data,
            Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        return driverAccounts.resposta(driverLinkingService.atualizarVerificacao(
                prestadorId, motoristaId, data.statusVerificacao(), prestadorId));
    }

    @PutMapping("/{prestadorId}/motoristas/{motoristaId}")
    public MotoristaConsultaResponse editarMotorista(@PathVariable Long prestadorId,
            @PathVariable Long motoristaId, @Valid @RequestBody MotoristaEdicaoRequest dados,
            Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        return driverAccounts.resposta(driverLinkingService.editarMotorista(prestadorId, motoristaId, dados));
    }

    @DeleteMapping("/{prestadorId}/motoristas/{motoristaId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerVinculo(@PathVariable Long prestadorId, @PathVariable Long motoristaId, Principal principal) {
        driverLinkingService.autorizar(prestadorId, email(principal));
        driverLinkingService.removerVinculo(prestadorId, motoristaId);
    }

    private static String email(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return principal.getName();
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail rejeitado(ResponseStatusException error) {
        String detail = error.getReason();
        if (error.getStatusCode().is5xxServerError()) {
            log.error("Falha ao processar operacao de motoristas", error);
            detail = "Não foi possível concluir a operação agora. Tente novamente em instantes.";
        }
        return ProblemDetail.forStatusAndDetail(error.getStatusCode(), detail);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail invalido(MethodArgumentNotValidException error) {
        String detail = error.getBindingResult().getFieldErrors().stream()
                .map(field -> orientacaoCampo(field.getField()))
                .distinct().sorted().collect(java.util.stream.Collectors.joining(" "));
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                detail.isBlank() ? "Revise os campos preenchidos e tente novamente." : detail);
    }

    private static String orientacaoCampo(String field) {
        return switch (field) {
            case "nome" -> "Informe o nome completo, com até 255 caracteres.";
            case "telefone" -> "Informe um telefone brasileiro válido, incluindo o DDD.";
            case "cnh" -> "Informe uma CNH com 11 dígitos.";
            case "categoriaCnh" -> "Selecione a categoria de CNH B, AB, D ou AD.";
            case "cpf" -> "Informe um CPF com 11 dígitos.";
            case "nascimento" -> "Informe uma data de nascimento válida e anterior a hoje.";
            case "genero" -> "Selecione uma opção de gênero.";
            case "email" -> "Informe um e-mail válido, com até 255 caracteres.";
            case "senha" -> "Informe uma senha com 8 a 72 caracteres.";
            case "confirmarSenha" -> "Confirme a senha usando até 72 caracteres.";
            case "foto" -> "Selecione uma foto PNG, JPEG ou GIF de até 1 MB.";
            case "statusVerificacao" -> "Selecione uma situação de verificação válida.";
            default -> "Revise os campos preenchidos e tente novamente.";
        };
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail formatoInvalido() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Confira a data de nascimento e o formato dos campos preenchidos, e tente novamente.");
    }

    @ExceptionHandler(IllegalStateException.class)
    public ProblemDetail falhaInesperada(Exception error) {
        log.error("Falha inesperada ao processar operacao de motoristas", error);
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR,
                "Não foi possível concluir a operação agora. Tente novamente em instantes. Se o problema continuar, procure o suporte.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail conflito(DataIntegrityViolationException error) {
        boolean duplicate = false;
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof java.sql.SQLException sql && "23505".equals(sql.getSQLState())) {
                duplicate = true;
                break;
            }
        }
        if (!duplicate) return falhaInesperada(error);
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "Já existe um cadastro com o e-mail, CPF ou CNH informado, ou o motorista já está vinculado. Confira os dados ou utilize Buscar motorista para localizar o cadastro existente.");
    }
}
