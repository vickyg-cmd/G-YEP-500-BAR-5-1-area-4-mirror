package area

import "log"

type Reaction func(firedArea Area)

func WriteMessageToLog(firedArea Area) {
	log.Printf("area %d fired: %s", firedArea.ID, firedArea.Message)
}
