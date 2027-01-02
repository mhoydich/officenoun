package xyz.officenoun.ping.core

/**
 * Just enough JSON to read public/ping/vectors.json in a test, so the rules need nothing but Kotlin.
 * Objects come back as maps, arrays as lists, whole numbers as Long, and null as null.
 */
class MiniJson private constructor(private val text: String) {
    private var at = 0

    companion object {
        fun read(text: String): Any? {
            val reader = MiniJson(text)
            val found = reader.value()
            reader.space()
            require(reader.at == text.length) { "something is left over at ${reader.at}" }
            return found
        }
    }

    private fun space() {
        while (at < text.length && text[at] in " \t\r\n") at++
    }

    private fun value(): Any? {
        space()
        require(at < text.length) { "it ends too soon" }
        return when (text[at]) {
            '{' -> thing()
            '[' -> list()
            '"' -> string()
            't' -> word("true", true)
            'f' -> word("false", false)
            'n' -> word("null", null)
            else -> number()
        }
    }

    private fun word(spelled: String, means: Any?): Any? {
        require(text.startsWith(spelled, at)) { "not $spelled at $at" }
        at += spelled.length
        return means
    }

    private fun thing(): Map<String, Any?> {
        val out = LinkedHashMap<String, Any?>()
        at++
        space()
        if (text[at] == '}') { at++; return out }
        while (true) {
            space()
            val key = string()
            space()
            require(text[at] == ':') { "no colon at $at" }
            at++
            out[key] = value()
            space()
            if (text[at] == ',') { at++; continue }
            require(text[at] == '}') { "no closing brace at $at" }
            at++
            return out
        }
    }

    private fun list(): List<Any?> {
        val out = ArrayList<Any?>()
        at++
        space()
        if (text[at] == ']') { at++; return out }
        while (true) {
            out.add(value())
            space()
            if (text[at] == ',') { at++; continue }
            require(text[at] == ']') { "no closing bracket at $at" }
            at++
            return out
        }
    }

    private fun string(): String {
        require(text[at] == '"') { "no string at $at" }
        at++
        val out = StringBuilder()
        while (true) {
            val ch = text[at++]
            when (ch) {
                '"' -> return out.toString()
                '\\' -> when (val next = text[at++]) {
                    'n' -> out.append('\n')
                    'r' -> out.append('\r')
                    't' -> out.append('\t')
                    'b' -> out.append('\b')
                    'f' -> out.append('\u000C')
                    'u' -> { out.append(text.substring(at, at + 4).toInt(16).toChar()); at += 4 }
                    else -> out.append(next)
                }
                else -> out.append(ch)
            }
        }
    }

    private fun number(): Any {
        val from = at
        while (at < text.length && text[at] in "+-0123456789.eE") at++
        val written = text.substring(from, at)
        require(written.isNotEmpty()) { "nothing readable at $from" }
        return written.toLongOrNull() ?: written.toDouble()
    }
}
