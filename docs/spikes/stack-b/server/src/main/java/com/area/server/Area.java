package com.area.server;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class Area {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private int everySeconds;

	@Column(nullable = false)
	private String message;

	protected Area() {
	}

	public Area(int everySeconds, String message) {
		this.everySeconds = everySeconds;
		this.message = message;
	}

	public Long getId() {
		return id;
	}

	public int getEverySeconds() {
		return everySeconds;
	}

	public String getMessage() {
		return message;
	}
}
