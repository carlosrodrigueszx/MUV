ALTER TABLE veiculo
    ADD COLUMN comodidades TEXT[] NOT NULL DEFAULT '{}',
    ADD CONSTRAINT ck_veiculo_comodidades
        CHECK (comodidades <@ ARRAY['ar', 'pets', 'cadeirinha', 'fumar']::TEXT[]);
