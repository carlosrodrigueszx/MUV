ALTER TABLE rf010_recibo_ocorrencia ALTER COLUMN data_hora_informada DROP NOT NULL;
ALTER TABLE rf010_recibo_interrupcao ALTER COLUMN data_hora_informada DROP NOT NULL;
ALTER TABLE rf010_recibo_retomada ALTER COLUMN data_hora_informada DROP NOT NULL;
ALTER TABLE rf010_recibo_encerramento ALTER COLUMN data_hora_informada DROP NOT NULL;
