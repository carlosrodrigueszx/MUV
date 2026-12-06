package com.muv.backend.system;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.WebDriver;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;

@EnabledIfSystemProperty(named = "muv.rf012.e2e", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT, properties = "selenium.headless=true")
@ActiveProfiles("rf010-test")
@Sql(scripts = "/db/rf010-consulta.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class ConclusaoFreteNavigationTest extends NavegacaoExecucaoFixture {
    private static final String SCHEMA = "rf012_browser_" + UUID.randomUUID().toString().replace("-", "");

    @DynamicPropertySource
    static void esquemaIsolado(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Test
    void motoristaConcluiEncomendaEClienteConsultaResultado() {
        db.sql("ALTER SEQUENCE historico_execucao_frete_id_seq RESTART WITH 910075").update();
        WebDriver motorista = entrar("atual");
        try {
            motorista.manage().window().setSize(new Dimension(390, 900));
            motorista.get(base + "/fretes/910063/execucao");
            clicar(motorista, "Registrar conclusão");
            verificarFormularioSemValor(motorista);
            assertThat(motorista.findElement(By.name("nomeRecebedor")).getDomAttribute("required")).isNotNull();
            assertThat(motorista.findElement(By.name("identificacaoRecebedor")).getDomAttribute("required")).isNotNull();
            js(motorista).executeScript("""
                    document.querySelector('[name=data]').value = arguments[0];
                    document.querySelector('[name=horario]').value = '10:30';
                    """, LocalDate.now(ZoneId.of("America/Fortaleza")).minusDays(1).toString());
            motorista.findElement(By.name("nomeRecebedor")).sendKeys("Recebedor Teste");
            motorista.findElement(By.name("identificacaoRecebedor")).sendKeys("RG de teste");
            motorista.findElement(By.name("observacoes")).sendKeys("Entrega sem divergências.");
            motorista.findElement(By.name("confirmou")).click();
            clicar(motorista, "Confirmar conclusão da entrega");
            esperarTexto(motorista, "Conclusão registrada.");
            motorista.navigate().refresh();
            abrirRegistros(motorista);
            esperarTexto(motorista, "Frete concluído");
        } finally {
            motorista.quit();
        }

        assertThat(db.sql("SELECT status FROM frete WHERE id = 910063").query(String.class).single())
                .isEqualTo("CONCLUIDO");
        assertThat(db.sql("SELECT cpf_destinatario IS NULL FROM frete WHERE id = 910063")
                .query(Boolean.class).single()).isTrue();
        WebDriver cliente = entrar("cliente");
        try {
            cliente.get(base + "/cliente/fretes/910063");
            esperarTexto(cliente, "Recebido por Recebedor Teste");
            assertThat(cliente.findElement(By.tagName("main")).getText()).doesNotContain("RG de teste");
        } finally {
            cliente.quit();
        }
    }

    @Test
    void motoristaConcluiTransporteDePessoas() {
        db.sql("ALTER SEQUENCE historico_execucao_frete_id_seq RESTART WITH 910090").update();
        WebDriver motorista = entrar("atual");
        try {
            motorista.get(base + "/fretes/910061/execucao");
            clicar(motorista, "Iniciar execução");
            clicar(motorista, "Confirmar início");
            esperarTexto(motorista, "Em execução");
            abrirExecucao(motorista);
            clicar(motorista, "Registrar conclusão");
            verificarFormularioSemValor(motorista);
            assertThat(motorista.findElements(By.name("nomeRecebedor"))).isEmpty();
            assertThat(motorista.findElements(By.name("identificacaoRecebedor"))).isEmpty();
            clicar(motorista, "Registrar conclusão do frete");
            assertThat(js(motorista).executeScript("return document.activeElement.name")).isEqualTo("data");
            js(motorista).executeScript("""
                    document.querySelector('[name=data]').value = arguments[0];
                    document.querySelector('[name=horario]').value = '14:30';
                    """, LocalDate.now(ZoneId.of("America/Fortaleza")).minusDays(1).toString());
            motorista.findElement(By.name("observacoes")).sendKeys("Grupo desembarcou no destino.");
            motorista.findElement(By.name("confirmou")).click();
            clicar(motorista, "Registrar conclusão do frete");
            esperarTexto(motorista, "Conclusão registrada.");
            abrirRegistros(motorista);
            esperarTexto(motorista, "Grupo desembarcou no destino.");
        } finally {
            motorista.quit();
        }
        assertThat(db.sql("SELECT status FROM frete WHERE id = 910061").query(String.class).single())
                .isEqualTo("CONCLUIDO");
    }

    @Test
    void autonomoResponsavelVisualizaValorNaConclusao() {
        db.sql("""
                INSERT INTO motorista(id,nome,telefone,cnh,categoria_cnh,usuario_id)
                VALUES (910014,'Autônomo Teste','85910000007','91000000014','D',910007)
                """).update();
        db.sql("""
                INSERT INTO vinculo_motorista(prestador_id,motorista_id,status_verificacao)
                VALUES (910007,910014,'VERIFICADO')
                """).update();
        db.sql("""
                UPDATE frete SET status='EM_EXECUCAO', motorista_atual_id=910014,
                    veiculo_atual_id=910023, revisao_designacao=1 WHERE id=910064
                """).update();
        db.sql("""
                INSERT INTO historico_execucao_frete
                    (id,frete_id,usuario_autor_id,tipo_evento,motorista_id,veiculo_id,data_hora)
                VALUES (910099,910064,910007,'INICIO',910014,910023,'2026-11-23 08:00')
                """).update();
        WebDriver autonomo = entrar("autonomo");
        try {
            autonomo.get(base + "/prestador/autonomo/fretes/910064/execucao");
            clicar(autonomo, "Registrar conclusão");
            esperarTexto(autonomo, "Valor contratado");
            assertThat(autonomo.findElement(By.tagName("main")).getText()).contains("100,00").doesNotContain("NaN");
        } finally {
            autonomo.quit();
        }
    }

    private void verificarFormularioSemValor(WebDriver motorista) {
        assertThat(motorista.findElement(By.tagName("main")).getText()).doesNotContain("Valor contratado", "NaN");
        for (String campo : new String[]{"data", "horario", "confirmou"}) {
            assertThat(motorista.findElement(By.name(campo)).getDomAttribute("required")).isNotNull();
        }
        assertThat(motorista.findElement(By.name("observacoes")).getDomAttribute("required")).isNull();
    }
}
