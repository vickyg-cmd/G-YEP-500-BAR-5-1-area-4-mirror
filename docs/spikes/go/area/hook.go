package area

import "time"

func startTimerHook(savedArea Area, reaction Reaction) {
	go runReactionAtEveryTick(savedArea, reaction)
}

func runReactionAtEveryTick(savedArea Area, reaction Reaction) {
	ticker := time.NewTicker(time.Duration(savedArea.EverySeconds) * time.Second)
	for range ticker.C {
		reaction(savedArea)
	}
}
