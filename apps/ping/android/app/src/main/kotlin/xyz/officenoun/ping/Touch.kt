package xyz.officenoun.ping

import android.content.Context
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator

/** What a ping feels like in the hand. A phone with no motor, or with touch feedback turned off, stays still. */
class Touch(context: Context) {
    @Suppress("DEPRECATION")
    private val motor: Vibrator? = (context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator)?.takeIf { it.hasVibrator() }

    private fun buzz(effect: VibrationEffect) {
        val motor = motor ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                motor.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH))
            } else {
                motor.vibrate(effect)
            }
        } catch (_: Exception) {
        }
    }

    fun tap() = buzz(VibrationEffect.createOneShot(28, 160))

    fun long() = buzz(VibrationEffect.createWaveform(longArrayOf(0, 40, 70, 90), intArrayOf(0, 150, 0, 220), -1))

    /** One mark of the lamp: short and light for a dot, longer and firmer for a dash. */
    fun mark(long: Boolean) = buzz(VibrationEffect.createOneShot(if (long) 110 else 35, if (long) 255 else 110))
}
