import asyncio
import logging
import time

log = logging.getLogger("area.hook")


async def run_timer_hook(areas, tick_seconds: float = 1.0) -> None:
    """The hook: every tick it reads the saved AREAs and fires the ones whose
    interval has elapsed. No client needs to be open, and AREAs saved before a
    restart are picked up again because they are read from the database."""
    last_fired: dict[str, float] = {}
    while True:
        now = time.monotonic()
        try:
            async for area in areas.find():
                key = str(area["_id"])
                last = last_fired.get(key)
                if last is None or now - last >= area["everySeconds"]:
                    last_fired[key] = now
                    log.info("area %s fired: %s", key, area["message"])
        except Exception as error:  # the database may be down: keep the hook alive
            log.warning("hook tick failed: %s", type(error).__name__)
        await asyncio.sleep(tick_seconds)
