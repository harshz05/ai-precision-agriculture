/* AgriSense AI — Persistent LocalStorage Store for Performance, Eco Rewards & Field Health */
(function (global) {
    const STORAGE_KEY = "agrisense_eco_state_v1";

    function buildDefaultCalendar() {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = now.getDate();
        const items = [];

        for (let d = 1; d <= daysInMonth; d++) {
            const isRecommended = d % 3 === 1;
            const isMonitoring = d % 7 === 0;
            const completed = d < today && (isRecommended || isMonitoring) && d % 2 === 1;
            let status = "normal";
            if (completed) status = "completed";
            else if (isRecommended && d >= today) status = "recommended";
            else if (isMonitoring) status = "monitoring";

            items.push({
                day: d,
                recommended: isRecommended,
                monitoring: isMonitoring,
                completed: completed,
                status: status,
                note: isRecommended
                    ? "Recommended precision drip irrigation (18 mm)"
                    : isMonitoring
                        ? "Weekly crop leaf & pest monitoring scan"
                        : "Soil moisture check & routine observation"
            });
        }
        return items;
    }

    function getDefaultState() {
        return {
            farmer: {
                name: "Vanshika Sharma",
                initials: "VS",
                farm: "AgriSense Farm Block A",
                crop: "Tomato & Wheat"
            },
            metrics: {
                waterConservation: 78,
                irrigationAccuracy: 82,
                cropCare: 76,
                consistency: 74,
                lastWeekScore: 71
            },
            fieldHealthScore: 84,
            greenPoints: 340,
            estWaterSavedLiters: 460,
            sustainableActivities: 5,
            aiRecommendationsFollowed: 8,
            streakDays: 6,
            performanceHistory: [62, 66, 69, 71, 74, 78],
            unlockedBadges: ["green_farmer"],
            challenges: [
                {
                    id: "save_200l",
                    title: "Save 200 litres of water",
                    description: "Use drip scheduling & avoid over-watering to reach 200L estimated savings.",
                    current: 150,
                    target: 200,
                    step: 50,
                    unit: "L (est.)",
                    reward: 75,
                    completed: false
                },
                {
                    id: "avoid_unnecessary",
                    title: "Avoid unnecessary irrigation",
                    description: "Skip irrigation cycles when soil moisture is already in the optimal range.",
                    current: 3,
                    target: 4,
                    step: 1,
                    unit: "cycles",
                    reward: 60,
                    completed: false
                },
                {
                    id: "follow_ai_7d",
                    title: "Follow AI recommendations for 7 days",
                    description: "Apply AgriSense AI disease, NPK, or weather advisories daily.",
                    current: 5,
                    target: 7,
                    step: 1,
                    unit: "days",
                    reward: 100,
                    completed: false
                },
                {
                    id: "soil_moisture",
                    title: "Maintain suitable soil moisture",
                    description: "Keep root-zone moisture within 50%–70% target window.",
                    current: 4,
                    target: 5,
                    step: 1,
                    unit: "checks",
                    reward: 65,
                    completed: false
                }
            ],
            rewardHistory: [
                { id: 1, text: "Unlocked 🌱 Green Farmer badge", points: 50, date: "2 days ago" },
                { id: 2, text: "Followed AI Leaf Blight preventive spray", points: 30, date: "Yesterday" },
                { id: 3, text: "Completed precision drip cycle", points: 25, date: "Today" }
            ],
            activityHistory: [
                { id: 1, action: "Precision drip irrigation (18 mm)", impact: "Est. 140L saved", date: "Today" },
                { id: 2, action: "TensorFlow.js leaf health scan", impact: "Healthy check", date: "Yesterday" },
                { id: 3, action: "Balanced NPK top-dressing", impact: "+12% nutrient efficiency", date: "2 days ago" }
            ],
            calendarDays: buildDefaultCalendar(),
            calcConfig: {
                acres: 4,
                traditionalLitersPerDay: 4200,
                costPer1000L: 18
            }
        };
    }

    const BADGE_DEFS = [
        {
            id: "water_saver",
            icon: "💧",
            name: "Water Saver",
            requirement: "500L est. water saved",
            check: (s) => s.estWaterSavedLiters >= 500
        },
        {
            id: "green_farmer",
            icon: "🌱",
            name: "Green Farmer",
            requirement: "5+ sustainable farming activities",
            check: (s) => s.sustainableActivities >= 5
        },
        {
            id: "smart_irrigator",
            icon: "🏆",
            name: "Smart Irrigator",
            requirement: "10 AI recommendations followed",
            check: (s) => s.aiRecommendationsFollowed >= 10
        },
        {
            id: "consistent_farmer",
            icon: "🔥",
            name: "Consistent Farmer",
            requirement: "7-day active streak",
            check: (s) => s.streakDays >= 7
        },
        {
            id: "eco_champion",
            icon: "🌍",
            name: "Eco Champion",
            requirement: "Performance Score 85+",
            check: (s) => computePerformanceScore(s) >= 85
        }
    ];

    function computePerformanceScore(state) {
        const m = state.metrics;
        const raw = (m.waterConservation * 0.30) +
                    (m.irrigationAccuracy * 0.25) +
                    (m.cropCare * 0.25) +
                    (m.consistency * 0.20);
        return Math.min(100, Math.max(0, Math.round(raw)));
    }

    function getLevelInfo(points) {
        if (points >= 900) {
            return { name: "Platinum", min: 900, next: null, progress: 100 };
        }
        if (points >= 500) {
            return { name: "Gold", min: 500, next: 900, progress: Math.round(((points - 500) / 400) * 100) };
        }
        if (points >= 200) {
            return { name: "Silver", min: 200, next: 500, progress: Math.round(((points - 200) / 300) * 100) };
        }
        return { name: "Beginner", min: 0, next: 200, progress: Math.round((points / 200) * 100) };
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                const def = getDefaultState();
                saveState(def);
                return def;
            }
            const parsed = JSON.parse(raw);
            return Object.assign(getDefaultState(), parsed);
        } catch (_e) {
            return getDefaultState();
        }
    }

    function saveState(state) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_e) {
            // Ignore storage quota issues
        }
        return state;
    }

    function evaluateBadges(state) {
        const newlyUnlocked = [];
        BADGE_DEFS.forEach((b) => {
            if (!state.unlockedBadges.includes(b.id) && b.check(state)) {
                state.unlockedBadges.push(b.id);
                state.greenPoints += 50;
                state.rewardHistory.unshift({
                    id: Date.now() + Math.random(),
                    text: `Unlocked ${b.icon} ${b.name} badge`,
                    points: 50,
                    date: "Just now"
                });
                newlyUnlocked.push(b);
            }
        });
        if (state.rewardHistory.length > 20) state.rewardHistory.length = 20;
        return newlyUnlocked;
    }

    function logAction({ points = 25, waterSaved = 0, aiFollowed = false, activityText = "", rewardText = "" }) {
        const state = loadState();
        const prevLevel = getLevelInfo(state.greenPoints).name;

        state.greenPoints += points;
        state.estWaterSavedLiters += waterSaved;
        state.sustainableActivities += 1;
        if (aiFollowed) {
            state.aiRecommendationsFollowed += 1;
            state.metrics.irrigationAccuracy = Math.min(100, state.metrics.irrigationAccuracy + 2);
        }
        if (waterSaved > 0) {
            state.metrics.waterConservation = Math.min(100, state.metrics.waterConservation + 2);
        }
        state.metrics.cropCare = Math.min(100, state.metrics.cropCare + 1);
        state.metrics.consistency = Math.min(100, state.metrics.consistency + 2);
        state.streakDays = Math.min(30, state.streakDays + 1);

        const newScore = computePerformanceScore(state);
        state.performanceHistory[state.performanceHistory.length - 1] = newScore;

        if (rewardText) {
            state.rewardHistory.unshift({
                id: Date.now(),
                text: rewardText,
                points: points,
                date: "Just now"
            });
        }
        if (activityText) {
            state.activityHistory.unshift({
                id: Date.now(),
                action: activityText,
                impact: waterSaved > 0 ? `Est. ${waterSaved}L saved` : `+${points} Green Pts`,
                date: "Just now"
            });
            if (state.activityHistory.length > 15) state.activityHistory.length = 15;
        }

        const newlyUnlocked = evaluateBadges(state);
        const nextLevel = getLevelInfo(state.greenPoints).name;
        saveState(state);

        return {
            state,
            newlyUnlocked,
            leveledUp: prevLevel !== nextLevel ? nextLevel : null
        };
    }

    function advanceChallenge(challengeId) {
        const state = loadState();
        const ch = state.challenges.find((c) => c.id === challengeId);
        if (!ch || ch.completed) {
            return { state, completedChallenge: null, newlyUnlocked: [], leveledUp: null };
        }

        const prevLevel = getLevelInfo(state.greenPoints).name;
        ch.current = Math.min(ch.target, ch.current + ch.step);
        let completedChallenge = null;

        if (ch.current >= ch.target) {
            ch.completed = true;
            completedChallenge = ch;
            state.greenPoints += ch.reward;
            if (ch.id === "save_200l") state.estWaterSavedLiters += 50;
            state.metrics.waterConservation = Math.min(100, state.metrics.waterConservation + 3);
            state.metrics.consistency = Math.min(100, state.metrics.consistency + 3);
            state.rewardHistory.unshift({
                id: Date.now(),
                text: `Completed challenge: ${ch.title}`,
                points: ch.reward,
                date: "Just now"
            });
        } else {
            state.greenPoints += 10;
            state.rewardHistory.unshift({
                id: Date.now(),
                text: `Progress on "${ch.title}"`,
                points: 10,
                date: "Just now"
            });
        }

        state.sustainableActivities += 1;
        const newlyUnlocked = evaluateBadges(state);
        const nextLevel = getLevelInfo(state.greenPoints).name;
        saveState(state);

        return {
            state,
            completedChallenge,
            newlyUnlocked,
            leveledUp: prevLevel !== nextLevel ? nextLevel : null
        };
    }

    function toggleCalendarDay(dayNumber) {
        const state = loadState();
        const dayObj = state.calendarDays.find((d) => d.day === dayNumber);
        if (!dayObj) return { state, earnedPoints: 0, newlyUnlocked: [] };

        let earnedPoints = 0;
        let newlyUnlocked = [];
        if (!dayObj.completed) {
            dayObj.completed = true;
            dayObj.status = "completed";
            earnedPoints = 20;
            state.greenPoints += earnedPoints;
            state.estWaterSavedLiters += 35;
            state.sustainableActivities += 1;
            state.metrics.consistency = Math.min(100, state.metrics.consistency + 2);
            state.rewardHistory.unshift({
                id: Date.now(),
                text: `Completed calendar task (Day ${dayNumber})`,
                points: earnedPoints,
                date: "Just now"
            });
            state.activityHistory.unshift({
                id: Date.now(),
                action: `Calendar Day ${dayNumber}: ${dayObj.note}`,
                impact: "Est. 35L saved",
                date: "Just now"
            });
            newlyUnlocked = evaluateBadges(state);
        }
        saveState(state);
        return { state, earnedPoints, newlyUnlocked };
    }

    function updateFieldHealthScore(score) {
        const state = loadState();
        state.fieldHealthScore = Math.min(100, Math.max(0, Math.round(score)));
        saveState(state);
        return state;
    }

    function updateCalcConfig(acres, traditionalLitersPerDay, costPer1000L) {
        const state = loadState();
        state.calcConfig = {
            acres: Number(acres) || 4,
            traditionalLitersPerDay: Number(traditionalLitersPerDay) || 4200,
            costPer1000L: Number(costPer1000L) || 18
        };
        saveState(state);
        return state;
    }

    function createSampleDiseasedLeafDataUrl() {
        const c = document.createElement("canvas");
        c.width = 224;
        c.height = 224;
        const ctx = c.getContext("2d");

        // Soft botanical background
        ctx.fillStyle = "#e8f5e9";
        ctx.fillRect(0, 0, 224, 224);

        // Leaf body
        ctx.save();
        ctx.translate(112, 114);
        ctx.rotate(-0.35);
        const grad = ctx.createLinearGradient(-60, -85, 60, 85);
        grad.addColorStop(0, "#2e7d32");
        grad.addColorStop(0.55, "#388e3c");
        grad.addColorStop(1, "#4caf50");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -90);
        ctx.bezierCurveTo(68, -45, 72, 48, 0, 92);
        ctx.bezierCurveTo(-72, 48, -68, -45, 0, -90);
        ctx.fill();

        // Midrib and lateral veins
        ctx.strokeStyle = "#81c784";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -85);
        ctx.lineTo(0, 98);
        ctx.stroke();

        ctx.lineWidth = 1.6;
        for (let y = -55; y <= 55; y += 22) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.quadraticCurveTo(22, y - 8, 42, y - 16);
            ctx.moveTo(0, y);
            ctx.quadraticCurveTo(-22, y - 8, -42, y - 16);
            ctx.stroke();
        }

        // Blight / spot lesions with yellow halos
        const spots = [
            { x: -18, y: -22, r: 12 },
            { x: 22, y: 8, r: 15 },
            { x: -10, y: 34, r: 11 },
            { x: 14, y: -42, r: 9 },
            { x: -28, y: 12, r: 8 }
        ];
        spots.forEach((s) => {
            ctx.fillStyle = "rgba(249, 168, 37, 0.72)";
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r + 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#5d4037";
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#3e2723";
            ctx.beginPath();
            ctx.arc(s.x + 2, s.y - 1, s.r * 0.55, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();

        return c.toDataURL("image/png");
    }

    function setFarmerProfile({ name, email, crop }) {
        const state = loadState();
        const cleanName = String(name || "").trim();
        if (cleanName) {
            state.farmer.name = cleanName;
            const parts = cleanName.split(/\s+/).filter(Boolean);
            state.farmer.initials = parts.length >= 2
                ? (parts[0][0] + parts[1][0]).toUpperCase()
                : cleanName.slice(0, 2).toUpperCase();
        }
        if (email) {
            state.farmer.email = String(email).trim();
        }
        if (crop) {
            state.farmer.crop = String(crop).trim();
        }
        saveState(state);
        return state;
    }

    function launchEmojiConfetti(count) {
        const emojis = ["🌱", "🍓", "🥬", "🍅", "🍃", "💧"];
        const total = count || 24;
        if (!document.getElementById("khetiEmojiConfettiStyle")) {
            const st = document.createElement("style");
            st.id = "khetiEmojiConfettiStyle";
            st.textContent = "@keyframes fall{0%{transform:translateY(-20px) rotate(0deg);opacity:1;}85%{opacity:1;}100%{transform:translateY(105vh) rotate(540deg);opacity:0;}}.emoji-confetti-piece{position:fixed;top:-32px;z-index:10005;pointer-events:none;user-select:none;animation:fall 2.4s cubic-bezier(0.22,0.61,0.36,1) forwards;}";
            document.head.appendChild(st);
        }
        for (let i = 0; i < total; i++) {
            const el = document.createElement("span");
            el.className = "emoji-confetti-piece";
            el.textContent = emojis[i % emojis.length];
            el.style.left = (Math.random() * 96 + 2) + "vw";
            el.style.animationDelay = (Math.random() * 0.45) + "s";
            el.style.fontSize = (22 + Math.floor(Math.random() * 12)) + "px";
            document.body.appendChild(el);
            setTimeout(() => el.remove(), 2900);
        }
    }

    const LANG_KEY = "agrisense_lang";
    const THEME_KEY = "agrisense_theme";

    const HI_DICT = {
        "Dashboard": "डैशबोर्ड",
        "Scan": "स्कैन",
        "AI Analysis": "एआई विश्लेषण",
        "Eco Rewards": "इको रिवॉर्ड्स",
        "History": "इतिहास",
        "Guide": "गाइड",
        "About": "परिचय",
        "Contact": "संपर्क",
        "Admin": "एडमिन",
        "Login": "लॉगिन",
        "Signup": "साइनअप",
        "AI for Smarter, Precision Agriculture": "स्मार्ट और सटीक कृषि के लिए एआई",
        "Early leaf disease detection, smart NPK & irrigation scheduling, weather & pest risk advisories, and Eco Rewards — built for modern farms.": "प्रारंभिक पत्ती रोग पहचान, स्मार्ट एनपीके और सिंचाई योजना, मौसम सलाह और इको रिवॉर्ड्स — आधुनिक खेतों के लिए।",
        "📷 Scan Crop Leaf": "📷 पत्ती स्कैन करें",
        "🧪 AI Field Analysis": "🧪 एआई खेत विश्लेषण",
        "🏆 Eco Rewards": "🏆 इको रिवॉर्ड्स",
        "📘 Crop Guide": "📘 फसल गाइड",
        "START AI ANALYSIS": "एआई विश्लेषण शुरू करें",
        "High-accuracy disease detection for field teams": "खेतों के लिए सटीक फसल रोग पहचान",
        "Use live scan or upload mode to generate actionable diagnosis in seconds.": "सेकंडों में सटीक निदान के लिए लाइव स्कैन या फोटो अपलोड का उपयोग करें।",
        "Disease Knowledge Guide": "फसल रोग ज्ञान गाइड",
        "Quick reference for symptoms, causes, and preventive action.": "लक्षणों, कारणों और रोकथाम के उपायों की त्वरित जानकारी।",
        "🏆 Eco Rewards & Sustainability Hub": "🏆 इको रिवॉर्ड्स और सस्टेनेबिलिटी हब",
        "About AgriSense AI": "एग्रीसेंस एआई के बारे में",
        "Scan History": "स्कैन इतिहास",
        "Contact Support": "सहायता संपर्क",
        "Farmer Signup": "किसान साइनअप",
        "Create Account": "खाता बनाएं",
        "Welcome Back to Smart Crop Operations": "स्मार्ट फसल संचालन में आपका स्वागत है",
        "Create Your Digital Crop Health Workspace": "अपना डिजिटल फसल स्वास्थ्य कार्यक्षेत्र बनाएं",
        "Start Live Scan": "लाइव स्कैन शुरू करें",
        "📁 Upload Leaf Photo": "📁 पत्ती की फोटो अपलोड करें",
        "🧪 Try Sample Diseased Leaf": "🧪 नमूना रोगग्रस्त पत्ती आज़माएं",
        "Calculate Schedule": "शेड्यूल की गणना करें",
        "Simulate Next Forecast": "अगला पूर्वानुमान देखें",
        "Open Eco Rewards →": "इको रिवॉर्ड्स खोलें →",
        "Check Field Health →": "खेत स्वास्थ्य जांचें →",
        "AI in Precision Agriculture": "प्रिसिशन कृषि में एआई",
        "▶ Trace Cycle": "▶ चक्र देखें"
    };

    function applyLanguage(lang) {
        const isHi = lang === "hi";
        localStorage.setItem(LANG_KEY, lang);

        const selectors = [
            ".nav-link",
            ".ai-topbar nav a",
            ".kheti-hero-banner h1", ".kheti-hero-banner p", ".hero-pill-btn",
            ".hero h1", ".hero p",
            ".eco-hero h1", ".eco-hero p",
            ".scan-hero-inner h2", ".scan-hero-inner p",
            ".page-header h1", ".page-header p",
            ".auth-showcase h1",
            ".app-title", ".app-subtitle",
            ".btn-primary", ".search-cta", "#scanBtn span:last-child",
            "#uploadBtn", "#sampleLeafBtn", "#refreshWeatherAdvisory", "#traceCycleBtn"
        ];

        document.querySelectorAll(selectors.join(",")).forEach((el) => {
            if (!el.dataset.enText) {
                el.dataset.enText = el.textContent.trim();
            }
            const en = el.dataset.enText;
            if (isHi && HI_DICT[en]) {
                el.textContent = HI_DICT[en];
            } else {
                el.textContent = en;
            }
        });

        const toggleBtn = document.getElementById("khetiLangToggle");
        if (toggleBtn) {
            toggleBtn.textContent = isHi ? "🇬🇧 English" : "🇮🇳 हिंदी";
        }
    }

    function applyTheme(theme) {
        const isDark = theme === "dark";
        document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
        localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
        const themeBtn = document.getElementById("khetiThemeToggle");
        if (themeBtn) {
            themeBtn.textContent = isDark ? "☀️ Light" : "🌙 Dark";
        }
    }

    function injectFloatingProduceIcons() {
        const heroes = document.querySelectorAll(".scan-hero-inner, .eco-hero, .header, .auth-showcase, .page-header");
        const icons = ["🍅", "🌱", "🥬", "💧", "🌾"];
        const positions = [
            { top: "12%", left: "5%", delay: "0s" },
            { top: "18%", right: "7%", delay: "1.0s" },
            { bottom: "14%", left: "12%", delay: "2.0s" },
            { bottom: "16%", right: "14%", delay: "0.6s" },
            { top: "46%", right: "3%", delay: "1.5s" }
        ];
        heroes.forEach((hero) => {
            if (hero.querySelector(".floating-produce-layer")) return;
            hero.classList.add("kheti-hero-float-host");
            const layer = document.createElement("div");
            layer.className = "floating-produce-layer";
            icons.forEach((ico, idx) => {
                const span = document.createElement("span");
                span.className = "floating-produce-item";
                span.textContent = ico;
                const pos = positions[idx % positions.length];
                Object.assign(span.style, {
                    top: pos.top || "",
                    bottom: pos.bottom || "",
                    left: pos.left || "",
                    right: pos.right || "",
                    animationDelay: pos.delay
                });
                layer.appendChild(span);
            });
            hero.prepend(layer);
        });
    }

    function initKhetiEnhancements() {
        if (window.self !== window.top) return;

        const navContainer = document.querySelector(".topbar .nav-links") || document.querySelector("#aiTopbar nav");
        if (navContainer && !document.getElementById("khetiLangToggle")) {
            const btn = document.createElement("button");
            btn.id = "khetiLangToggle";
            btn.type = "button";
            btn.className = "lang-toggle-btn";
            btn.textContent = "🇮🇳 हिंदी";
            btn.addEventListener("click", () => {
                const cur = localStorage.getItem(LANG_KEY) || "en";
                applyLanguage(cur === "en" ? "hi" : "en");
            });
            navContainer.appendChild(btn);

            const themeBtn = document.createElement("button");
            themeBtn.id = "khetiThemeToggle";
            themeBtn.type = "button";
            themeBtn.className = "lang-toggle-btn";
            themeBtn.textContent = "🌙 Dark";
            themeBtn.addEventListener("click", () => {
                const cur = localStorage.getItem(THEME_KEY) || "light";
                applyTheme(cur === "dark" ? "light" : "dark");
            });
            navContainer.appendChild(themeBtn);
        }

        injectFloatingProduceIcons();
        applyTheme(localStorage.getItem(THEME_KEY) || "light");
        const savedLang = localStorage.getItem(LANG_KEY) || "en";
        if (savedLang === "hi") {
            applyLanguage("hi");
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initKhetiEnhancements);
    } else {
        initKhetiEnhancements();
    }

    global.AgriSenseStore = {
        BADGE_DEFS,
        getState: loadState,
        saveState,
        setFarmerProfile,
        computePerformanceScore,
        getLevelInfo,
        logAction,
        advanceChallenge,
        toggleCalendarDay,
        updateFieldHealthScore,
        updateCalcConfig,
        createSampleDiseasedLeafDataUrl,
        launchEmojiConfetti
    };
})(window);
