ALTER TABLE rf010_recibo_ocorrencia
    ADD COLUMN interrupcao_id BIGINT REFERENCES historico_execucao_frete(id),
    ALTER COLUMN ciclo_execucao_id DROP NOT NULL,
    DROP CONSTRAINT rf010_recibo_ocorrencia_estado_anterior_check,
    DROP CONSTRAINT rf010_recibo_ocorrencia_estado_resultante_check,
    ADD CONSTRAINT rf010_recibo_ocorrencia_contexto_check CHECK (
        estado_anterior = estado_resultante
        AND ((estado_anterior = 'EM_EXECUCAO' AND ciclo_execucao_id IS NOT NULL AND interrupcao_id IS NULL)
          OR (estado_anterior = 'INTERROMPIDO' AND ciclo_execucao_id IS NULL AND interrupcao_id IS NOT NULL))
    );

CREATE FUNCTION rf010_validar_referencia_ocorrencia() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM historico_execucao_frete h
        WHERE h.id = COALESCE(NEW.ciclo_execucao_id, NEW.interrupcao_id)
          AND h.frete_id = NEW.frete_id
          AND ((NEW.interrupcao_id IS NOT NULL AND h.tipo_evento = 'INTERRUPCAO')
            OR (NEW.ciclo_execucao_id IS NOT NULL AND h.tipo_evento IN ('INICIO', 'RETOMADA')))
    ) THEN
        RAISE EXCEPTION 'Referência incompatível com o recibo de ocorrência'
            USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER rf010_recibo_ocorrencia_validar_referencia
BEFORE INSERT OR UPDATE OF frete_id, ciclo_execucao_id, interrupcao_id ON rf010_recibo_ocorrencia
FOR EACH ROW EXECUTE FUNCTION rf010_validar_referencia_ocorrencia();
