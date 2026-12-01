package com.muv.backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;

import java.time.Instant;

@Entity
@Table(name = "passageiro")
@Getter
public class Passageiro {
    @Id
    private Long id;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id")
    private Usuario usuario;

    @Column(unique = true, length = 14)
    private String cpf;

    @Column(name = "cpf_indice", length = 64)
    private String cpfIndice;

    @Column(name = "dados_cifrados", columnDefinition = "text")
    private String dadosCifrados;

    @Enumerated(EnumType.STRING)
    @Column(name = "perfil_inicial", length = 24)
    private PerfilInicial perfilInicial;

    @Column(name = "aceite_documentos_em")
    private Instant aceiteDocumentosEm;

    @Column(name = "aceite_documentos_versao", length = 64)
    private String aceiteDocumentosVersao;

    protected Passageiro() {
    }

    public Passageiro(Usuario usuario, String cpf, PerfilInicial perfilInicial, Instant aceiteDocumentosEm,
                      String aceiteDocumentosVersao) {
        this.usuario = usuario;
        this.cpf = cpf;
        this.perfilInicial = perfilInicial;
        this.aceiteDocumentosEm = aceiteDocumentosEm;
        this.aceiteDocumentosVersao = aceiteDocumentosVersao;
    }

    public static Passageiro protegido(Usuario usuario, String indice, String dadosCifrados,
                                       PerfilInicial perfil, Instant aceite, String versao) {
        var passageiro = new Passageiro(usuario, null, perfil, aceite, versao);
        passageiro.cpfIndice = indice;
        passageiro.dadosCifrados = dadosCifrados;
        return passageiro;
    }
}
