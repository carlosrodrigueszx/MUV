ALTER TABLE motorista
    ADD COLUMN cadastrado_por_empresa_id BIGINT REFERENCES prestador_empresa(id);
