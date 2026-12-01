package com.muv.backend.recovery;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.Set;

@Component
class RecoveryMail {
    private final JavaMailSender sender;
    private final URI resetPage;
    private final String from;
    private final boolean experimental;

    RecoveryMail(JavaMailSender sender, @Value("${muv.recovery.reset-page}") URI resetPage,
                 @Value("${muv.recovery.from}") String from,
                 @Value("${muv.registration.experimental:false}") boolean experimental) {
        boolean local = resetPage.getHost() != null
                && Set.of("localhost", "127.0.0.1", "[::1]").contains(resetPage.getHost());
        if (resetPage.getHost() == null || resetPage.getUserInfo() != null || resetPage.getRawQuery() != null
                || resetPage.getRawFragment() != null
                || !("https".equalsIgnoreCase(resetPage.getScheme())
                     || local && "http".equalsIgnoreCase(resetPage.getScheme()))) {
            throw new IllegalArgumentException("URL de recuperação deve usar HTTPS ou HTTP local, sem credenciais, consulta ou fragmento");
        }
        this.sender = sender;
        this.resetPage = resetPage;
        this.from = from;
        this.experimental = experimental;
    }

    void send(RecoveryTransactions.Delivery delivery) {
        if (experimental && !delivery.email().toLowerCase(java.util.Locale.ROOT).endsWith(".invalid")) return;
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(delivery.email());
        message.setSubject("Redefinição de senha do MUV");
        message.setText("Use o link temporário para redefinir sua senha:\n"
                + resetPage.toASCIIString() + "#token=" + delivery.token()
                + "\n\nSe você não solicitou a redefinição, ignore esta mensagem.");
        sender.send(message);
    }
}
