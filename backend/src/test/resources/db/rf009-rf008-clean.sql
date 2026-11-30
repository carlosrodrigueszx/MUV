DELETE FROM notificacao
WHERE frete_id IN (SELECT id FROM frete WHERE solicitacao_id IN (907031,907032));
DELETE FROM historico_execucao_frete
WHERE frete_id IN (SELECT id FROM frete WHERE solicitacao_id IN (907031,907032));
DELETE FROM frete WHERE solicitacao_id IN (907031,907032);
DELETE FROM vinculo_motorista WHERE motorista_id=908010 OR prestador_id=907002;
DELETE FROM motorista WHERE id=908010 OR usuario_id=907002;
DELETE FROM veiculo WHERE id IN (908020,908021);
DELETE FROM usuario WHERE id=908001;
