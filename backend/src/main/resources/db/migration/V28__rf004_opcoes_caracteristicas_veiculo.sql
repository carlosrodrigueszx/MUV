ALTER TABLE veiculo
    DROP CONSTRAINT ck_veiculo_comodidades,
    ADD CONSTRAINT ck_veiculo_comodidades
        CHECK (comodidades <@ ARRAY['ar', 'pets', 'cadeirinha', 'fumar', 'bagageiro', 'wifi', 'usb']::TEXT[]);
