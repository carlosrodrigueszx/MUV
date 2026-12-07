package com.muv.backend.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "motorista")
@Data
public class Motorista {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private String telefone;

    @Column(nullable = false, unique = true)
    private String cnh;

    @Column(name = "categoria_cnh")
    private String categoriaCnh;

    @Column(name = "usuario_id", unique = true)
    private Long usuarioId;

    @Column(name = "cadastrado_por_empresa_id")
    private Long cadastradoPorEmpresaId;

    @Column(name = "cpf_indice", unique = true)
    private String cpfIndice;

    @Column(name = "dados_cifrados")
    private String dadosCifrados;

    @Column(name = "foto")
    private byte[] foto;

    @Column(name = "foto_tipo")
    private String fotoTipo;
}
