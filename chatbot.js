/* AgriSense AI — Global Floating Agronomy Assistant ('AgriBot AI') */
(function () {
    // Do not render floating chatbot inside hidden iframes (e.g., scan.html's aiEngine)
    if (window.self !== window.top) return;

    const STYLES = `
        #agribot-launcher {
            position: fixed;
            bottom: 22px;
            right: 22px;
            z-index: 9998;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 12px 18px;
            border-radius: 999px;
            border: none;
            background: linear-gradient(135deg, #176a3f, #114d2d);
            color: #ffffff;
            font-family: "Manrope", "Segoe UI", sans-serif;
            font-weight: 700;
            font-size: 14px;
            cursor: pointer;
            box-shadow: 0 12px 28px rgba(17, 77, 45, 0.32);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        #agribot-launcher:hover {
            transform: translateY(-2px);
            box-shadow: 0 16px 34px rgba(17, 77, 45, 0.42);
        }
        #agribot-panel {
            position: fixed;
            bottom: 80px;
            right: 22px;
            width: 350px;
            max-width: calc(100vw - 28px);
            max-height: 500px;
            z-index: 9999;
            background: #ffffff;
            border: 1px solid rgba(23, 106, 63, 0.22);
            border-radius: 18px;
            box-shadow: 0 22px 50px rgba(10, 39, 23, 0.22);
            display: none;
            flex-direction: column;
            overflow: hidden;
            font-family: "Manrope", "Segoe UI", sans-serif;
        }
        #agribot-panel.open {
            display: flex;
        }
        .agribot-header {
            background: linear-gradient(135deg, #176a3f, #114d2d);
            color: #ffffff;
            padding: 13px 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        .agribot-header h4 {
            margin: 0;
            font-size: 15px;
            font-weight: 800;
        }
        .agribot-header small {
            display: block;
            font-size: 11px;
            opacity: 0.85;
        }
        .agribot-close {
            background: rgba(255, 255, 255, 0.18);
            border: none;
            color: #fff;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            cursor: pointer;
            font-size: 15px;
            line-height: 28px;
            text-align: center;
        }
        .agribot-chips {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            padding: 10px 12px;
            background: #f2f9f4;
            border-bottom: 1px solid rgba(23, 106, 63, 0.12);
        }
        .agribot-chip {
            border: 1px solid rgba(23, 106, 63, 0.25);
            background: #ffffff;
            color: #176a3f;
            border-radius: 999px;
            padding: 5px 10px;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            transition: background 0.15s ease;
        }
        .agribot-chip:hover {
            background: #dcf2e3;
        }
        .agribot-messages {
            flex: 1;
            overflow-y: auto;
            padding: 12px;
            display: flex;
            flex-direction: column;
            gap: 9px;
            background: #fafdfb;
            min-height: 200px;
            max-height: 280px;
        }
        .agribot-msg {
            padding: 9px 12px;
            border-radius: 12px;
            font-size: 13px;
            line-height: 1.45;
            max-width: 88%;
            word-wrap: break-word;
        }
        .agribot-msg.bot {
            align-self: flex-start;
            background: #eaf6ee;
            color: #102015;
            border-bottom-left-radius: 4px;
        }
        .agribot-msg.user {
            align-self: flex-end;
            background: #176a3f;
            color: #ffffff;
            border-bottom-right-radius: 4px;
        }
        .agribot-input-row {
            display: flex;
            gap: 8px;
            padding: 10px 12px;
            border-top: 1px solid rgba(23, 106, 63, 0.14);
            background: #ffffff;
        }
        .agribot-input-row input {
            flex: 1;
            padding: 8px 11px;
            border-radius: 10px;
            border: 1px solid rgba(23, 106, 63, 0.25);
            font-size: 13px;
            outline: none;
        }
        .agribot-input-row button {
            padding: 8px 13px;
            border-radius: 10px;
            border: none;
            background: #176a3f;
            color: #fff;
            font-weight: 700;
            font-size: 13px;
            cursor: pointer;
        }
    `;

    function getSmartResponse(query) {
        const q = query.toLowerCase();

        if (q.includes("blight") || q.includes("spot") || q.includes("disease") || q.includes("leaf")) {
            return "🌿 <strong>Leaf Blight & Disease Care:</strong><br>• Prune heavily infected lower leaves immediately.<br>• Apply copper-based fungicide or neem oil spray (5 ml/L) in early morning.<br>• Switch to drip irrigation to keep foliage dry and improve airflow.<br>• Use our <a href='scan.html' style='color:#176a3f;font-weight:700;'>AI Leaf Scanner</a> for instant diagnosis.";
        }
        if (q.includes("npk") || q.includes("fertilizer") || q.includes("nitrogen") || q.includes("phosphorus") || q.includes("potassium")) {
            return "🧪 <strong>Smart NPK Guidelines:</strong><br>• <strong>Tomato:</strong> 110-70-80 kg/ha (split N into 2–3 doses).<br>• <strong>Wheat:</strong> 100-50-40 kg/ha.<br>• <strong>Rice:</strong> 120-60-40 kg/ha.<br>• Always test soil moisture first—open <a href='ai.html' style='color:#176a3f;font-weight:700;'>AI Analysis</a> or <a href='guide.html' style='color:#176a3f;font-weight:700;'>Guide</a> to calculate exact dosage.";
        }
        if (q.includes("irrigat") || q.includes("water") || q.includes("moisture") || q.includes("schedule")) {
            return "💧 <strong>Irrigation Scheduling Tips:</strong><br>• Irrigate when root-zone moisture drops below 50%–55% (65% for Tomato/Potato).<br>• Early morning (5–8 AM) drip irrigation cuts evaporation losses by ~30%.<br>• Check your <a href='rewards.html' style='color:#176a3f;font-weight:700;'>Smart Farming Calendar</a> <a class="nav-link" href="organic.html">Organic Hub</a> to mark cycles complete and earn Green Points!";
        }
        if (q.includes("point") || q.includes("badge") || q.includes("reward") || q.includes("score") || q.includes("eco")) {
            if (window.AgriSenseStore) {
                const s = window.AgriSenseStore.getState();
                const lvl = window.AgriSenseStore.getLevelInfo(s.greenPoints);
                const perf = window.AgriSenseStore.computePerformanceScore(s);
                return `🏆 <strong>Your Eco Rewards Status:</strong><br>• <strong>Green Points:</strong> ${s.greenPoints} pts (${lvl.name} Level)<br>• <strong>Performance Score:</strong> ${perf}/100<br>• <strong>Badges Unlocked:</strong> ${s.unlockedBadges.length}/5<br>• <strong>Est. Water Saved:</strong> ${s.estWaterSavedLiters} L<br>Visit <a href='rewards.html' style='color:#176a3f;font-weight:700;'>Eco Rewards Hub</a> <a class="nav-link" href="organic.html">Organic Hub</a> to complete challenges!`;
            }
            return "🏆 Earn Green Points by completing weekly irrigation challenges, following AI recommendations, and marking Smart Calendar tasks on <a href='rewards.html' style='color:#176a3f;font-weight:700;'>Eco Rewards</a> <a class="nav-link" href="organic.html">Organic Hub</a>!";
        }
        if (q.includes("weather") || q.includes("humidity") || q.includes("rain")) {
            return "🌦️ <strong>Weather & Pest Advisory:</strong><br>When humidity exceeds 75% at 26–30°C, fungal blight risk spikes. Avoid evening watering and inspect leaf undersides. View live Field Health & Weather on <a href='ai.html' style='color:#176a3f;font-weight:700;'>AI Analysis</a>.";
        }
        return "🌱 I'm <strong>AgriBot AI</strong>! Ask me about <em>Leaf Blight treatment</em>, <em>NPK fertilizer ratios</em>, <em>irrigation scheduling</em>, <em>weather risks</em>, or your <em>Green Points & badges</em>.";
    }

    function initChatbot() {
        const styleEl = document.createElement("style");
        styleEl.textContent = STYLES;
        document.head.appendChild(styleEl);

        const launcher = document.createElement("button");
        launcher.id = "agribot-launcher";
        launcher.type = "button";
        launcher.innerHTML = "<span>🌿</span><span>AgriBot AI</span>";

        const panel = document.createElement("div");
        panel.id = "agribot-panel";
        panel.innerHTML = `
            <div class="agribot-header">
                <div>
                    <h4>🤖 AgriBot AI</h4>
                    <small>Precision Agronomy Assistant</small>
                </div>
                <button class="agribot-close" type="button" aria-label="Close chat">✕</button>
            </div>
            <div class="agribot-chips">
                <button class="agribot-chip" type="button" data-q="Leaf Blight treatment">Leaf Blight treatment</button>
                <button class="agribot-chip" type="button" data-q="NPK fertilizer ratios">NPK fertilizer ratios</button>
                <button class="agribot-chip" type="button" data-q="Irrigation scheduling">Irrigation scheduling</button>
                <button class="agribot-chip" type="button" data-q="Green Points & badges">Green Points &amp; badges</button>
            </div>
            <div class="agribot-messages" id="agribotMessages">
                <div class="agribot-msg bot">Hello! I'm <strong>AgriBot AI</strong>. Tap a quick topic above or ask any agronomy question.</div>
            </div>
            <form class="agribot-input-row" id="agribotForm">
                <input id="agribotInput" type="text" placeholder="Ask about crops, NPK, irrigation..." required>
                <button type="submit">Send</button>
            </form>
        `;

        document.body.appendChild(launcher);
        document.body.appendChild(panel);

        const messagesEl = panel.querySelector("#agribotMessages");
        const inputEl = panel.querySelector("#agribotInput");

        function appendMsg(html, role) {
            const div = document.createElement("div");
            div.className = `agribot-msg ${role}`;
            div.innerHTML = html;
            messagesEl.appendChild(div);
            messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        function handleQuery(text) {
            const clean = text.trim();
            if (!clean) return;
            appendMsg(clean.replace(/</g, "&lt;"), "user");
            const reply = getSmartResponse(clean);
            setTimeout(() => appendMsg(reply, "bot"), 180);
        }

        launcher.addEventListener("click", () => {
            panel.classList.toggle("open");
            if (panel.classList.contains("open")) inputEl.focus();
        });

        panel.querySelector(".agribot-close").addEventListener("click", () => {
            panel.classList.remove("open");
        });

        panel.querySelectorAll(".agribot-chip").forEach((chip) => {
            chip.addEventListener("click", () => {
                handleQuery(chip.getAttribute("data-q"));
            });
        });

        panel.querySelector("#agribotForm").addEventListener("submit", (e) => {
            e.preventDefault();
            const val = inputEl.value;
            inputEl.value = "";
            handleQuery(val);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initChatbot);
    } else {
        initChatbot();
    }
})();
