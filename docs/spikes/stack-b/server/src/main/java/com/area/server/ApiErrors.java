package com.area.server;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiErrors {

	@ExceptionHandler(MethodArgumentNotValidException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public Map<String, Object> invalidField(MethodArgumentNotValidException e) {
		List<String> problems = e.getBindingResult().getFieldErrors().stream()
				.map(f -> f.getDefaultMessage()).sorted().toList();
		return Map.of("error", "invalid request", "details", problems);
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	@ResponseStatus(HttpStatus.BAD_REQUEST)
	public Map<String, Object> unreadableBody(HttpMessageNotReadableException e) {
		return Map.of("error", "request body is not valid JSON for this endpoint");
	}
}
