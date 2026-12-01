package com.muv.backend.registration;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class RegistrationClockConfiguration {
    @Bean
    Clock registrationClock(@Value("${muv.registration.zone:America/Fortaleza}") String zone) {
        return Clock.system(ZoneId.of(zone));
    }
}
