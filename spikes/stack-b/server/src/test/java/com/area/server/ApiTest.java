package com.area.server;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Runs against the real MariaDB, in a separate database (area_test) so the
 * app's own AREAs are never touched. Skipped when DB_ROOT_PASSWORD is not set.
 * PORT is given as 0: the real server refuses to start without PORT, and these
 * tests do not open a port.
 */
@SpringBootTest(properties = {
		"PORT=0",
		"spring.datasource.url=jdbc:mariadb://localhost:${DB_HOST_PORT:3307}/area_test?createDatabaseIfNotExist=true"
})
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
@EnabledIfEnvironmentVariable(named = "DB_ROOT_PASSWORD", matches = ".+")
class ApiTest {

	private static final String VALID = "{\"everySeconds\":2,\"message\":\"drink water\"}";

	@Autowired
	MockMvc mvc;

	@Autowired
	AreaRepository areas;

	@Autowired
	TimerHook hook;

	@BeforeEach
	void emptyDatabase() {
		areas.deleteAll();
	}

	@Test
	void pingAnswersWithTheExactBody() throws Exception {
		byte[] body = mvc.perform(get("/ping"))
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Type", "application/json"))
				.andExpect(content().string("{\"status\":\"ok\"}"))
				.andReturn().getResponse().getContentAsByteArray();
		assertThat(body).hasSize(15);
	}

	@Test
	void postPingIsRefusedAndUnknownRouteIsNotFound() throws Exception {
		mvc.perform(post("/ping")).andExpect(status().isMethodNotAllowed());
		mvc.perform(get("/nothing")).andExpect(status().isNotFound());
	}

	@Test
	void createdAreaGetsAnIdAndIsListed() throws Exception {
		mvc.perform(post("/areas").contentType(MediaType.APPLICATION_JSON).content(VALID))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.everySeconds").value(2))
				.andExpect(jsonPath("$.message").value("drink water"));

		mvc.perform(get("/areas"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].message").value("drink water"));
	}

	@Test
	void savedAreaIsReadFromTheDatabaseNotFromMemory() throws Exception {
		mvc.perform(post("/areas").contentType(MediaType.APPLICATION_JSON).content(VALID))
				.andExpect(status().isCreated());

		assertThat(areas.findAll()).singleElement()
				.satisfies(a -> assertThat(a.getMessage()).isEqualTo("drink water"));
	}

	@ParameterizedTest
	@ValueSource(strings = {
			"{\"everySeconds\":0,\"message\":\"too fast\"}",
			"{\"everySeconds\":5,\"message\":\"\"}",
			"{\"message\":\"no interval\"}",
			"{\"everySecond\":5,\"message\":\"misspelled\"}",
			"{\"everySeconds\":\"abc\",\"message\":\"text instead of number\"}",
			"{\"everySeconds\":2,\"message\":\"drink"
	})
	void badInputIsRefusedWith400AndNotSaved(String body) throws Exception {
		mvc.perform(post("/areas").contentType(MediaType.APPLICATION_JSON).content(body))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.error").exists());

		assertThat(areas.count()).isZero();
	}

	@Test
	void missingBodyIsRefusedWith400() throws Exception {
		mvc.perform(post("/areas").contentType(MediaType.APPLICATION_JSON))
				.andExpect(status().isBadRequest());
		assertThat(areas.count()).isZero();
	}

	@Test
	void invalidFieldIsNamedInTheError() throws Exception {
		mvc.perform(post("/areas").contentType(MediaType.APPLICATION_JSON)
				.content("{\"everySeconds\":0,\"message\":\"too fast\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.details[0]").value("everySeconds must be at least 1"));
	}

	@Test
	void hookFiresASavedAreaWithNoClientCall(CapturedOutput output) throws Exception {
		Area saved = areas.save(new Area(1, "stretch your legs"));

		hook.tick();

		assertThat(output.getAll()).contains("area " + saved.getId() + " fired: stretch your legs");
	}

	@Test
	void onlyOurWebClientMayReadAnswersFromABrowser() throws Exception {
		mvc.perform(get("/ping").header("Origin", "http://localhost:5173"))
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

		mvc.perform(get("/ping").header("Origin", "http://evil.example"))
				.andExpect(status().isForbidden());
	}

	@Test
	void openApiDescriptionListsEveryRoute() throws Exception {
		mvc.perform(get("/v3/api-docs"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.paths['/ping']").exists())
				.andExpect(jsonPath("$.paths['/areas']").exists());
	}
}
