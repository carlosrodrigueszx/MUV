package com.muv.backend.controller;

import com.muv.backend.service.AdminConsultationService;
import com.muv.backend.service.AdminConsultationService.*;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/consulta")
public class AdminConsultationController {
    private final AdminConsultationService service;

    public AdminConsultationController(AdminConsultationService service) { this.service = service; }

    @GetMapping("/visao-geral")
    public Overview overview() { return service.overview(); }

    @GetMapping("/usuarios")
    public Page<User> users(@RequestParam(defaultValue = "") String termo,
                            @RequestParam(defaultValue = "") String perfil,
                            @RequestParam(defaultValue = "0") int pagina,
                            @RequestParam(defaultValue = "20") int tamanho) {
        return service.users(termo, perfil, pagina, tamanho);
    }

    @GetMapping("/usuarios/{id}")
    public UserDetail user(@PathVariable long id) { return service.user(id); }

    @GetMapping("/fretes/{grupo}")
    public Page<Freight> freights(@PathVariable String grupo, @RequestParam(required = false) Long id,
                                 @RequestParam(defaultValue = "") String modalidade,
                                 @RequestParam(defaultValue = "") String situacao,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
                                 @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
                                 @RequestParam(defaultValue = "0") int pagina,
                                 @RequestParam(defaultValue = "20") int tamanho) {
        boolean history = history(grupo);
        if (!history && (inicio != null || fim != null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use o filtro de período no histórico.");
        }
        return service.freights(history, id, modalidade, situacao, inicio, fim, pagina, tamanho);
    }

    @GetMapping("/fretes/{grupo}/{id}")
    public FreightDetail freight(@PathVariable String grupo, @PathVariable long id,
                                 @RequestParam(defaultValue = "0") int pagina,
                                 @RequestParam(defaultValue = "20") int tamanho) {
        return service.freight(history(grupo), id, pagina, tamanho);
    }

    private static boolean history(String group) {
        return switch (group) {
            case "historico" -> true;
            case "ativos" -> false;
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Módulo de fretes não encontrado.");
        };
    }
}
