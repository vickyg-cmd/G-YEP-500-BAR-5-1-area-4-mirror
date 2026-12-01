package area

import "sync"

type Store struct {
	lock   sync.Mutex
	areas  []Area
	lastID int
}

func (store *Store) Save(newArea Area) Area {
	store.lock.Lock()
	defer store.lock.Unlock()
	store.lastID++
	newArea.ID = store.lastID
	store.areas = append(store.areas, newArea)
	return newArea
}

func (store *Store) ListAll() []Area {
	store.lock.Lock()
	defer store.lock.Unlock()
	copyOfAreas := make([]Area, len(store.areas))
	copy(copyOfAreas, store.areas)
	return copyOfAreas
}
