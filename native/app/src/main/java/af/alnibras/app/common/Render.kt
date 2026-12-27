package af.alnibras.app.common

import android.content.Context
import android.graphics.Bitmap
import androidx.core.content.res.ResourcesCompat
import af.alnibras.app.R
import kotlinx.coroutines.asCoroutineDispatcher
import java.util.concurrent.Executors

/** one background thread for all poster drawing, so previews never race each other */
val RenderThread = Executors.newSingleThreadExecutor { r -> Thread(r, "poster-render").apply { priority = Thread.NORM_PRIORITY } }.asCoroutineDispatcher()

private var fontsCache: Fonts? = null
fun appFonts(ctx: Context): Fonts = fontsCache ?: Fonts(
    ResourcesCompat.getFont(ctx, R.font.bahij_janna_regular) ?: android.graphics.Typeface.DEFAULT,
    ResourcesCompat.getFont(ctx, R.font.bahij_janna_bold) ?: android.graphics.Typeface.DEFAULT_BOLD
).also { fontsCache = it }
/** tests load the TTFs from disk */
fun setAppFonts(f: Fonts) { fontsCache = f }

/** two bitmaps per size: draw into the one that is not on screen */
class BufferPool {
    private val map = HashMap<String, Array<Bitmap?>>()
    @Volatile var shown: Bitmap? = null
    fun pick(w: Int, h: Int): Bitmap {
        val k = "${w}x$h"
        val arr = map.getOrPut(k) { arrayOfNulls(2) }
        for (i in 0..1) {
            val b = arr[i]
            if (b == null) { val n = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); arr[i] = n; return n }
            if (b !== shown) return b
        }
        return arr[0]!!
    }
}
