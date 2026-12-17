<script setup lang="ts">
import { ref } from 'vue'
import { askServer, type ServerState } from './server/client'

const address = ref(import.meta.env.VITE_SERVER_ADDRESS ?? 'http://localhost:8080')
const state = ref<ServerState | null>(null)
const checking = ref(false)

async function check() {
  checking.value = true
  state.value = await askServer(address.value.replace(/\/+$/, ''))
  checking.value = false
}
</script>

<template>
  <main>
    <h1>AREA, stack C</h1>
    <form @submit.prevent="check">
      <label for="address">Server address</label>
      <input id="address" v-model="address" type="url" required />
      <button type="submit" :disabled="checking">Check</button>
    </form>
    <p role="status" aria-live="polite">
      <template v-if="checking">Checking…</template>
      <template v-else-if="state?.kind === 'ok'">Server: ok</template>
      <template v-else-if="state?.kind === 'unreachable'">Server: unreachable</template>
    </p>
    <section v-if="state?.kind === 'ok'" aria-labelledby="areas-title">
      <h2 id="areas-title">Saved AREAs</h2>
      <p v-if="state.areas.length === 0">No AREA saved yet.</p>
      <ul v-else>
        <li v-for="area in state.areas" :key="area.id">Every {{ area.everySeconds }} s: {{ area.message }}</li>
      </ul>
    </section>
  </main>
</template>

<style>
body { font-family: system-ui, sans-serif; margin: 2rem; color: #1a1a1a; background: #fff; }
form { display: flex; gap: .5rem; align-items: center; flex-wrap: wrap; }
input { min-width: 18rem; padding: .4rem; }
button { padding: .4rem 1rem; }
</style>
