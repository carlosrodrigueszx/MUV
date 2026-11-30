ALTER TABLE veiculo
    ADD COLUMN tipo_combustivel VARCHAR(8),
    ADD CONSTRAINT ck_veiculo_tipo_combustivel
        CHECK (tipo_combustivel IN ('gasolina', 'diesel'));
