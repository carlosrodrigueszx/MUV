package com.muv.backend.execucao;

import com.muv.backend.execucao.FretesOperacionaisService.Contexto;
import com.muv.backend.execucao.FretesOperacionaisService.Situacao;
import com.muv.backend.repository.AuthRepository;
import java.security.Principal;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class FretesOperacionaisController {
    private final AuthRepository contas;
    private final FretesOperacionaisService fretes;

    FretesOperacionaisController(AuthRepository contas, FretesOperacionaisService fretes) {
        this.contas = contas;
        this.fretes = fretes;
    }

    @GetMapping("/api/fretes/operacionais")
    public ResponseEntity<PaginaFretesOperacionais> listar(
            Principal principal, @RequestParam Contexto contexto,
            @RequestParam(required = false) String situacao, @RequestParam(required = false) String cursor,
            @RequestParam(required = false) String tamanho) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        var conta = contas.findAccount(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(fretes.listar(conta.id(), contexto, Situacao.opcional(situacao), cursor,
                        tamanho(tamanho)));
    }
    private static int tamanho(String valor) {
        if (valor == null) return 20;
        try {
            return Integer.parseInt(valor);
        } catch (NumberFormatException erro) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tamanho deve ser um inteiro entre 1 e 100.");
        }
    }
}
