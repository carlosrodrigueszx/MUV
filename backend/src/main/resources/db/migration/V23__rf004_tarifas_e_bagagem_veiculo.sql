ALTER TABLE veiculo ADD COLUMN bagagem VARCHAR(255);
ALTER TABLE veiculo ADD COLUMN valor_minimo_viagem NUMERIC(13, 2);

ALTER TABLE veiculo DROP CONSTRAINT IF EXISTS ck_veiculo_tipo_combustivel;
ALTER TABLE veiculo
    ADD CONSTRAINT ck_veiculo_tipo_combustivel
        CHECK (tipo_combustivel IN ('flex', 'gasolina', 'etanol', 'diesel', 'hybrid', 'electric', 'gnv'));
