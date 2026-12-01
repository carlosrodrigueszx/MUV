package com.muv.backend.recovery;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

import java.util.concurrent.Executor;
import java.util.concurrent.RejectedExecutionException;

@Service
class RecoveryRequests {
    private static final Logger LOG = LoggerFactory.getLogger(RecoveryRequests.class);
    private final Executor worker;
    private final RecoveryTransactions transactions;
    private final RecoveryMail mail;

    RecoveryRequests(@Qualifier("recoveryExecutor") Executor worker, RecoveryTransactions transactions,
                     RecoveryMail mail) {
        this.worker = worker;
        this.transactions = transactions;
        this.mail = mail;
    }

    void submit(String email) {
        try {
            worker.execute(() -> process(email));
        } catch (RejectedExecutionException error) {
            LOG.warn("Fila de recuperação indisponível");
        }
    }

    private void process(String email) {
        try {
            // O proxy transacional confirma a emissão antes de devolver a mensagem para envio.
            transactions.issue(email).ifPresent(mail::send);
        } catch (RuntimeException error) {
            LOG.warn("Não foi possível processar uma solicitação de recuperação");
        }
    }
}
