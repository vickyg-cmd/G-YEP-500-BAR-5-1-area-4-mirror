package com.area.stackc

import org.junit.Assert.assertEquals
import org.junit.Test

class ServerClientTest {
    @Test
    fun readsStatusAndAreas() {
        val fake = HttpGet { url ->
            when {
                url.endsWith("/ping") -> """{"status":"ok"}"""
                url.endsWith("/areas") -> """[{"id":"a1","everySeconds":2,"message":"drink water"}]"""
                else -> null
            }
        }
        assertEquals(ServerState.Ok(listOf(Area("a1", 2, "drink water"))), askServer("http://server/", fake))
    }

    @Test
    fun reportsUnreachableInsteadOfCrashing() {
        assertEquals(ServerState.Unreachable, askServer("http://server", HttpGet { null }))
        assertEquals(ServerState.Unreachable, askServer("http://server", HttpGet { "not json" }))
    }
}
