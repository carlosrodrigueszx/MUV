package com.muv.backend.recovery;

import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;

import java.util.Base64;
import java.util.HashSet;
import java.util.Optional;
import java.util.concurrent.RejectedExecutionException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RecoverySecretsTest {
    @Test
    void generatesUrlSafeTokensFrom32BytesAndHashesThem() {
        var issued = new HashSet<String>();
        for (int i = 0; i < 128; i++) {
            String token = RecoverySecrets.generate();
            assertTrue(token.matches("[A-Za-z0-9_-]{43}"));
            assertEquals(32, Base64.getUrlDecoder().decode(token).length);
            assertTrue(issued.add(token));
            assertTrue(RecoverySecrets.digest(token).matches("[a-f0-9]{64}"));
        }
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
                RecoverySecrets.digest("abc"));
    }

    @Test
    void isolatesSmtpAndQueueFailuresFromTheCaller() {
        var transactions = mock(RecoveryTransactions.class);
        var mail = mock(RecoveryMail.class);
        when(transactions.issue("smtp@example.invalid"))
                .thenReturn(Optional.of(new RecoveryTransactions.Delivery("smtp@example.invalid", RecoverySecrets.generate())));
        doThrow(new MailSendException("Falha SMTP simulada")).when(mail).send(any());
        assertDoesNotThrow(() -> new RecoveryRequests(Runnable::run, transactions, mail).submit("smtp@example.invalid"));
        verify(mail).send(any());
        assertDoesNotThrow(() -> new RecoveryRequests(task -> {
            throw new RejectedExecutionException();
        }, transactions, mail).submit("fila@example.invalid"));
        verify(transactions, never()).issue("fila@example.invalid");
    }
}
