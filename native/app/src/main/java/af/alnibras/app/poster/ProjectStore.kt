package af.alnibras.app.poster

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** Poster projects kept on this phone (the web keeps them in IndexedDB). Unpinned ones expire 24 h after their last change. */
class ProjectStore(ctx: Context) {
    val root = File(ctx.filesDir, "projects").apply { mkdirs() }
    val media = File(ctx.filesDir, "media").apply { mkdirs() }

    class Meta(val json: JSONObject) {
        val id: String get() = json.optString("id")
        val created: Long get() = json.optLong("created")
        val updated: Long get() = json.optLong("updated")
        val pinned: Boolean get() = json.optBoolean("pinned")
        val headline: String get() = json.optString("headline")
    }

    fun dir(id: String) = File(root, id)
    fun thumb(id: String) = File(dir(id), "thumb.jpg")

    fun all(): List<Meta> = (root.listFiles() ?: emptyArray()).mapNotNull { d ->
        try { Meta(JSONObject(File(d, "meta.json").readText())) } catch (_: Throwable) { null }
    }

    fun get(id: String): Meta? = try { Meta(JSONObject(File(dir(id), "meta.json").readText())) } catch (_: Throwable) { null }

    fun put(m: JSONObject) {
        val d = dir(m.getString("id")); d.mkdirs()
        val tmp = File(d, "meta.json.tmp"); tmp.writeText(m.toString()); tmp.renameTo(File(d, "meta.json"))
    }

    /** copy a media file into the project folder (once) and return its new path */
    fun adopt(id: String, path: String?): String? {
        if (path == null) return null
        val f = File(path); if (!f.exists()) return null
        val d = dir(id); d.mkdirs()
        if (f.parentFile?.absolutePath == d.absolutePath) return f.absolutePath
        val t = File(d, f.name)
        if (!t.exists()) f.copyTo(t, overwrite = true)
        return t.absolutePath
    }

    fun delete(id: String) { dir(id).deleteRecursively() }

    fun setPinned(id: String, on: Boolean) {
        val m = get(id) ?: return
        m.json.put("pinned", on)
        if (!on) m.json.put("updated", System.currentTimeMillis())
        put(m.json)
    }

    fun purgeExpired(): List<Meta> {
        val now = System.currentTimeMillis()
        val list = all()
        val dead = list.filter { !it.pinned && now - it.updated > DAY }
        dead.forEach { delete(it.id) }
        // tidy loose picks older than a day that no project uses
        (media.listFiles() ?: emptyArray()).forEach { if (now - it.lastModified() > DAY * 2) it.delete() }
        return list.filter { it !in dead }
    }

    companion object {
        const val DAY = 24L * 3600 * 1000
        fun photosJson(p: Array<PhotoSlot>, files: List<String?>): JSONArray = JSONArray().apply {
            p.forEachIndexed { i, s ->
                val f = files.getOrNull(i)
                if (f == null) put(JSONObject.NULL) else put(JSONObject().apply {
                    put("file", f); put("name", s.name); put("zoom", s.zoom.toDouble()); put("px", s.px.toDouble()); put("py", s.py.toDouble())
                })
            }
        }
    }
}
