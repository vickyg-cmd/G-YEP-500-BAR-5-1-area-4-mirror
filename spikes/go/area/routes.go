package area

import (
	"encoding/json"
	"net/http"
)

type routes struct {
	store    *Store
	reaction Reaction
}

func RegisterRoutes(router *http.ServeMux, store *Store, reaction Reaction) {
	areaRoutes := routes{store: store, reaction: reaction}
	router.HandleFunc("POST /areas", areaRoutes.createArea)
	router.HandleFunc("GET /areas", areaRoutes.listAreas)
}

func (areaRoutes routes) createArea(response http.ResponseWriter, request *http.Request) {
	newArea, err := readAreaFromRequest(request)
	if err != nil {
		answerWithJSON(response, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	savedArea := areaRoutes.store.Save(newArea)
	startTimerHook(savedArea, areaRoutes.reaction)
	answerWithJSON(response, http.StatusCreated, savedArea)
}

func (areaRoutes routes) listAreas(response http.ResponseWriter, request *http.Request) {
	answerWithJSON(response, http.StatusOK, areaRoutes.store.ListAll())
}

func readAreaFromRequest(request *http.Request) (Area, error) {
	var newArea Area
	decoder := json.NewDecoder(request.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&newArea); err != nil {
		return Area{}, err
	}
	return newArea, checkAreaIsValid(newArea)
}

func answerWithJSON(response http.ResponseWriter, statusCode int, content any) {
	response.Header().Set("Content-Type", "application/json")
	response.WriteHeader(statusCode)
	json.NewEncoder(response).Encode(content)
}
