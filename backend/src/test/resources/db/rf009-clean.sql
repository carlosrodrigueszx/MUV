DELETE FROM notificacao WHERE frete_id BETWEEN 909060 AND 909069 OR solicitacao_id BETWEEN 909040 AND 909049;
DELETE FROM historico_execucao_frete WHERE frete_id BETWEEN 909060 AND 909069;
DELETE FROM solicitacao_alteracao_acordo WHERE id_frete BETWEEN 909060 AND 909069;
DELETE FROM frete WHERE id BETWEEN 909060 AND 909069;
DELETE FROM proposta WHERE id BETWEEN 909050 AND 909059;
DELETE FROM recusa_solicitacao WHERE id_solicitacao BETWEEN 909040 AND 909049;
DELETE FROM solicitacao_parada WHERE id_solicitacao BETWEEN 909040 AND 909049;
DELETE FROM solicitacao_pessoa WHERE id BETWEEN 909040 AND 909049;
DELETE FROM solicitacao_encomenda WHERE id BETWEEN 909040 AND 909049;
DELETE FROM solicitacao_frete WHERE id BETWEEN 909040 AND 909049;
DELETE FROM endereco WHERE id BETWEEN 909030 AND 909039;
DELETE FROM autorizacao_modalidade WHERE id BETWEEN 909014 AND 909019;
DELETE FROM foto_veiculo WHERE id_veiculo BETWEEN 909020 AND 909029;
DELETE FROM veiculo WHERE id BETWEEN 909020 AND 909029;
DELETE FROM vinculo_motorista WHERE motorista_id BETWEEN 909010 AND 909019;
DELETE FROM vinculo_motorista WHERE prestador_id=909008;
DELETE FROM vinculo_motorista WHERE prestador_id IN (
    SELECT id FROM usuario WHERE email='autonomo-novo-rf009@example.test'
);
DELETE FROM motorista WHERE id BETWEEN 909010 AND 909019;
DELETE FROM motorista WHERE usuario_id=909008;
DELETE FROM motorista WHERE usuario_id IN (
    SELECT id FROM usuario WHERE email='autonomo-novo-rf009@example.test'
);
DELETE FROM prestador_empresa WHERE id IN (909002,909006);
DELETE FROM prestador_autonomo WHERE id=909008;
DELETE FROM prestador_autonomo WHERE id IN (
    SELECT id FROM usuario WHERE email='autonomo-novo-rf009@example.test'
);
DELETE FROM prestador WHERE id IN (909002,909006,909008);
DELETE FROM prestador WHERE id IN (
    SELECT id FROM usuario WHERE email='autonomo-novo-rf009@example.test'
);
DELETE FROM passageiro WHERE id=909001;
DELETE FROM passageiro WHERE id IN (
    SELECT id FROM usuario WHERE email='autonomo-novo-rf009@example.test'
);
DELETE FROM usuario WHERE id BETWEEN 909001 AND 909009;
DELETE FROM usuario WHERE email='autonomo-novo-rf009@example.test';
