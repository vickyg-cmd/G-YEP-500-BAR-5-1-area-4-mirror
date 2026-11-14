package com.area.server;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AreaController {

	private final AreaRepository areas;

	public AreaController(AreaRepository areas) {
		this.areas = areas;
	}

	@PostMapping("/areas")
	@ResponseStatus(HttpStatus.CREATED)
	public Area create(@Valid @RequestBody AreaRequest request) {
		return areas.save(new Area(request.everySeconds(), request.message()));
	}

	@GetMapping("/areas")
	public List<Area> list() {
		return areas.findAll();
	}
}
