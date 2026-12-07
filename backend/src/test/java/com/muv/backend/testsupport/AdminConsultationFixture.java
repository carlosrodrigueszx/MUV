package com.muv.backend.testsupport;

import org.springframework.jdbc.core.simple.JdbcClient;

public final class AdminConsultationFixture {
    private AdminConsultationFixture() {}

    public static void insert(JdbcClient db, String passwordHash) {
        db.sql("""
                INSERT INTO usuario(id,nome,telefone,email,senha,is_admin) VALUES
                 (32101,'Admin Fictício','85900032101','admin.consulta@example.test',:hash,true),
                 (32102,'Cliente Fictício','85900032102','cliente.consulta@example.test',:hash,false),
                 (32103,'Empresa Fictícia','85900032103','empresa.consulta@example.test',:hash,false),
                 (32104,'Autônomo Fictício','85900032104','autonomo.consulta@example.test',:hash,false)
                """).param("hash", passwordHash).update();
        db.sql("""
                INSERT INTO passageiro(id,cpf) VALUES (32102,'00000032102'),(32104,'00000032104')
                """).update();
        db.sql("""
                INSERT INTO prestador(id) VALUES (32103),(32104)
                """).update();
        db.sql("""
                INSERT INTO prestador_empresa(id,cnpj,razao_social,nome_fantasia)
                 VALUES (32103,'00000000032103','Empresa Fictícia','Empresa Fictícia')
                """).update();
        db.sql("""
                INSERT INTO prestador_autonomo(id,cpf) VALUES (32104,'00000032104')
                """).update();
        db.sql("""
                INSERT INTO autorizacao_modalidade(id,modalidade,status,id_prestador) VALUES
                 (32111,'PESSOA','PENDENTE',32103),(32112,'ENCOMENDA','PENDENTE',32103)
                """).update();
        db.sql("""
                INSERT INTO motorista(id,nome,telefone,cnh,usuario_id)
                VALUES (32201,'Motorista Fictício','85900032201','00000032201',32104)
                """).update();
        db.sql("""
                INSERT INTO vinculo_motorista(prestador_id,motorista_id,status_verificacao,verificado_por_id,data_verificacao)
                VALUES (32103,32201,'VERIFICADO',32103,CURRENT_TIMESTAMP)
                """).update();
        db.sql("""
                INSERT INTO veiculo(id,modelo,ano,cor,placa,marca,modalidade,id_prestador,capacidade_passageiros)
                VALUES (32202,'Van fictícia',2025,'Branco','AFJ1A12','Teste','PESSOA',32103,8)
                """).update();
        db.sql("""
                INSERT INTO endereco(id,cep,logradouro,numero,bairro,cidade,estado) VALUES
                 (32203,'60000000','Rua privada fictícia','100','Centro','Fortaleza','CE'),
                 (32204,'61600000','Rua privada de destino','220','Centro','Caucaia','CE')
                """).update();
        db.sql("""
                INSERT INTO solicitacao_frete(id,modalidade,data_hora_pretendida,status,id_passageiro,id_prestador,endereco_origem_id,endereco_destino_id)
                SELECT 32210+n, CASE WHEN n IN (3,6) THEN 'ENCOMENDA' ELSE 'PESSOA' END,
                       DATE '2026-12-10'+n*INTERVAL '1 day', 'CONTRATADA',32102,32103,32203,32204
                FROM generate_series(1,7) n
                """).update();
        db.sql("""
                INSERT INTO proposta(id,status,valor,condicoes,id_solicitacao,id_prestador)
                SELECT 32220+n,'ACEITA',100+n,'Condições fictícias privadas',32210+n,32103 FROM generate_series(1,7) n
                """).update();
        db.sql("""
                INSERT INTO frete(id,valor_atual,condicoes_atuais,status,solicitacao_id,proposta_aceita_id,prestador_responsavel_id,
                                  motorista_atual_id,veiculo_atual_id,data_hora_conclusao,responsavel_registro_conclusao_id,criado_em)
                SELECT 32230+n,100+n,'Condições fictícias privadas',
                       (ARRAY['AGUARDANDO_DESIGNACAO','PRONTO_INICIO','EM_EXECUCAO','INTERROMPIDO',
                              'CONCLUIDO','CANCELADO','ENCERRADO_SEM_CONCLUSAO'])[n],
                       32210+n,32220+n,32103,CASE WHEN n<>1 THEN 32201 END,CASE WHEN n<>1 THEN 32202 END,
                       CASE WHEN n=5 THEN TIMESTAMP '2026-12-05 09:00' END,CASE WHEN n=5 THEN 32103 END,
                       TIMESTAMP '2026-11-30 09:00'
                FROM generate_series(1,7) n
                """).update();
        db.sql("""
                INSERT INTO historico_execucao_frete(id,frete_id,usuario_autor_id,tipo_evento,descricao,justificativa,data_hora)
                VALUES
                 (32241,32234,32103,'INICIO','Descrição privada de teste',NULL,'2026-12-08 09:00:00'),
                 (32242,32234,32103,'INTERRUPCAO',NULL,'Justificativa privada de teste','2026-12-08 10:00:00'),
                 (32243,32235,32103,'CONCLUSAO',NULL,NULL,'2026-12-05 09:00:00'),
                 (32244,32236,32102,'CANCELAMENTO',NULL,'Justificativa privada de teste','2026-12-06 23:59:59'),
                 (32245,32237,32103,'ENCERRAMENTO_SEM_CONCLUSAO',NULL,'Justificativa privada de teste','2026-12-07 09:00:00')
                """).update();
    }
}
