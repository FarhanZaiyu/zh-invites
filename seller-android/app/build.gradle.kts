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

val releaseStoreFile = signingValue("storeFile", "ZHSELL_KEYSTORE_FILE")
val hasReleaseSigning = releaseStoreFile != null && rootProject.file(releaseStoreFile).exists()

android {
    namespace = "com.zhinvites.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.zhcreative.seller"
        minSdk = 26          // Android 8.0
        targetSdk = 36       // Latest Google Play target level
        versionCode = 1
        versionName = "1.0.0"
    }

    // Two apps from one project: the customer app and the private admin app.
    flavorDimensions += "app"
    productFlavors {
        create("customer") {
            dimension = "app"
            applicationId = "com.zhcreative.seller"
            buildConfigField("String", "START_URL", "\"https://zh-seller.zhsurprise.workers.dev/\"")
            buildConfigField("String", "AUTH_SCHEME", "\"zhseller\"")
            manifestPlaceholders["authScheme"] = "zhseller"
        }
        create("admin") {
            dimension = "app"
            applicationId = "com.zhcreative.seller.admin"
            buildConfigField("String", "START_URL", "\"https://zh-seller-admin.zhsurprise.workers.dev/\"")
            buildConfigField("String", "AUTH_SCHEME", "\"zhselleradmin\"")
            manifestPlaceholders["authScheme"] = "zhselleradmin"
        }
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = rootProject.file(releaseStoreFile!!)
                storePassword = signingValue("storePassword", "ZHSELL_KEYSTORE_PASSWORD")
                keyAlias = signingValue("keyAlias", "ZHSELL_KEY_ALIAS")
                keyPassword = signingValue("keyPassword", "ZHSELL_KEY_PASSWORD")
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
            // No key means an unsigned APK, never a debug-signed one, so updates always install.
            signingConfig = if (hasReleaseSigning) signingConfigs.getByName("release") else null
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
    implementation("androidx.work:work-runtime-ktx:2.10.1")

}
