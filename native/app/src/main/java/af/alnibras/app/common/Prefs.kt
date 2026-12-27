package af.alnibras.app.common

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking

private val Context.store: DataStore<Preferences> by preferencesDataStore(name = "nibras")

/** Remembered settings (the web's localStorage) kept in DataStore as JSON strings. */
class Prefs(private val ctx: Context) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val pending = HashMap<String, Job>()

    fun get(key: String): String? = runBlocking { ctx.store.data.first()[stringPreferencesKey(key)] }

    /** debounced write */
    fun put(key: String, value: String?, delayMs: Long = 250) {
        synchronized(pending) {
            pending[key]?.cancel()
            pending[key] = scope.launch {
                if (delayMs > 0) delay(delayMs)
                ctx.store.edit { if (value == null) it.remove(stringPreferencesKey(key)) else it[stringPreferencesKey(key)] = value }
            }
        }
    }
}
