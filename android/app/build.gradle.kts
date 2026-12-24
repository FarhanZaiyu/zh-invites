import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Release signing: read from keystore.properties (local) or environment variables (CI).
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun signingValue(key: String, env: String): String? =
    keystoreProps.getProperty(key)?.takeIf { it.isNotBlank() } ?: System.getenv(env)?.takeIf { it.isNotBlank() }

val releaseStoreFile = signingValue("storeFile", "ZHINV_KEYSTORE_FILE")
val hasReleaseSigning = releaseStoreFile != null && rootProject.file(releaseStoreFile).exists()

android {
    namespace = "com.zhinvites.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.zhinvites.app"
        minSdk = 26          // Android 8.0
        targetSdk = 36       // Latest Google Play target level
        versionCode = 4
        versionName = "1.2.0"
    }

    // Two apps from one project: the customer app and the private admin app.
    flavorDimensions += "app"
    productFlavors {
        create("customer") {
            dimension = "app"
            buildConfigField("String", "UPDATE_KEY", "\"\"")
            applicationId = "com.zhinvites.app"
            buildConfigField("String", "START_URL", "\"https://zh-invites.zhsurprise.workers.dev/\"")
            buildConfigField("String", "AUTH_SCHEME", "\"zhinvites\"")
            manifestPlaceholders["authScheme"] = "zhinvites"
        }
        create("admin") {
            dimension = "app"
            buildConfigField("String", "UPDATE_KEY", "\"\"")
            applicationId = "com.zhinvites.admin"
            buildConfigField("String", "START_URL", "\"https://zh-invites-admin.zhsurprise.workers.dev/\"")
            buildConfigField("String", "AUTH_SCHEME", "\"zhinvitesadmin\"")
            manifestPlaceholders["authScheme"] = "zhinvitesadmin"
        }
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = rootProject.file(releaseStoreFile!!)
                storePassword = signingValue("storePassword", "ZHINV_KEYSTORE_PASSWORD")
                keyAlias = signingValue("keyAlias", "ZHINV_KEY_ALIAS")
                keyPassword = signingValue("keyPassword", "ZHINV_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // Without the release key (not set up yet) the APK is signed with the debug key so it still installs.
            signingConfig = if (hasReleaseSigning) signingConfigs.getByName("release") else signingConfigs.getByName("debug")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.biometric:biometric:1.1.0")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.webkit:webkit:1.14.0")

}
