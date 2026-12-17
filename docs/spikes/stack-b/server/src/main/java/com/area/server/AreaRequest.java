package com.area.server;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AreaRequest(
		@NotNull(message = "everySeconds is required") @Min(value = 1, message = "everySeconds must be at least 1") Integer everySeconds,
		@NotBlank(message = "message must not be empty") String message) {
}
