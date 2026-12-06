CREATE TABLE agenda_bloqueio (
    id UUID PRIMARY KEY,
    usuario_id BIGINT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
    data DATE NOT NULL,
    inicio TIME,
    fim TIME,
    motivo VARCHAR(255) NOT NULL,
    semanal BOOLEAN NOT NULL,
    CHECK ((inicio IS NULL AND fim IS NULL) OR
           (inicio IS NOT NULL AND fim IS NOT NULL AND inicio < fim))
);

CREATE INDEX agenda_bloqueio_usuario_data ON agenda_bloqueio (usuario_id, data);

CREATE TABLE agenda_disponibilidade (
    usuario_id BIGINT PRIMARY KEY REFERENCES usuario(id) ON DELETE CASCADE,
    online BOOLEAN NOT NULL
);

CREATE FUNCTION agenda_serializar(conta BIGINT)
RETURNS VOID LANGUAGE SQL AS $$
    SELECT pg_advisory_xact_lock(hashtextextended('muv.agenda:' || conta::text, 0))
$$;

CREATE FUNCTION agenda_recebe_solicitacao(conta BIGINT, partida TIMESTAMP, retorno TIMESTAMP)
RETURNS BOOLEAN LANGUAGE SQL STABLE AS $$
    SELECT COALESCE((SELECT online FROM agenda_disponibilidade WHERE usuario_id = conta), TRUE)
        AND NOT EXISTS (
            SELECT 1 FROM agenda_bloqueio b
            CROSS JOIN LATERAL (VALUES
                -- A viagem só precisa ser comparada com a ocorrência desta semana e a seguinte.
                (CASE WHEN b.semanal THEN 7 * GREATEST(0, (partida::date - b.data) / 7) ELSE 0 END)
            ) AS semana(dias)
            CROSS JOIN LATERAL (VALUES (b.data + semana.dias), (b.data + semana.dias + 7)) AS ocorrencia(dia)
            WHERE b.usuario_id = conta
              AND b.data <= GREATEST(retorno, partida)::date
              AND (b.semanal OR ocorrencia.dia = b.data)
              AND (ocorrencia.dia + COALESCE(b.fim, TIME '24:00')) > partida
              AND (CASE WHEN retorno > partida
                        THEN ocorrencia.dia + COALESCE(b.inicio, TIME '00:00') < retorno
                        ELSE ocorrencia.dia + COALESCE(b.inicio, TIME '00:00') <= partida END)
        )
$$;
