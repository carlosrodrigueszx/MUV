ALTER TABLE veiculo
    ADD COLUMN consumo_medio_km_kwh NUMERIC(10, 2),
    DROP CONSTRAINT ck_veiculo_tipo_combustivel,
    ADD CONSTRAINT ck_veiculo_tipo_combustivel
        CHECK (tipo_combustivel IN ('gasolina', 'diesel', 'eletrico')),
    ADD CONSTRAINT ck_veiculo_consumo_eletrico
        CHECK (
            (tipo_combustivel IS NOT DISTINCT FROM 'eletrico' AND consumo_medio_km_kwh IS NOT NULL
                AND consumo_medio_km_kwh > 0 AND consumo_medio_km_litro IS NULL)
            OR (tipo_combustivel IS DISTINCT FROM 'eletrico' AND consumo_medio_km_kwh IS NULL)
        );

CREATE TABLE veiculo_foto_adicional (
    id_veiculo BIGINT NOT NULL REFERENCES veiculo(id) ON DELETE CASCADE,
    posicao SMALLINT NOT NULL CHECK (posicao BETWEEN 2 AND 8),
    foto BYTEA NOT NULL,
    foto_tipo VARCHAR(32) NOT NULL,
    PRIMARY KEY (id_veiculo, posicao)
);
