package area

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"
)

func doNothing(firedArea Area) {}

func newServerForTest(reaction Reaction) *http.ServeMux {
	router := http.NewServeMux()
	RegisterRoutes(router, &Store{}, reaction)
	return router
}

func sendRequest(router *http.ServeMux, method string, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, "/areas", strings.NewReader(body))
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	return response
}

func TestCreateAreaSavesItWithAnID(t *testing.T) {
	router := newServerForTest(doNothing)

	response := sendRequest(router, http.MethodPost, `{"every_seconds":5,"message":"hello"}`)

	if response.Code != http.StatusCreated {
		t.Errorf("status code: got %d, want %d", response.Code, http.StatusCreated)
	}
	if !strings.Contains(response.Body.String(), `"id":1`) {
		t.Errorf("body: got %s, want an id of 1", response.Body.String())
	}
}

func TestCreateAreaRejectsBadInput(t *testing.T) {
	badBodies := map[string]string{
		"interval below one second": `{"every_seconds":0,"message":"hello"}`,
		"empty message":             `{"every_seconds":5,"message":""}`,
		"misspelled field":          `{"every_second":5,"message":"hello"}`,
		"interval written as text":  `{"every_seconds":"5","message":"hello"}`,
		"not JSON at all":           `hello`,
		"JSON cut in the middle":    `{"every_seconds":2,"message":"drink`,
	}
	for caseName, body := range badBodies {
		response := sendRequest(newServerForTest(doNothing), http.MethodPost, body)
		if response.Code != http.StatusBadRequest {
			t.Errorf("%s: got status %d, want %d", caseName, response.Code, http.StatusBadRequest)
		}
	}
}

func TestRefusedAreaIsNotSaved(t *testing.T) {
	router := newServerForTest(doNothing)
	sendRequest(router, http.MethodPost, `{"every_seconds":2,"message":"drink`)

	response := sendRequest(router, http.MethodPost, `{"every_seconds":2,"message":"drink water"}`)

	if !strings.Contains(response.Body.String(), `"id":1`) {
		t.Errorf("body: got %s, want id 1 because the refused area must not be saved", response.Body.String())
	}
}

func TestListAreasReturnsSavedAreas(t *testing.T) {
	router := newServerForTest(doNothing)
	sendRequest(router, http.MethodPost, `{"every_seconds":5,"message":"first"}`)
	sendRequest(router, http.MethodPost, `{"every_seconds":5,"message":"second"}`)

	response := sendRequest(router, http.MethodGet, "")

	if !strings.Contains(response.Body.String(), "first") || !strings.Contains(response.Body.String(), "second") {
		t.Errorf("body: got %s, want both areas", response.Body.String())
	}
}

func TestHookFiresReactionWithoutAnyClient(t *testing.T) {
	firedAreas := make(chan Area, 1)
	router := newServerForTest(func(firedArea Area) { firedAreas <- firedArea })

	sendRequest(router, http.MethodPost, `{"every_seconds":1,"message":"tick"}`)

	select {
	case firedArea := <-firedAreas:
		if firedArea.Message != "tick" {
			t.Errorf("reaction got message %q, want %q", firedArea.Message, "tick")
		}
	case <-time.After(2 * time.Second):
		t.Error("reaction did not fire within 2 seconds")
	}
}

func TestStoreKeepsEveryAreaWhenSavedAtTheSameTime(t *testing.T) {
	store := &Store{}
	var waitForAll sync.WaitGroup
	for range 1000 {
		waitForAll.Add(1)
		go func() {
			store.Save(Area{EverySeconds: 5, Message: "same time"})
			waitForAll.Done()
		}()
	}
	waitForAll.Wait()

	if len(store.ListAll()) != 1000 {
		t.Errorf("saved areas: got %d, want 1000", len(store.ListAll()))
	}
}
