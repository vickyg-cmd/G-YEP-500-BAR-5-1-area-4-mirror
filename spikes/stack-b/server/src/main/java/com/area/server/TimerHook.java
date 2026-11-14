package com.area.server;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * The hook: every second it reads the saved AREAs and fires the ones whose
 * interval has elapsed. No client needs to be open, and AREAs created before a
 * restart are picked up again because they are read from the database.
 */
@Component
public class TimerHook {

	private static final Logger log = LoggerFactory.getLogger(TimerHook.class);

	private final AreaRepository areas;
	private final Map<Long, Instant> lastFired = new ConcurrentHashMap<>();

	public TimerHook(AreaRepository areas) {
		this.areas = areas;
	}

	@Scheduled(fixedRate = 1000)
	public void tick() {
		Instant now = Instant.now();
		for (Area area : areas.findAll()) {
			Instant last = lastFired.get(area.getId());
			if (last == null || !now.isBefore(last.plusSeconds(area.getEverySeconds()))) {
				lastFired.put(area.getId(), now);
				log.info("area {} fired: {}", area.getId(), area.getMessage());
			}
		}
	}
}
