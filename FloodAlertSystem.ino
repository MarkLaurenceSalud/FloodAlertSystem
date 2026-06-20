
#include <WiFi.h>
#include <HTTPClient.h>
#include "secrets.h"

// ... (rest of your code remains the same)
const int sensor1 = 12;
const int sensor2 = 27;
const int sensor3 = 14;

int lastLevel = 0;

// Helper function to handle WiFi connection
void connectWiFi() {
  Serial.println("\nInitializing WiFi...");
  
  // 1. Re-initialize WiFi Mode cleanly
  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  WiFi.disconnect(true, true);
  delay(1000); 

  // 2. Perform the Wi-Fi scan FIRST before attempting any connection
  Serial.println("\n🔍 Performing pre-connection scan of nearby 2.4GHz WiFi networks...");
  int n = WiFi.scanNetworks();
  
  if (n < 0) {
    if (n == -2) {
      Serial.println("❌ Scan failed (WIFI_SCAN_FAILED). The Wi-Fi chip might be underpowered.");
    } else if (n == -1) {
      Serial.println("❌ Scan is already running in the background.");
    } else {
      Serial.printf("❌ Scan error code: %d\n", n);
    }
  } else if (n == 0) {
    Serial.println("❌ Pre-connection scan found 0 networks! The Wi-Fi receiver/antenna trace may be damaged.");
  } else {
    Serial.printf("✅ Pre-connection scan found %d networks:\n", n);
    for (int i = 0; i < n; ++i) {
      Serial.printf("  [%d] SSID: \"%s\" | RSSI: %d dBm | Channel: %d\n",
                    i + 1,
                    WiFi.SSID(i).c_str(),
                    WiFi.RSSI(i),
                    WiFi.channel(i));
    }
  }
  Serial.println("--------------------------------------------------\n");

  // 3. Now attempt to connect to your home WiFi
  WiFi.mode(WIFI_STA);
  delay(100);

  Serial.print("Connecting directly to home WiFi: ");
  Serial.println(WIFI_SSID);
  
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  WiFi.setSleep(false); // Keep radio active for stability
  
  int attempt = 0;
  // Try connecting for 30 seconds
  while (WiFi.status() != WL_CONNECTED && attempt < 60) {
    delay(500);
    Serial.print(".");
    
    if (attempt % 6 == 0) {
      Serial.print("[Status: ");
      Serial.print(WiFi.status());
      Serial.print("]");
    }
    attempt++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Connected Successfully!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n❌ Failed to connect after 30 seconds.");
    Serial.print("Final WiFi Status Code: ");
    Serial.println(WiFi.status());
  }
}

// Helper function to convert level integer to status string and upload to Firebase
void updateFirebase(int level) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected. Skipping cloud upload.");
    return;
  }

  // Determine status string
  String status = "NORMAL";
  if (level == 1) status = "LEVEL 1 ALERT";
  else if (level == 2) status = "LEVEL 2 ALERT";
  else if (level == 3) status = "CRITICAL";

  HTTPClient http;
  
  // Format target REST URL: database URL + path + .json
  String url = String(FIREBASE_HOST) + "flood_status.json";
  if (String(FIREBASE_AUTH) != "") {
    url += "?auth=" + String(FIREBASE_AUTH);
  }

  http.begin(url);
  http.addHeader("Content-Type", "application/json");

  // Format payload as JSON
  String jsonPayload = "{\"level\":" + String(level) + 
                       ",\"status\":\"" + status + "\"}";

  int httpCode = http.PUT(jsonPayload);
  
  if (httpCode > 0) {
    Serial.print("Firebase updated! Response code: ");
    Serial.println(httpCode);
  } else {
    Serial.print("Firebase update failed: ");
    Serial.println(http.errorToString(httpCode).c_str());
  }
  
  http.end();
}

void setup() {
  Serial.begin(115200);

  pinMode(sensor1, INPUT_PULLUP);
  pinMode(sensor2, INPUT_PULLUP);
  pinMode(sensor3, INPUT_PULLUP);

  Serial.println("Flood Monitoring System Started...");
  
  // Connect to WiFi network
  connectWiFi();
  
  // Send initial normal state to Firebase on boot
  updateFirebase(0);
}

void loop() {

  int s1 = digitalRead(sensor1);
  int s2 = digitalRead(sensor2);
  int s3 = digitalRead(sensor3);

  int currentLevel = 0;

  // Determine flood level
  if (s1 == HIGH) currentLevel = 1;
  if (s1 == HIGH && s2 == HIGH) currentLevel = 2;
  if (s1 == HIGH && s2 == HIGH && s3 == HIGH) currentLevel = 3;

  // Movement Detection
  if (currentLevel > lastLevel) {
    Serial.println("⬆️ WATER LEVEL RISING");
  }
  else if (currentLevel < lastLevel) {
    Serial.println("⬇️ WATER LEVEL RECEDING");
  }

  // Display Status
  switch (currentLevel) {
    case 0:
      Serial.println("✅ NORMAL: No Flood Detected");
      break;

    case 1:
      Serial.println("⚠️ LEVEL 1 ALERT: Low Flood Warning");
      break;

    case 2:
      Serial.println("⚠️⚠️ LEVEL 2 ALERT: Medium Flood Warning");
      break;

    case 3:
      Serial.println("🚨 LEVEL 3 ALERT: Critical Flood! Evacuate!");
      break;
  }

  // Debug sensor values
  Serial.print("S1=");
  Serial.print(s1);
  Serial.print(" S2=");
  Serial.print(s2);
  Serial.print(" S3=");
  Serial.print(s3);
  Serial.println();

  Serial.println("------------------------");

  // ================= CLOUD SYNC =================
  // Update Firebase database if the flood level changes
  if (currentLevel != lastLevel) {
    updateFirebase(currentLevel);
  }

  lastLevel = currentLevel;

  delay(1000);
}