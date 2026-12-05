ALTER TABLE passageiro
    DROP CONSTRAINT passageiro_cadastro_rf001_chk;

ALTER TABLE passageiro
    ADD CONSTRAINT passageiro_cadastro_rf001_chk CHECK (
        (perfil_inicial IS NULL
            AND aceite_documentos_em IS NULL
            AND aceite_documentos_versao IS NULL)
        OR (
            perfil_inicial IS NOT NULL
            AND perfil_inicial IN (
                'CLIENTE', 'AUTONOMO',
                'EMPRESA', 'MOTORISTA_VINCULADO'
            )
            AND (
                (aceite_documentos_em IS NULL
                    AND aceite_documentos_versao IS NULL)
                OR (
                    aceite_documentos_em IS NOT NULL
                    AND aceite_documentos_versao IS NOT NULL
                    AND btrim(aceite_documentos_versao) <> ''
                )
            )
        )
    );
