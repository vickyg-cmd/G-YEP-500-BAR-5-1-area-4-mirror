package com.area.stackc

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

data class Area(val id: String, val everySeconds: Int, val message: String)

sealed interface ServerState {
    data class Ok(val areas: List<Area>) : ServerState
    data object Unreachable : ServerState
}

/** Reads a URL and returns its body, or null when the server cannot be reached or does not answer 200. */
fun interface HttpGet {
    fun get(url: String): String?
}

val realHttpGet = HttpGet { url ->
    try {
        val connection = URL(url).openConnection() as HttpURLConnection
        connection.connectTimeout = 3000
        connection.readTimeout = 3000
        try {
            if (connection.responseCode == 200) connection.inputStream.bufferedReader().readText() else null
        } finally {
            connection.disconnect()
        }
    } catch (e: Exception) {
        null
    }
}

/** Asks the server for its status and its AREAs. Never throws. Call it off the main thread. */
fun askServer(address: String, http: HttpGet = realHttpGet): ServerState {
    val base = address.trimEnd('/')
    return try {
        val ping = http.get("$base/ping") ?: return ServerState.Unreachable
        if (JSONObject(ping).optString("status") != "ok") return ServerState.Unreachable
        val list = JSONArray(http.get("$base/areas") ?: return ServerState.Unreachable)
        ServerState.Ok((0 until list.length()).map { i ->
            val area = list.getJSONObject(i)
            Area(area.getString("id"), area.getInt("everySeconds"), area.getString("message"))
        })
    } catch (e: Exception) {
        ServerState.Unreachable
    }
}
