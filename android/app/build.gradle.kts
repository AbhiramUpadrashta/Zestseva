plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}
android {
    namespace = "com.mrzestaro.zestseva"
    compileSdk = 34
    defaultConfig {
        applicationId = "com.mrzestaro.zestseva"
        minSdk = 24
        targetSdk = 34
        versionCode = (System.getenv("ZS_VERSION_CODE") ?: "1").toInt()
        versionName = System.getenv("ZS_VERSION") ?: "1.0.0"
    }
    signingConfigs {
        create("release") {
            storeFile = file("../zestseva.jks")
            storePassword = System.getenv("ZS_KS_PASS") ?: ""
            keyAlias = "zestseva"
            keyPassword = System.getenv("ZS_KS_PASS") ?: ""
        }
    }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.getByName("release") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
}
