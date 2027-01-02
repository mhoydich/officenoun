import org.jetbrains.kotlin.gradle.dsl.JvmTarget

// The rules, with no Android in them, so they can be tested on any machine.
plugins {
    id("org.jetbrains.kotlin.jvm")
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}

tasks.test {
    useJUnit()
    // The worked examples every Ping has to reproduce. They live with the web page.
    val vectors = rootProject.file("../../../public/ping/vectors.json")
    inputs.file(vectors)
    systemProperty("ping.vectors", vectors.path)
    testLogging {
        events("passed", "failed", "skipped")
        showStandardStreams = true
    }
}
