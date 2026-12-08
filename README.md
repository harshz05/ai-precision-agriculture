# 🌱 AgriSense AI — AI in Precision Agriculture

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)
![TensorFlow.js](https://img.shields.io/badge/TensorFlow.js-FF6F00?style=flat-square&logo=tensorflow&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow?style=flat-square&logo=javascript)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)

**AgriSense AI** is a precision agriculture web platform that empowers farmers and agronomists with browser-based AI leaf disease detection, smart NPK & irrigation dosage planning, weather & pest risk advisories, and real-time crop health tracking.

---

## 🎯 Core Problem Areas Addressed

1. **Improper Water & Fertilizer Usage**  
   Over-irrigation and imbalanced NPK application waste resources and degrade soil health. AgriSense AI provides a Smart NPK & Irrigation Dosage Calculator tailored to crop type, soil moisture, and nutrient levels.
2. **Early Crop Disease Detection**  
   Delayed diagnosis leads to severe yield loss. Using TensorFlow.js and Teachable Machine, AgriSense AI analyzes leaf images directly in the browser to detect diseases early with confidence scores and treatment guidance.
3. **Unpredictable Weather Risks**  
   Sudden temperature shifts, high humidity, and unseasonal rainfall trigger pest and fungal outbreaks. AgriSense AI surfaces weather & pest risk advisories with actionable preventive tips.
4. **Real-Time Crop Monitoring**  
   Farmers need continuous visibility into field health. AgriSense AI tracks scan history, disease trends, and daily farm advisories in a unified dashboard.

---

## 🚀 Features

- 🌿 **AI-Powered Leaf Disease Detection** — Instant browser-based inference using TensorFlow.js
- 💧 **Smart NPK & Irrigation Dosage Calculator** — Custom fertilizer and watering schedules based on crop, moisture, and N-P-K inputs
- 🌦️ **Weather & Pest Risk Advisory** — Simulated/live temperature, humidity, rainfall alerts, and preventive measures
- 📊 **Confidence Score & Probability Charts** — Visual breakdown of model predictions
- 📜 **Scan History & Analytics** — Persistent tracking of past scans and field health
- 📱 **Responsive Farmer-Friendly UI** — Works seamlessly on desktop and mobile browsers

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6)
- **AI / ML:** TensorFlow.js, Teachable Machine Image Model
- **Visualization:** Chart.js
- **Backend:** Node.js (`server.js`)

---

## 📂 Project Structure

```text
ai-precision-agriculture/
├── model/
│   ├── model.json
│   ├── metadata.json
│   └── weights.bin
├── data/
├── index.html          # Main Dashboard
├── scan.html           # AI Leaf Scanner
├── ai.html             # AI Smart Crop Advisor & Calculators
├── guide.html          # Disease Guide & Interactive Tools
├── history.html        # Scan History & Analytics
├── about.html          # Project Overview & Core Problems
├── contact.html        # Contact Form
├── login.html          # User Login
├── signup.html         # User Registration
├── pro.css             # Application Styles
├── pro.js              # Core Application Logic
├── server.js           # Node.js Backend Server
└── README.md
```

---

## ⚙️ How It Works

1. **Scan:** Upload or capture a crop leaf image in `scan.html` or `ai.html`.
2. **Analyze:** The TensorFlow.js model classifies the leaf condition in real time.
3. **Advise:** Review confidence scores, treatment steps, and preventive measures.
4. **Optimize:** Use the Smart NPK & Irrigation Calculator and Weather & Pest Risk Advisory to plan daily field operations.

---

## 👥 Developers

- **Vanshika Sharma**
- **Harsh Gupta**
