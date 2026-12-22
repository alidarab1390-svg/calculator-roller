import java.util.Base64

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// Optional fixed signing key, so every new APK installs as an update over the old one.
// Set these as GitHub repository secrets: TANKHAH_KEYSTORE_B64, TANKHAH_KEYSTORE_PASSWORD,
// TANKHAH_KEY_ALIAS, TANKHAH_KEY_PASSWORD. Without them the APK is signed with a debug key.
val ksB64: String? = System.getenv("TANKHAH_KEYSTORE_B64")?.takeIf { it.isNotBlank() }
val ksFile = layout.buildDirectory.file("signing/release.jks").get().asFile
if (ksB64 != null) {
    ksFile.parentFile.mkdirs()
    ksFile.writeBytes(Base64.getMimeDecoder().decode(ksB64))
}

android {
    namespace = "ir.tankhah.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "ir.tankhah.app"
        minSdk = 24
        targetSdk = 35
        versionCode = (System.getenv("GITHUB_RUN_NUMBER")?.toIntOrNull() ?: 1)
        versionName = "1.0." + (System.getenv("GITHUB_RUN_NUMBER") ?: "0")
    }

    val ciKs = System.getenv("TANKHAH_CI_KEYSTORE")?.let { file(it) }?.takeIf { it.exists() }
    signingConfigs {
        if (ksB64 != null) {
            create("fixed") {
                storeFile = ksFile
                storePassword = System.getenv("TANKHAH_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("TANKHAH_KEY_ALIAS")
                keyPassword = System.getenv("TANKHAH_KEY_PASSWORD")
            }
        } else if (ciKs != null) {
            // Key made and cached by the GitHub workflow; not a secret, it only keeps updates installable.
            create("fixed") {
                storeFile = ciKs
                storePassword = "android"
                keyAlias = "tankhah"
                keyPassword = "android"
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("fixed") ?: signingConfigs.getByName("debug")
        }
    }

    // lite: no SMS permission, so Play Protect does not block the install; bank SMS come in by Share or paste.
    // full: also reads the bank's SMS by itself (some phones block installing it).
    flavorDimensions += "sms"
    productFlavors {
        create("lite") {
            dimension = "sms"
            buildConfigField("boolean", "SMS_PERMISSION", "false")
        }
        create("full") {
            dimension = "sms"
            buildConfigField("boolean", "SMS_PERMISSION", "true")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { compose = true; buildConfig = true }
    packaging { resources.excludes += "/META-INF/{AL2.0,LGPL2.1}" }
}

dependencies {
    val bom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(bom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("io.coil-kt:coil-compose:2.7.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}
