ALTER TABLE usuario ADD COLUMN credential_version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE passageiro
    ADD COLUMN perfil_inicial VARCHAR(24),
    ADD COLUMN aceite_documentos_em TIMESTAMP WITH TIME ZONE,
    ADD COLUMN aceite_documentos_versao VARCHAR(64),
    ADD CONSTRAINT passageiro_cadastro_rf001_chk CHECK (
        (perfil_inicial IS NULL AND aceite_documentos_em IS NULL AND aceite_documentos_versao IS NULL)
        OR (perfil_inicial IS NOT NULL
            AND perfil_inicial IN ('CLIENTE','AUTONOMO','EMPRESA','MOTORISTA_VINCULADO')
            AND aceite_documentos_em IS NOT NULL
            AND aceite_documentos_versao IS NOT NULL
            AND btrim(aceite_documentos_versao) <> '')
    );
