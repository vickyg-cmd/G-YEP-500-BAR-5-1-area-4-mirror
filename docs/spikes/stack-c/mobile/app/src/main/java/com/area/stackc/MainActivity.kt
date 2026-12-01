package com.area.stackc

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { MaterialTheme { Surface { StatusScreen() } } }
    }
}

@Composable
fun StatusScreen() {
    // 10.0.2.2 is the computer, seen from the Android emulator.
    var address by remember { mutableStateOf("http://10.0.2.2:8080") }
    var state by remember { mutableStateOf<ServerState?>(null) }
    var checking by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    Column(
        modifier = Modifier.safeDrawingPadding().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("AREA, stack C", style = MaterialTheme.typography.headlineMedium)
        OutlinedTextField(
            value = address,
            onValueChange = { address = it },
            label = { Text("Server address") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
        Button(enabled = !checking, onClick = {
            checking = true
            scope.launch {
                state = withContext(Dispatchers.IO) { askServer(address) }
                checking = false
            }
        }) { Text("Check") }
        val status = when {
            checking -> "Checking…"
            state is ServerState.Ok -> "Server: ok"
            state == ServerState.Unreachable -> "Server: unreachable"
            else -> ""
        }
        Text(status, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
        (state as? ServerState.Ok)?.let { ok ->
            Text("Saved AREAs", style = MaterialTheme.typography.titleMedium)
            if (ok.areas.isEmpty()) Text("No AREA saved yet.")
            ok.areas.forEach { Text("Every ${it.everySeconds} s: ${it.message}") }
        }
    }
}
