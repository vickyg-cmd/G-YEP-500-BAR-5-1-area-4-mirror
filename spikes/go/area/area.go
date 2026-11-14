package area

import (
	"errors"
	"fmt"
)

// One second is the smallest step a timer can count without flooding the log.
const shortestIntervalInSeconds = 1

type Area struct {
	ID           int    `json:"id"`
	EverySeconds int    `json:"every_seconds"`
	Message      string `json:"message"`
}

func checkAreaIsValid(newArea Area) error {
	if newArea.EverySeconds < shortestIntervalInSeconds {
		return fmt.Errorf("every_seconds must be at least %d", shortestIntervalInSeconds)
	}
	if newArea.Message == "" {
		return errors.New("message must not be empty")
	}
	return nil
}
