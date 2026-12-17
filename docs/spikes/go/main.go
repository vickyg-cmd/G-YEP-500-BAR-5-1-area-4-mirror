package main

import (
	"errors"
	"log"
	"net/http"
	"os"

	"area/spikes/go/area"
)

const (
	portVariableName = "PORT"
	pingRoute        = "GET /ping"
	pingResponseBody = `{"status":"ok"}`
)

func main() {
	port, err := readPortFromEnvironment()
	if err != nil {
		log.Fatal(err)
	}
	registerPingRoute()
	registerAreaRoutes()
	log.Fatal(startServer(port))
}

func readPortFromEnvironment() (string, error) {
	port := os.Getenv(portVariableName)
	if port == "" {
		return "", errors.New(portVariableName + " environment variable is not set")
	}
	return port, nil
}

func registerPingRoute() {
	http.HandleFunc(pingRoute, answerPingRequest)
}

func registerAreaRoutes() {
	area.RegisterRoutes(http.DefaultServeMux, &area.Store{}, area.WriteMessageToLog)
}

func answerPingRequest(response http.ResponseWriter, request *http.Request) {
	response.Header().Set("Content-Type", "application/json")
	response.Write([]byte(pingResponseBody))
}

func startServer(port string) error {
	log.Println("listening on port " + port)
	return http.ListenAndServe(":"+port, nil)
}
