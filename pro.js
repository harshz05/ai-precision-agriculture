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

    function bindLoginForm() {
        const form = document.getElementById("loginForm");
        if (!form) return;

        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            const identifier = document.getElementById("loginIdentifier").value;
            const password = document.getElementById("loginPassword").value;
            const msg = document.getElementById("loginMsg");

            const result = await safeJsonFetch(API_BASE + "/api/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ identifier, password })
            });

            if (!result.ok || !result.data || !result.data.token) {
                // Offline fallback for local file testing.
                if (
                    result.status === 0 &&
                    identifier.toLowerCase().trim() === "admin@krishi.ai" &&
                    password === "admin123"
                ) {
                    localStorage.setItem("krishiToken", "offline-admin-token");
                    localStorage.setItem(
                        "krishiUser",
                        JSON.stringify({ email: "admin@krishi.ai", role: "admin", name: "Admin (Offline)" })
                    );
                    msg.textContent = "Offline admin login successful. Redirecting...";
                    setTimeout(function () {
                        window.location.href = "admin.html";
                    }, 500);
                    return;
                }

                if (result.status === 0) {
                    msg.textContent = "Backend not reachable. Start server: node server.js";
                } else {
                    msg.textContent = "Login failed. Check Email/Aadhaar and password.";
                }
                return;
            }

            localStorage.setItem("krishiToken", result.data.token);
            localStorage.setItem("krishiUser", JSON.stringify(result.data.user));
            msg.textContent = "Login successful. Redirecting to admin panel...";
            setTimeout(function () {
                window.location.href = "admin.html";
            }, 500);
        });
    }

    function bindSignupForm() {
        const form = document.getElementById("signupForm");
        if (!form) return;

        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            const payload = {
                name: document.getElementById("signupName").value.trim(),
                email: document.getElementById("signupEmail").value.trim(),
                aadhar: document.getElementById("signupAadhar").value.replace(/\D/g, ""),
                password: document.getElementById("signupPassword").value,
                role: "farmer"
            };
            const msg = document.getElementById("signupMsg");

            const result = await safeJsonFetch(API_BASE + "/api/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (!result.ok) {
                if (result.status === 0) {
                    msg.textContent = "Backend not reachable. Start server: node server.js";
                } else {
                    msg.textContent = (result.data && result.data.message) || "Signup failed.";
                }
                return;
            }

            msg.textContent = "Signup successful. Redirecting to login...";
            form.reset();
            setTimeout(function () {
                window.location.href = "login.html";
            }, 700);
        });
    }

    function bindSocialSignupButtons() {
        const buttons = document.querySelectorAll("[data-social-provider]");
        if (!buttons.length) return;

        buttons.forEach(function (btn) {
            btn.addEventListener("click", async function () {
                const provider = btn.getAttribute("data-social-provider");
                if (provider === "google") {
                    const msgTarget = document.getElementById("loginMsg") || document.getElementById("signupMsg");
                    if (msgTarget) msgTarget.textContent = "Use the Google Sign-In button below.";
                    return;
                }
                const label = provider.charAt(0).toUpperCase() + provider.slice(1);
                const msgTarget = document.getElementById("loginMsg") || document.getElementById("signupMsg");

                const email = prompt("Enter your " + label + " email:");
                if (!email) return;
                const name = prompt("Enter your full name:");
                if (!name) return;

                const result = await safeJsonFetch(API_BASE + "/api/social-signup", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ provider: provider, email: email, name: name })
                });

                if (!result.ok || !result.data || !result.data.token) {
                    if (msgTarget) {
                        msgTarget.textContent = result.status === 0
                            ? "Backend not reachable. Start server: node server.js"
                            : "Social signup failed.";
                    }
                    return;
                }

                localStorage.setItem("krishiToken", result.data.token);
                localStorage.setItem("krishiUser", JSON.stringify(result.data.user));
                if (msgTarget) {
                    msgTarget.textContent = label + " signup/login successful. Redirecting...";
                }
                setTimeout(function () {
                    window.location.href = "index.html";
                }, 600);
            });
        });
    }

    function saveSessionAndRedirect(authResult) {
        localStorage.setItem("krishiToken", authResult.token);
        localStorage.setItem("krishiUser", JSON.stringify(authResult.user));
        if (authResult.user && authResult.user.role === "admin") {
            window.location.href = "admin.html";
            return;
        }
        window.location.href = "index.html";
    }

    async function handleGoogleCredential(credential) {
        const msgTarget = document.getElementById("loginMsg") || document.getElementById("signupMsg");
        if (msgTarget) msgTarget.textContent = "Verifying Google login...";

        const result = await safeJsonFetch(API_BASE + "/api/auth/google", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ credential: credential })
        });

        if (!result.ok || !result.data || !result.data.token) {
            // Fallback for static deployments (no backend auth endpoint).
            try {
                const payloadPart = credential.split(".")[1];
                const decoded = JSON.parse(atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/")));
                const email = String(decoded.email || "");
                const name = String(decoded.name || "Google User");
                if (!email) throw new Error("Missing email in Google token");

                const localAuth = {
                    token: "offline-google-token",
                    user: {
                        id: "google-" + String(decoded.sub || Date.now()),
                        name: name,
                        email: email,
                        aadhar: "",
                        role: "farmer",
                        provider: "google"
                    }
                };
                if (msgTarget) msgTarget.textContent = "Google login successful (static mode). Redirecting...";
                saveSessionAndRedirect(localAuth);
                return;
            } catch (_e) {
                if (msgTarget) {
                    msgTarget.textContent = (result.data && result.data.message)
                        ? result.data.message
                        : "Google login failed.";
                }
                return;
            }
        }

        if (msgTarget) msgTarget.textContent = "Google login successful. Redirecting...";
        saveSessionAndRedirect(result.data);
    }

    async function initGoogleAuth() {
        const placeholders = document.querySelectorAll(".google-signin");
        if (!placeholders.length) return;

        const configResult = await safeJsonFetch(API_BASE + "/api/config");
        googleClientId = (configResult.ok && configResult.data && configResult.data.googleClientId)
            ? String(configResult.data.googleClientId)
            : "";
        if (!googleClientId && staticGoogleClientId) {
            googleClientId = staticGoogleClientId;
        }

        const msgTarget = document.getElementById("loginMsg") || document.getElementById("signupMsg");
        if (!googleClientId) {
            if (msgTarget) msgTarget.textContent = "Google login is disabled. Configure client ID.";
            placeholders.forEach(function (node) {
                node.innerHTML = "";
            });
            return;
        }

        if (!window.google || !window.google.accounts || !window.google.accounts.id) {
            if (msgTarget) msgTarget.textContent = "Google script not loaded. Refresh page.";
            return;
        }

        window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: function (response) {
                if (!response || !response.credential) return;
                handleGoogleCredential(response.credential);
            }
        });

        placeholders.forEach(function (node) {
            window.google.accounts.id.renderButton(node, {
                theme: "outline",
                size: "large",
                shape: "pill",
                text: "continue_with",
                width: 280
            });
        });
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
                farm: "Shivam Farm Block A",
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

