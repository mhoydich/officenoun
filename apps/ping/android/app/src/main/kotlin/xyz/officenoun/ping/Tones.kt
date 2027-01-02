package xyz.officenoun.ping

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.pow
import kotlin.math.sin

/**
 * Every sound is made here from a sine wave. Nothing is recorded, and there's no echo on a signal.
 * It plays at the media volume, which is what the volume keys change while Ping is open.
 */
class Tones {
    private class Note(val hz: Double, val at: Double, val length: Double, val loud: Double)

    private val players: ExecutorService = Executors.newFixedThreadPool(4) { work ->
        Thread(work, "ping-tones").apply { isDaemon = true }
    }

    /** One ping, or several in a row, each starting so many seconds in. */
    fun ping(vararg at: Double) {
        val starts = if (at.isEmpty()) doubleArrayOf(0.0) else at
        play(starts.flatMap { listOf(Note(880.0, it, 0.34, 0.22), Note(1320.0, it, 0.2, 0.07)) })
    }

    fun long() {
        play(listOf(Note(660.0, 0.0, 0.3, 0.2), Note(880.0, 0.22, 0.6, 0.22), Note(1320.0, 0.22, 0.3, 0.06)))
    }

    fun beep(seconds: Double) {
        play(listOf(Note(700.0, 0.0, max(0.06, seconds), 0.18)))
    }

    private fun play(notes: List<Note>) {
        players.execute {
            var track: AudioTrack? = null
            try {
                val total = notes.maxOf { it.at + it.length }
                val samples = ShortArray((total * RATE).toInt() + RATE / 50)
                for (i in samples.indices) {
                    val now = i.toDouble() / RATE
                    var sample = 0.0
                    for (note in notes) {
                        val t = now - note.at
                        if (t < 0 || t >= note.length) continue
                        // Up to full in eight thousandths of a second, then dying away to nothing by the end.
                        val gain = if (t < 0.008) {
                            0.0001 * (note.loud / 0.0001).pow(t / 0.008)
                        } else {
                            note.loud * (0.0001 / note.loud).pow((t - 0.008) / max(0.001, note.length - 0.008))
                        }
                        sample += sin(2 * PI * note.hz * t) * gain
                    }
                    samples[i] = (sample.coerceIn(-1.0, 1.0) * Short.MAX_VALUE).toInt().toShort()
                }
                track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build(),
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(RATE)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build(),
                    )
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .setBufferSizeInBytes(samples.size * 2)
                    .build()
                track.write(samples, 0, samples.size)
                track.play()
                Thread.sleep((total * 1000).toLong() + 120)
            } catch (_: Exception) {
                // A phone that can't make the sound still shows the ping and lets it be felt.
            } finally {
                try {
                    track?.release()
                } catch (_: Exception) {
                }
            }
        }
    }

    private companion object {
        const val RATE = 44_100
    }
}
