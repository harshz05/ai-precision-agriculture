/* AgriSense AI — Interactive Precision Agriculture Widgets (Vanilla JS) */
(function () {
    const CROP_TARGETS = {
        rice: { name: "Rice", n: 120, p: 60, k: 40, idealMoisture: 70 },
        wheat: { name: "Wheat", n: 100, p: 50, k: 40, idealMoisture: 55 },
        tomato: { name: "Tomato", n: 110, p: 70, k: 80, idealMoisture: 65 },
        maize: { name: "Maize", n: 130, p: 65, k: 50, idealMoisture: 60 },
        potato: { name: "Potato", n: 115, p: 80, k: 100, idealMoisture: 65 }
    };

    const WEATHER_SCENARIOS = [
        {
            temp: 31,
            humidity: 84,
            rainfall: "High (78% chance of heavy showers in 24h)",
            riskLevel: "High Fungal & Pest Risk",
            tips: [
                "Pause overhead irrigation to prevent leaf wetness.",
                "Inspect lower leaves for early Bacterial Spot or Leaf Blight.",
                "Ensure field drainage channels are clear before rainfall."
            ]
        },
        {
            temp: 26,
            humidity: 58,
            rainfall: "Low (12% chance of light drizzle)",
            riskLevel: "Low Risk — Optimal Growing Window",
            tips: [
                "Ideal conditions for foliar nutrient or neem-based preventive spray.",
                "Maintain regular drip irrigation schedule.",
                "Perform weekly leaf scan checks for early monitoring."
            ]
        },
        {
            temp: 36,
            humidity: 38,
            rainfall: "None (0% — Dry & Warm)",
            riskLevel: "Moderate Heat & Moisture Stress",
            tips: [
                "Irrigate early morning or late evening to minimize evaporation.",
                "Apply organic mulch to retain topsoil moisture.",
                "Monitor for sap-sucking pests like aphids and whiteflies."
            ]
        }
    ];

    function initNpkCalculator() {
        const form = document.getElementById("npkCalculatorForm");
        const output = document.getElementById("npkResult");
        if (!form || !output) return;

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            const cropKey = document.getElementById("calcCrop").value;
            const moisture = Number(document.getElementById("calcMoisture").value);
            const n = Number(document.getElementById("calcN").value);
            const p = Number(document.getElementById("calcP").value);
            const k = Number(document.getElementById("calcK").value);

            const target = CROP_TARGETS[cropKey] || CROP_TARGETS.wheat;
            const needN = Math.max(0, target.n - n);
            const needP = Math.max(0, target.p - p);
            const needK = Math.max(0, target.k - k);

            let irrigationAdvice = "";
            if (moisture < target.idealMoisture - 15) {
                irrigationAdvice = "Immediate irrigation recommended (25–30 mm) via drip or furrow.";
            } else if (moisture < target.idealMoisture) {
                irrigationAdvice = "Schedule light irrigation (15–20 mm) within 24 hours.";
            } else if (moisture <= target.idealMoisture + 10) {
                irrigationAdvice = "Soil moisture is optimal. Next check in 48 hours.";
            } else {
                irrigationAdvice = "Soil is over-saturated. Hold irrigation for 2–3 days and ensure drainage.";
            }

            const fertSummary = (needN + needP + needK === 0)
                ? "Current NPK levels meet target requirements. Maintain with organic compost."
                : `Apply ${needN} kg/ha Nitrogen, ${needP} kg/ha Phosphorus, and ${needK} kg/ha Potassium (split into 2 doses).`;

            output.innerHTML =
                `<strong>${target.name} Schedule:</strong><br>` +
                `<span>🌱 <strong>Fertilizer:</strong> ${fertSummary}</span><br>` +
                `<span>💧 <strong>Irrigation:</strong> ${irrigationAdvice}</span>`;
            output.style.display = "block";
        });
    }

    function initWeatherAdvisory() {
        const panel = document.getElementById("weatherAdvisoryContent");
        const btn = document.getElementById("refreshWeatherAdvisory");
        if (!panel) return;

        let index = 0;
        function render() {
            const s = WEATHER_SCENARIOS[index % WEATHER_SCENARIOS.length];
            const tipsHtml = s.tips.map(t => `<li>${t}</li>`).join("");
            panel.innerHTML =
                `<div><strong>Temperature:</strong> ${s.temp}°C &nbsp;|&nbsp; <strong>Humidity:</strong> ${s.humidity}%</div>` +
                `<div style="margin-top:6px;"><strong>Rainfall Alert:</strong> ${s.rainfall}</div>` +
                `<div style="margin-top:6px;"><strong>Advisory Status:</strong> ${s.riskLevel}</div>` +
                `<ul style="margin:8px 0 0 18px;padding:0;text-align:left;">${tipsHtml}</ul>`;
        }

        render();
        if (btn) {
            btn.addEventListener("click", function () {
                index += 1;
                render();
            });
        }
    }

    function initGuideVisualWidgets() {
        // A: Chemical vs. AI Precision Farming Comparison Slider
        const box = document.getElementById("compareSliderBox");
        const range = document.getElementById("compareRangeInput");
        const label = document.getElementById("compareSplitLabel");
        if (box && range) {
            const updateSplit = () => {
                const v = range.value;
                box.style.setProperty("--split", v + "%");
                if (label) label.textContent = v + "% Chemical / " + (100 - v) + "% AI";
            };
            range.addEventListener("input", updateSplit);
            updateSplit();
        }

        // B: 3D Flip Pest & Disease Remedy Cards
        document.querySelectorAll(".flip-card").forEach((card) => {
            const toggle = () => card.classList.toggle("flipped");
            card.addEventListener("click", toggle);
            card.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle();
                }
            });
        });

        // C: 4-Stage Smart Crop Monitoring Timeline
        const stages = Array.from(document.querySelectorAll("#cropTimelineGrid .timeline-stage"));
        const detail = document.getElementById("timelineStageDetail");
        const traceBtn = document.getElementById("traceCycleBtn");
        const STAGE_NOTES = [
            "<strong>Stage 1 Active — 🌱 Seed &amp; Soil Prep:</strong> Calibrate baseline Nitrogen, Phosphorus, Potassium, and soil moisture before sowing.",
            "<strong>Stage 2 Active — 💧 Precision Irrigation:</strong> Deliver targeted morning drip cycles only when root-zone moisture drops below threshold.",
            "<strong>Stage 3 Active — 🔬 AI Health Scan:</strong> Run weekly TensorFlow.js leaf scans to detect Bacterial Spot or Leaf Blight before spread.",
            "<strong>Stage 4 Active — 🧺 Sustainable Harvest:</strong> Harvest healthier crops while cutting projected water and chemical waste—earn Eco Rewards!"
        ];

        function activateStage(idx) {
            stages.forEach((s, i) => s.classList.toggle("active", i === idx));
            if (detail && STAGE_NOTES[idx]) detail.innerHTML = STAGE_NOTES[idx];
        }

        stages.forEach((s, i) => {
            s.addEventListener("click", () => activateStage(i));
        });

        if (traceBtn && stages.length) {
            let timer = null;
            traceBtn.addEventListener("click", () => {
                if (timer) clearInterval(timer);
                let idx = 0;
                activateStage(0);
                timer = setInterval(() => {
                    idx += 1;
                    if (idx >= stages.length) {
                        clearInterval(timer);
                        timer = null;
                        if (window.AgriSenseStore && typeof window.AgriSenseStore.launchEmojiConfetti === "function") {
                            window.AgriSenseStore.launchEmojiConfetti(16);
                        }
                        return;
                    }
                    activateStage(idx);
                }, 900);
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        initNpkCalculator();
        initWeatherAdvisory();
        initGuideVisualWidgets();
    });
})();
