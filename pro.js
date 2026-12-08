(function () {
    const API_BASE = "";
    let googleClientId = "";
    const staticGoogleClientId = String(window.KRISHI_GOOGLE_CLIENT_ID || "").trim();

    function getHistory() {
        try {
            return JSON.parse(localStorage.getItem("scanHistory")) || [];
        } catch (_e) {
            return [];
        }
    }

    function getAuthToken() {
        return localStorage.getItem("krishiToken") || "";
    }

    function isOfflineAdmin() {
        return getAuthToken() === "offline-admin-token";
    }

    function authHeaders() {
        const token = getAuthToken();
        return token ? { Authorization: "Bearer " + token } : {};
    }

    async function safeJsonFetch(url, options) {
        try {
            const res = await fetch(url, options);
            const data = await res.json();
            return { ok: res.ok, status: res.status, data };
        } catch (_e) {
            return { ok: false, status: 0, data: null };
        }
    }

    function setActiveNav() {
        const page = document.body.getAttribute("data-page");
        if (!page) return;
        document.querySelectorAll(".nav-link").forEach(function (link) {
            if (link.getAttribute("data-nav") === page) {
                link.classList.add("active");
            }
        });
    }

    function animateNumber(el, target) {
        if (!el) return;
        const end = Number(target || 0);
        const start = 0;
        const duration = 700;
        const startTime = performance.now();

        function step(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(start + (end - start) * eased);
            el.textContent = String(value);
            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    }

    function renderDashboardStats() {
        const totalEl = document.getElementById("kpiTotal");
        if (!totalEl) return;

        const history = getHistory();
        const diseaseCount = history.filter(function (h) {
            return h.disease && h.disease !== "Healthy";
        }).length;

        animateNumber(totalEl, history.length);
        animateNumber(document.getElementById("kpiDisease"), diseaseCount);
        animateNumber(document.getElementById("kpiHealthy"), Math.max(0, history.length - diseaseCount));

        const recent = document.getElementById("recentScans");
        recent.innerHTML = "";
        if (!history.length) {
            recent.innerHTML = "<li>No scans yet. Start from Scan page.</li>";
            return;
        }

        history.slice(0, 5).forEach(function (item) {
            const li = document.createElement("li");
            li.innerHTML = "<strong>" + item.disease + "</strong> - " + item.confidence + "% <span class='muted'>at " + item.time + "</span>";
            recent.appendChild(li);
        });
    }

    function renderHistoryPage() {
        const tableBody = document.getElementById("historyTableBody");
        if (!tableBody) return;

        const history = getHistory();
        tableBody.innerHTML = "";

        if (!history.length) {
            const row = document.createElement("tr");
            row.innerHTML = "<td colspan='4'>No scan history yet. Run scan first.</td>";
            tableBody.appendChild(row);
            return;
        }

        history.forEach(function (item, index) {
            const row = document.createElement("tr");
            row.innerHTML = "<td>" + (index + 1) + "</td><td><span class='badge'>" + item.disease + "</span></td><td>" + item.confidence + "%</td><td>" + item.time + "</td>";
            tableBody.appendChild(row);
        });
    }

    function bindContactForm() {
        const form = document.getElementById("contactForm");
        if (!form) return;

        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            const payload = {
                name: document.getElementById("cName").value,
                email: document.getElementById("cEmail").value,
                type: document.getElementById("cType").value,
                message: document.getElementById("cMessage").value,
                at: new Date().toISOString()
            };

            const apiRes = await safeJsonFetch(API_BASE + "/api/messages", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!apiRes.ok) {
                let messages = [];
                try {
                    messages = JSON.parse(localStorage.getItem("contactMessages")) || [];
                } catch (_err) {
                    messages = [];
                }
                messages.unshift(payload);
                localStorage.setItem("contactMessages", JSON.stringify(messages));
            }

            form.reset();
            const note = document.getElementById("contactNote");
            note.textContent = "Message submitted successfully.";
        });
    }

    const FARMERS_STORE_KEY = "agrisense_farmers_v1";
    const AUTH_BANNER_KEY = "agrisense_auth_banner";

    function getLocalFarmers() {
        try {
            const list = JSON.parse(localStorage.getItem(FARMERS_STORE_KEY));
            if (Array.isArray(list) && list.length > 0) return list;
        } catch (_e) {
            // Fall through to default seed
        }
        const seed = [
            {
                id: "demo-farmer-1",
                name: "Vanshika Sharma",
                email: "farmer@agrisense.ai",
                aadhar: "123456789012",
                password: "demo123",
                role: "farmer",
                provider: "local"
            }
        ];
        localStorage.setItem(FARMERS_STORE_KEY, JSON.stringify(seed));
        return seed;
    }

    function saveLocalFarmers(list) {
        localStorage.setItem(FARMERS_STORE_KEY, JSON.stringify(list));
    }

    function syncFarmerSession(user, token, bannerMessage, redirectTarget) {
        localStorage.setItem("krishiToken", token);
        localStorage.setItem("krishiUser", JSON.stringify(user));
        if (window.AgriSenseStore && typeof window.AgriSenseStore.setFarmerProfile === "function" && user.role !== "admin") {
            window.AgriSenseStore.setFarmerProfile({ name: user.name, email: user.email });
        }
        if (bannerMessage) {
            localStorage.setItem(AUTH_BANNER_KEY, bannerMessage);
        }
        setTimeout(function () {
            window.location.href = redirectTarget || "index.html";
        }, 450);
    }

    function bindLoginForm() {
        const form = document.getElementById("loginForm");
        if (!form) return;

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            const rawIdentifier = document.getElementById("loginIdentifier").value.trim();
            const lowerIdentifier = rawIdentifier.toLowerCase();
            const digitsIdentifier = rawIdentifier.replace(/\D/g, "");
            const password = document.getElementById("loginPassword").value;
            const msg = document.getElementById("loginMsg");

            if ((lowerIdentifier === "admin@krishi.ai" || lowerIdentifier === "admin@agrisense.ai") && password === "admin123") {
                const adminUser = {
                    id: "offline-admin-1",
                    name: "AgriSense Admin",
                    email: lowerIdentifier,
                    role: "admin",
                    provider: "local"
                };
                if (msg) {
                    msg.style.color = "#176a3f";
                    msg.textContent = "Admin login successful. Redirecting...";
                }
                syncFarmerSession(adminUser, "offline-admin-token", "", "admin.html");
                return;
            }

            const farmers = getLocalFarmers();
            const matched = farmers.find(function (f) {
                const emailMatch = f.email && f.email.toLowerCase() === lowerIdentifier;
                const aadharMatch = digitsIdentifier && f.aadhar && f.aadhar === digitsIdentifier;
                return (emailMatch || aadharMatch) && f.password === password;
            });

            if (!matched) {
                if (msg) {
                    msg.style.color = "#b71c1c";
                    msg.textContent = "Invalid Email/Aadhaar or password. Try demo: farmer@agrisense.ai / demo123";
                }
                return;
            }

            if (msg) {
                msg.style.color = "#176a3f";
                msg.textContent = "Welcome back, " + matched.name + "! Redirecting to dashboard...";
            }
            syncFarmerSession(
                {
                    id: matched.id,
                    name: matched.name,
                    email: matched.email,
                    aadhar: matched.aadhar || "",
                    role: matched.role || "farmer",
                    provider: matched.provider || "local"
                },
                "local-farmer-token-" + Date.now(),
                "Welcome back, " + matched.name + "! You are logged in.",
                "index.html"
            );
        });
    }

    function bindSignupForm() {
        const form = document.getElementById("signupForm");
        if (!form) return;

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            const name = document.getElementById("signupName").value.trim();
            const email = document.getElementById("signupEmail").value.trim();
            const aadhar = document.getElementById("signupAadhar").value.replace(/\D/g, "");
            const password = document.getElementById("signupPassword").value;
            const msg = document.getElementById("signupMsg");

            if (!name || !email || !password) {
                if (msg) {
                    msg.style.color = "#b71c1c";
                    msg.textContent = "Please fill in all required fields.";
                }
                return;
            }

            const farmers = getLocalFarmers();
            const existingIdx = farmers.findIndex(function (f) {
                return f.email && f.email.toLowerCase() === email.toLowerCase();
            });

            const newFarmer = {
                id: "farmer-" + Date.now(),
                name: name,
                email: email,
                aadhar: aadhar,
                password: password,
                role: "farmer",
                provider: "local",
                createdAt: new Date().toISOString()
            };

            if (existingIdx >= 0) {
                farmers[existingIdx] = Object.assign({}, farmers[existingIdx], newFarmer);
            } else {
                farmers.push(newFarmer);
            }
            saveLocalFarmers(farmers);

            if (msg) {
                msg.style.color = "#176a3f";
                msg.textContent = "Account created for " + name + "! Redirecting to dashboard...";
            }
            form.reset();
            syncFarmerSession(
                {
                    id: newFarmer.id,
                    name: newFarmer.name,
                    email: newFarmer.email,
                    aadhar: newFarmer.aadhar,
                    role: "farmer",
                    provider: "local"
                },
                "local-farmer-token-" + Date.now(),
                "Account created successfully! Welcome to AgriSense AI, " + name + ".",
                "index.html"
            );
        });
    }

    function bindSocialSignupButtons() {
        const buttons = document.querySelectorAll("[data-social-provider]");
        if (!buttons.length) return;

        const DEMO_OAUTH_PROFILES = {
            google: { name: "Vanshika Sharma", email: "vanshika.google@agrisense.ai" },
            microsoft: { name: "Harsh Gupta", email: "harsh.microsoft@agrisense.ai" },
            facebook: { name: "Aarav Patel", email: "aarav.facebook@agrisense.ai" }
        };

        buttons.forEach(function (btn) {
            btn.addEventListener("click", function () {
                const provider = (btn.getAttribute("data-social-provider") || "google").toLowerCase();
                const label = provider.charAt(0).toUpperCase() + provider.slice(1);
                const profile = DEMO_OAUTH_PROFILES[provider] || DEMO_OAUTH_PROFILES.google;
                const msgTarget = document.getElementById("loginMsg") || document.getElementById("signupMsg");

                const farmers = getLocalFarmers();
                let demoUser = farmers.find(function (f) {
                    return f.email && f.email.toLowerCase() === profile.email.toLowerCase();
                });

                if (!demoUser) {
                    demoUser = {
                        id: "demo-" + provider + "-" + Date.now(),
                        name: profile.name,
                        email: profile.email,
                        aadhar: "",
                        password: "",
                        role: "farmer",
                        provider: provider,
                        verifiedDemo: true,
                        createdAt: new Date().toISOString()
                    };
                    farmers.push(demoUser);
                    saveLocalFarmers(farmers);
                }

                if (msgTarget) {
                    msgTarget.style.color = "#176a3f";
                    msgTarget.textContent = "Verified " + label + " demo sign-in successful! Redirecting...";
                }

                syncFarmerSession(
                    {
                        id: demoUser.id,
                        name: demoUser.name,
                        email: demoUser.email,
                        aadhar: demoUser.aadhar || "",
                        role: "farmer",
                        provider: provider,
                        verifiedDemo: true
                    },
                    "demo-" + provider + "-token-" + Date.now(),
                    "Signed in with " + label + " (Verified Demo Farmer). Welcome, " + demoUser.name + "!",
                    "index.html"
                );
            });
        });
    }

    function initGoogleAuth() {
        // Pure client-side demo OAuth handled by bindSocialSignupButtons to avoid origin_mismatch errors.
    }

    function renderAuthHeaderAndBanner() {
        let user = null;
        try {
            user = JSON.parse(localStorage.getItem("krishiUser") || "null");
        } catch (_e) {
            user = null;
        }

        const navLinks = document.querySelector(".topbar .nav-links");
        if (navLinks && user && user.name && !document.getElementById("headerUserPill")) {
            const pill = document.createElement("span");
            pill.id = "headerUserPill";
            pill.style.cssText = "display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:#e6f4ea;border:1px solid rgba(23,106,63,0.28);color:#114d2d;font-size:12.5px;font-weight:800;";
            const nameText = document.createElement("span");
            nameText.textContent = "👨‍🌾 " + user.name;
            const outBtn = document.createElement("button");
            outBtn.type = "button";
            outBtn.textContent = "Logout";
            outBtn.style.cssText = "border:none;background:#176a3f;color:#fff;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer;";
            outBtn.addEventListener("click", function () {
                localStorage.removeItem("krishiToken");
                localStorage.removeItem("krishiUser");
                window.location.href = "login.html";
            });
            pill.appendChild(nameText);
            pill.appendChild(outBtn);
            navLinks.appendChild(pill);
        }

        const bannerText = localStorage.getItem(AUTH_BANNER_KEY);
        const appShell = document.querySelector(".app-shell");
        if (bannerText && appShell) {
            localStorage.removeItem(AUTH_BANNER_KEY);
            const banner = document.createElement("div");
            banner.id = "authSuccessBanner";
            banner.style.cssText = "margin-bottom:16px;padding:12px 18px;border-radius:14px;background:linear-gradient(135deg,#e3f5e9,#f4fbf6);border:1px solid #176a3f;color:#114d2d;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 8px 20px rgba(23,106,63,0.1);";
            const span = document.createElement("span");
            span.textContent = "✅ " + bannerText;
            const closeBtn = document.createElement("button");
            closeBtn.type = "button";
            closeBtn.textContent = "✕";
            closeBtn.style.cssText = "border:none;background:transparent;color:#114d2d;font-weight:800;font-size:15px;cursor:pointer;";
            closeBtn.addEventListener("click", function () { banner.remove(); });
            banner.appendChild(span);
            banner.appendChild(closeBtn);
            const topbar = appShell.querySelector(".topbar");
            if (topbar && topbar.nextSibling) {
                appShell.insertBefore(banner, topbar.nextSibling);
            } else {
                appShell.prepend(banner);
            }
        }
    }

    async function loadAdminPanel() {
        const scansBody = document.getElementById("adminScansBody");
        const messagesList = document.getElementById("adminMessages");
        const usersBody = document.getElementById("adminUsersBody");
        const msg = document.getElementById("adminMsg");
        if (!scansBody || !messagesList) return;

        const headers = Object.assign({}, authHeaders());

        const scansRes = await safeJsonFetch(API_BASE + "/api/scans", { headers });
        const messagesRes = await safeJsonFetch(API_BASE + "/api/messages", { headers });
        const usersRes = await safeJsonFetch(API_BASE + "/api/users", { headers });

        if (!scansRes.ok || !messagesRes.ok || !usersRes.ok) {
            if (isOfflineAdmin()) {
                const localScans = getHistory();
                let localMessages = [];
                try {
                    localMessages = JSON.parse(localStorage.getItem("contactMessages")) || [];
                } catch (_e) {
                    localMessages = [];
                }

                scansBody.innerHTML = "";
                if (!localScans.length) {
                    scansBody.innerHTML = "<tr><td colspan='3'>No local scan data</td></tr>";
                } else {
                    localScans.slice(0, 20).forEach(function (item) {
                        const tr = document.createElement("tr");
                        tr.innerHTML =
                            "<td><span class='badge'>" +
                            item.disease +
                            "</span></td><td>" +
                            item.confidence +
                            "%</td><td>" +
                            (item.time || "-") +
                            "</td>";
                        scansBody.appendChild(tr);
                    });
                }

                messagesList.innerHTML = "";
                if (!localMessages.length) {
                    messagesList.innerHTML = "<li>No local messages</li>";
                } else {
                    localMessages.slice(0, 10).forEach(function (m) {
                        const li = document.createElement("li");
                        li.innerHTML =
                            "<strong>" +
                            (m.type || "General") +
                            "</strong> by " +
                            (m.name || "-") +
                            " (" +
                            (m.email || "-") +
                            ")<br><span class='muted'>" +
                            (m.message || "") +
                            "</span>";
                        messagesList.appendChild(li);
                    });
                }

                msg.textContent = "Offline admin mode: showing local browser data.";
                if (usersBody) {
                    usersBody.innerHTML = "<tr><td colspan='5'>Backend users not available in offline mode</td></tr>";
                }
                return;
            }

            msg.textContent = "Unauthorized or backend unavailable. Please login and run server.js.";
            scansBody.innerHTML = "<tr><td colspan='3'>No API data</td></tr>";
            messagesList.innerHTML = "<li>No API data</li>";
            if (usersBody) {
                usersBody.innerHTML = "<tr><td colspan='5'>No API data</td></tr>";
            }
            return;
        }

        const scans = scansRes.data.scans || [];
        const messages = messagesRes.data.messages || [];
        const users = usersRes.data.users || [];

        scansBody.innerHTML = "";
        if (!scans.length) {
            scansBody.innerHTML = "<tr><td colspan='3'>No scans yet</td></tr>";
        } else {
            scans.slice(0, 20).forEach(function (item) {
                const tr = document.createElement("tr");
                tr.innerHTML = "<td><span class='badge'>" + item.disease + "</span></td><td>" + item.confidence + "%</td><td>" + new Date(item.timestamp).toLocaleString() + "</td>";
                scansBody.appendChild(tr);
            });
        }

        messagesList.innerHTML = "";
        if (!messages.length) {
            messagesList.innerHTML = "<li>No messages yet</li>";
        } else {
            messages.slice(0, 10).forEach(function (m) {
                const li = document.createElement("li");
                li.innerHTML = "<strong>" + m.type + "</strong> by " + m.name + " (" + m.email + ")<br><span class='muted'>" + m.message + "</span>";
                messagesList.appendChild(li);
            });
        }

        if (usersBody) {
            usersBody.innerHTML = "";
            if (!users.length) {
                usersBody.innerHTML = "<tr><td colspan='5'>No users yet</td></tr>";
            } else {
                users.forEach(function (u) {
                    const tr = document.createElement("tr");
                    tr.innerHTML =
                        "<td>" + (u.name || "-") + "</td>" +
                        "<td>" + (u.email || "-") + "</td>" +
                        "<td>" + (u.aadhar || "-") + "</td>" +
                        "<td><span class='badge'>" + (u.role || "farmer") + "</span></td>" +
                        "<td>" + (u.provider || "local") + "</td>";
                    usersBody.appendChild(tr);
                });
            }
        }
    }

    function bindLogout() {
        const btn = document.getElementById("logoutBtn");
        if (!btn) return;
        btn.addEventListener("click", function () {
            localStorage.removeItem("krishiToken");
            localStorage.removeItem("krishiUser");
            window.location.href = "login.html";
        });
    }

    function bindPortalPlanner() {
        const tabs = Array.from(document.querySelectorAll(".service-tab"));
        if (!tabs.length) return;

        const modePills = Array.from(document.querySelectorAll(".meta-pill"));
        const farePills = Array.from(document.querySelectorAll(".fare-chip"));

        const farmEl = document.getElementById("plannerFarm");
        const farmNoteEl = document.getElementById("plannerFarmNote");
        const cropEl = document.getElementById("plannerCrop");
        const cropNoteEl = document.getElementById("plannerCropNote");
        const dateEl = document.getElementById("plannerDate");
        const dateNoteEl = document.getElementById("plannerDateNote");
        const priorityEl = document.getElementById("plannerPriority");
        const priorityNoteEl = document.getElementById("plannerPriorityNote");
        const ctaEl = document.getElementById("panelCta");
        const govtPanelEl = document.getElementById("govtSchemesPanel");

        const serviceConfig = {
            scan: {
                ctaText: "START AI ANALYSIS",
                ctaHref: "scan.html",
                farm: "AgriSense Farm Block A",
                farmNote: "Village cluster health workspace",
                crop: "Tomato",
                cropNote: "Disease model: Tomato v2",
                date: "Today",
                dateNote: "Live detection enabled",
                priority: "High",
                priorityNote: "Immediate advisory mode"
            },
            guide: {
                ctaText: "OPEN CROP GUIDE",
                ctaHref: "guide.html",
                farm: "Knowledge Center",
                farmNote: "Crop disease prevention playbooks",
                crop: "All Crops",
                cropNote: "Tomato, chili, paddy and more",
                date: "Weekly",
                dateNote: "Updated advisory references",
                priority: "Medium",
                priorityNote: "Training and prevention mode"
            },
            history: {
                ctaText: "OPEN SCAN HISTORY",
                ctaHref: "history.html",
                farm: "Records Workspace",
                farmNote: "Historical disease evidence",
                crop: "Multi Crop",
                cropNote: "Trend-based risk analysis",
                date: "Last 30 Days",
                dateNote: "Timeline and confidence logs",
                priority: "High",
                priorityNote: "Pattern review recommended"
            },
            weather: {
                ctaText: "VIEW WEATHER RISK",
                ctaHref: "guide.html",
                farm: "Weather Desk",
                farmNote: "Humidity and infection watch",
                crop: "Tomato",
                cropNote: "Moisture-sensitive advisory",
                date: "Next 7 Days",
                dateNote: "Forecast-driven planning",
                priority: "Medium",
                priorityNote: "Preventive spray planning"
            },
            notes: {
                ctaText: "OPEN FARM NOTES",
                ctaHref: "contact.html",
                farm: "Field Notes",
                farmNote: "Capture observations and tasks",
                crop: "Custom Entries",
                cropNote: "Worker + crop-level notes",
                date: "Anytime",
                dateNote: "Continuous logbook mode",
                priority: "Normal",
                priorityNote: "Operational updates"
            }
        };

        function setActive(list, current) {
            list.forEach(function (el) {
                el.classList.toggle("active", el === current);
            });
        }

        function applyService(serviceKey) {
            const cfg = serviceConfig[serviceKey] || serviceConfig.scan;
            if (farmEl) farmEl.textContent = cfg.farm;
            if (farmNoteEl) farmNoteEl.textContent = cfg.farmNote;
            if (cropEl) cropEl.textContent = cfg.crop;
            if (cropNoteEl) cropNoteEl.textContent = cfg.cropNote;
            if (dateEl) dateEl.textContent = cfg.date;
            if (dateNoteEl) dateNoteEl.textContent = cfg.dateNote;
            if (priorityEl) priorityEl.textContent = cfg.priority;
            if (priorityNoteEl) priorityNoteEl.textContent = cfg.priorityNote;
            if (ctaEl) {
                ctaEl.textContent = cfg.ctaText;
                ctaEl.setAttribute("href", cfg.ctaHref);
            }
        }

        tabs.forEach(function (tab) {
            tab.addEventListener("click", function () {
                setActive(tabs, tab);
                applyService(tab.getAttribute("data-service") || "scan");
            });
        });

        modePills.forEach(function (pill) {
            pill.addEventListener("click", function () {
                setActive(modePills, pill);
            });
        });

        farePills.forEach(function (pill) {
            pill.addEventListener("click", function () {
                setActive(farePills, pill);
                const selectedPlan = pill.getAttribute("data-plan") || "";
                if (govtPanelEl) {
                    govtPanelEl.classList.toggle("hidden", selectedPlan !== "govt");
                }
            });
        });
    }

    function initMotion() {
        const items = document.querySelectorAll(".hero, .card, .cta-banner, .topbar");
        items.forEach(function (item, index) {
            if (!item.classList.contains("reveal")) {
                item.classList.add("reveal");
                item.classList.add("reveal-delay-" + ((index % 3) + 1));
            }
        });

        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                }
            });
        }, { threshold: 0.14 });

        document.querySelectorAll(".reveal").forEach(function (item) {
            observer.observe(item);
        });
    }

    window.krishiApi = {
        async postScan(payload) {
            return safeJsonFetch(API_BASE + "/api/scans", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        }
    };

    setActiveNav();
    renderAuthHeaderAndBanner();
    renderDashboardStats();
    renderHistoryPage();
    bindContactForm();
    bindLoginForm();
    bindSignupForm();
    bindSocialSignupButtons();
    initGoogleAuth();
    loadAdminPanel();
    bindLogout();
    bindPortalPlanner();
    initMotion();
})();

// Fallback weather state when geolocation or weather API is unavailable
document.addEventListener('DOMContentLoaded', function () {
    const tempEl = document.getElementById('temperature');
    const condEl = document.getElementById('weatherCondition');
    if (tempEl && (!tempEl.textContent || tempEl.textContent.trim() === '--°C' || tempEl.textContent.trim() === '-°C')) {
        if (condEl) {
            tempEl.textContent = '28°C';
            if (!condEl.textContent || condEl.textContent.trim() === '--') {
                condEl.textContent = 'Humid · 76% RH';
            }
        } else {
            tempEl.textContent = '28°C, Humid · 76% RH';
        }
    }
});

