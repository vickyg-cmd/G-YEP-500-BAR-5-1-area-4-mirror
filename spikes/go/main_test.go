package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
)

func TestMain(m *testing.M) {
	registerPingRoute()
	os.Exit(m.Run())
}

func sendRequestToServer(method string, path string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, nil)
	response := httptest.NewRecorder()
	http.DefaultServeMux.ServeHTTP(response, request)
	return response
}

func TestPingAnswersWithExactBody(t *testing.T) {
	response := sendRequestToServer(http.MethodGet, "/ping")

	if response.Code != http.StatusOK {
		t.Errorf("status code: got %d, want %d", response.Code, http.StatusOK)
	}
	if response.Body.String() != `{"status":"ok"}` {
		t.Errorf("body: got %q, want %q", response.Body.String(), `{"status":"ok"}`)
	}
	if response.Header().Get("Content-Type") != "application/json" {
		t.Errorf("content type: got %q", response.Header().Get("Content-Type"))
	}
}

func TestPingRefusesPostRequests(t *testing.T) {
	response := sendRequestToServer(http.MethodPost, "/ping")

	if response.Code != http.StatusMethodNotAllowed {
		t.Errorf("status code: got %d, want %d", response.Code, http.StatusMethodNotAllowed)
	}
}

func TestUnknownRouteIsNotFound(t *testing.T) {
	response := sendRequestToServer(http.MethodGet, "/unknown")

	if response.Code != http.StatusNotFound {
		t.Errorf("status code: got %d, want %d", response.Code, http.StatusNotFound)
	}
}

func TestPortIsReadFromEnvironment(t *testing.T) {
	t.Setenv(portVariableName, "9090")

	port, err := readPortFromEnvironment()

	if err != nil || port != "9090" {
		t.Errorf("got port %q and error %v, want port 9090 and no error", port, err)
	}
}

func TestMissingPortIsAnError(t *testing.T) {
	t.Setenv(portVariableName, "")

	_, err := readPortFromEnvironment()

	if err == nil {
		t.Error("expected an error when PORT is not set, got none")
	}
}
