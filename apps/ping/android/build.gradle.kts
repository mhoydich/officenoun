// Ping for Android. The versions are set here once, for both parts:
//   core  the rules, in plain Kotlin with no Android in it
//   app   the screens, in Jetpack Compose
plugins {
    id("com.android.application") version "8.13.2" apply false
    id("org.jetbrains.kotlin.android") version "2.2.20" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.20" apply false
    id("org.jetbrains.kotlin.jvm") version "2.2.20" apply false
}
