/* AgriSense AI — Interactive Sustainability, Gamification & Eco Hub Logic */
(function () {
    if (!window.AgriSenseStore) return;

    let perfChart = null;
    let compareChart = null;
    let leaderboardMode = "weekly";

    const LEADERBOARD_SEED = {
        weekly: [
            { name: "Aarav Patel", avatar: "AP", score: 92, points: 940 },
            { name: "Priya Deshmukh", avatar: "PD", score: 89, points: 860 },
            { name: "Harsh Gupta", avatar: "HG", score: 86, points: 790 },
            { name: "Meena Kumari", avatar: "MK", score: 82, points: 680 },
            { name: "Rohan Verma", avatar: "RV", score: 79, points: 540 },
            { name: "Kavita Nair", avatar: "KN", score: 75, points: 420 },
            { name: "Suresh Yadav", avatar: "SY", score: 72, points: 310 },
            { name: "Anjali Singh", avatar: "AS", score: 69, points: 245 },
            { name: "Vikram Joshi", avatar: "VJ", score: 66, points: 190 }
        ],
        monthly: [
            { name: "Priya Deshmukh", avatar: "PD", score: 94, points: 2450 },
            { name: "Aarav Patel", avatar: "AP", score: 91, points: 2310 },
            { name: "Harsh Gupta", avatar: "HG", score: 88, points: 2120 },
            { name: "Meena Kumari", avatar: "MK", score: 84, points: 1840 },
            { name: "Rohan Verma", avatar: "RV", score: 81, points: 1590 },
            { name: "Kavita Nair", avatar: "KN", score: 77, points: 1320 },
            { name: "Suresh Yadav", avatar: "SY", score: 74, points: 1110 },
            { name: "Anjali Singh", avatar: "AS", score: 71, points: 920 },
            { name: "Vikram Joshi", avatar: "VJ", score: 68, points: 760 }
        ]
    };

    function showToast(msg) {
        const toast = document.getElementById("ecoToast");
        if (!toast) return;
        toast.textContent = msg;
        toast.style.display = "block";
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => {
            toast.style.display = "none";
        }, 3200);
    }

    function launchConfetti() {
        const colors = ["#176a3f", "#4caf50", "#f2b718", "#81c784", "#ffffff"];
        for (let i = 0; i < 28; i++) {
            const piece = document.createElement("div");
            piece.className = "confetti-piece";
            piece.style.left = Math.random() * 100 + "vw";
            piece.style.background = colors[i % colors.length];
            piece.style.animationDelay = (Math.random() * 0.4) + "s";
            piece.style.borderRadius = i % 2 === 0 ? "50%" : "2px";
            document.body.appendChild(piece);
            setTimeout(() => piece.remove(), 2600);
        }
    }

    function showCelebration(icon, title, body) {
        const modal = document.getElementById("celebrationModal");
        if (!modal) return;
        document.getElementById("celebrationIcon").textContent = icon;
        document.getElementById("celebrationTitle").textContent = title;
        document.getElementById("celebrationBody").textContent = body;
        modal.classList.add("open");
        launchConfetti();
    }

    function handleOutcome(res, fallbackToast) {
        renderAll();
        if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
            const b = res.newlyUnlocked[0];
            showCelebration(b.icon, `Badge Unlocked: ${b.name}!`, `${b.requirement} (+50 bonus Green Points)`);
            showToast(`🎉 Unlocked ${b.name}!`);
        } else if (res.completedChallenge) {
            const c = res.completedChallenge;
            showCelebration("🏆", `Challenge Completed!`, `"${c.title}" completed — +${c.reward} Green Points awarded!`);
            showToast(`🏆 Challenge done! +${c.reward} pts`);
        } else if (res.leveledUp) {
            showCelebration("🌟", `Level Up: ${res.leveledUp}!`, `You reached the ${res.leveledUp} tier in AgriSense AI!`);
            showToast(`🌟 Reached ${res.leveledUp} Level!`);
        } else if (fallbackToast) {
            showToast(fallbackToast);
        }
    }

    function renderPerformanceAndProfile(state) {
        const score = window.AgriSenseStore.computePerformanceScore(state);
        const delta = score - state.metrics.lastWeekScore;
        const deltaEl = document.getElementById("perfDelta");
        if (deltaEl) {
            const sign = delta >= 0 ? "+" : "";
            deltaEl.textContent = `${sign}${delta} pts vs last week`;
            deltaEl.className = delta >= 0 ? "delta-chip" : "delta-chip negative";
        }

        const ring = document.getElementById("perfGaugeRing");
        const valEl = document.getElementById("perfScoreValue");
        if (ring) {
            const circumference = 301.6;
            ring.style.strokeDashoffset = String(circumference - (score / 100) * circumference);
        }
        if (valEl) valEl.textContent = String(score);

        const sub = [
            { label: "Water Conservation", val: state.metrics.waterConservation },
            { label: "Irrigation Accuracy", val: state.metrics.irrigationAccuracy },
            { label: "Crop Care", val: state.metrics.cropCare },
            { label: "Consistency", val: state.metrics.consistency }
        ];
        const subEl = document.getElementById("perfSubmetrics");
        if (subEl) {
            subEl.innerHTML = sub.map(m => `
                <div class="submetric-row">
                    <div class="submetric-head"><span>${m.label}</span><span>${m.val}%</span></div>
                    <div class="bar-track"><div class="bar-fill" style="width:${m.val}%"></div></div>
                </div>
            `).join("");
        }

        const lvl = window.AgriSenseStore.getLevelInfo(state.greenPoints);
        document.getElementById("profileAvatar").textContent = state.farmer.initials;
        document.getElementById("profileName").textContent = state.farmer.name;
        document.getElementById("profileMeta").textContent = `${state.farmer.farm} · ${state.farmer.crop}`;
        document.getElementById("profileLevel").textContent = lvl.name;
        document.getElementById("profileWaterSaved").textContent = `${state.estWaterSavedLiters} L`;
        document.getElementById("heroLevelBadge").textContent = `Level: ${lvl.name} · ${state.greenPoints} pts`;

        const actList = document.getElementById("activityHistoryList");
        if (actList) {
            actList.innerHTML = state.activityHistory.slice(0, 4).map(a =>
                `<li><strong>${a.action}</strong> — <span class="muted">${a.impact} (${a.date})</span></li>`
            ).join("");
        }

        renderPerformanceChart(state.performanceHistory);
    }

    function renderPerformanceChart(history) {
        const canvas = document.getElementById("performanceChart");
        if (!canvas) return;
        const labels = history.map((_, i) => `Wk ${i + 1}`);

        if (window.Chart) {
            if (perfChart) perfChart.destroy();
            perfChart = new window.Chart(canvas, {
                type: "line",
                data: {
                    labels,
                    datasets: [{
                        label: "Performance Score",
                        data: history,
                        borderColor: "#176a3f",
                        backgroundColor: "rgba(23, 106, 63, 0.14)",
                        fill: true,
                        tension: 0.35
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false } },
                    scales: { y: { min: 40, max: 100 } }
                }
            });
        } else {
            const ctx = canvas.getContext("2d");
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            ctx.strokeStyle = "#176a3f";
            ctx.lineWidth = 3;
            ctx.beginPath();
            history.forEach((v, i) => {
                const x = (i / Math.max(1, history.length - 1)) * (w - 24) + 12;
                const y = h - ((v - 40) / 60) * (h - 24) - 12;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            });
            ctx.stroke();
        }
    }

    function renderPointsAndHistory(state) {
        const lvl = window.AgriSenseStore.getLevelInfo(state.greenPoints);
        document.getElementById("greenPointsTotal").textContent = `${state.greenPoints} pts`;
        document.getElementById("levelProgressBar").style.width = `${lvl.progress}%`;
        document.getElementById("nextLevelLabel").textContent = lvl.next
            ? `${lvl.next - state.greenPoints} pts to next tier`
            : "Top Platinum Tier Achieved!";

        document.querySelectorAll("#levelPills .level-pill").forEach((pill) => {
            pill.classList.toggle("current", pill.getAttribute("data-lvl") === lvl.name);
        });

        const logEl = document.getElementById("rewardHistoryList");
        if (logEl) {
            logEl.innerHTML = state.rewardHistory.map(r =>
                `<li><strong style="color:#176a3f;">+${r.points} pts</strong> — ${r.text} <span class="muted">(${r.date})</span></li>`
            ).join("");
        }
    }

    function renderBadges(state) {
        const defs = window.AgriSenseStore.BADGE_DEFS;
        const grid = document.getElementById("badgesGrid");
        const chip = document.getElementById("badgeCountChip");
        if (chip) chip.textContent = `${state.unlockedBadges.length} / ${defs.length} Unlocked`;
        if (!grid) return;

        grid.innerHTML = defs.map((b) => {
            const unlocked = state.unlockedBadges.includes(b.id);
            return `
                <article class="badge-card ${unlocked ? "unlocked" : "locked"}">
                    <div class="badge-icon">${b.icon}</div>
                    <h4 style="margin:0;font-size:14.5px;">${b.name}</h4>
                    <p class="muted" style="font-size:12px;margin-top:4px;">${b.requirement}</p>
                    <span class="badge-status">${unlocked ? "UNLOCKED" : "LOCKED"}</span>
                </article>
            `;
        }).join("");
    }

    function renderChallenges(state) {
        const list = document.getElementById("challengesList");
        if (!list) return;
        list.innerHTML = state.challenges.map((c) => {
            const pct = Math.min(100, Math.round((c.current / c.target) * 100));
            return `
                <div class="challenge-card ${c.completed ? "done" : ""}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <strong>${c.title}</strong>
                        <span class="delta-chip">${c.completed ? "Completed" : `+${c.reward} pts`}</span>
                    </div>
                    <p class="muted" style="font-size:12.5px;margin:0;">${c.description}</p>
                    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
                        <span>Progress: ${c.current} / ${c.target} ${c.unit}</span>
                        <span>${pct}%</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
                    <div>
                        <button class="eco-btn ${c.completed ? "secondary" : ""}" type="button" data-challenge-id="${c.id}" ${c.completed ? "disabled" : ""}>
                            ${c.completed ? "✓ Completed" : "Log Progress"}
                        </button>
                    </div>
                </div>
            `;
        }).join("");

        list.querySelectorAll("button[data-challenge-id]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const res = window.AgriSenseStore.advanceChallenge(btn.getAttribute("data-challenge-id"));
                handleOutcome(res, "Challenge progress logged (+10 pts)!");
            });
        });
    }

    function renderLeaderboard(state) {
        const body = document.getElementById("leaderboardBody");
        if (!body) return;
        const score = window.AgriSenseStore.computePerformanceScore(state);
        const multiplier = leaderboardMode === "monthly" ? 3 : 1;
        const rows = [...LEADERBOARD_SEED[leaderboardMode], {
            name: `${state.farmer.name} (You)`,
            avatar: state.farmer.initials,
            score,
            points: state.greenPoints * multiplier,
            isMe: true
        }].sort((a, b) => b.points - a.points).slice(0, 10);

        body.innerHTML = rows.map((r, idx) => `
            <tr class="${r.isMe ? "me" : ""}">
                <td>#${idx + 1}</td>
                <td><span style="display:inline-flex;align-items:center;gap:8px;"><span class="avatar-circle" style="width:28px;height:28px;font-size:11px;">${r.avatar}</span>${r.name}</span></td>
                <td>${r.score}/100</td>
                <td>${r.points} pts</td>
            </tr>
        `).join("");
    }

    function renderCalculatorAndEcoImpact(state) {
        const acres = Number(document.getElementById("calcAcres").value) || state.calcConfig.acres;
        const tradDaily = Number(document.getElementById("calcTradLiters").value) || state.calcConfig.traditionalLitersPerDay;
        const costPer1000 = Number(document.getElementById("calcCostPer1000").value) || state.calcConfig.costPer1000L;

        // Precision AI scheduling typically projects ~30% estimated irrigation reduction
        const tradMonthly = Math.round(tradDaily * 30 * (acres / 4));
        const aiMonthly = Math.round(tradMonthly * 0.70);
        const monthlySaved = Math.max(0, tradMonthly - aiMonthly);
        const totalSaved = monthlySaved + state.estWaterSavedLiters;
        const moneySaved = Math.round((monthlySaved / 1000) * costPer1000);

        document.getElementById("calcMonthlyWater").textContent = `${monthlySaved.toLocaleString()} L`;
        document.getElementById("calcTotalWater").textContent = `${totalSaved.toLocaleString()} L`;
        document.getElementById("calcMoneySaved").textContent = `₹${moneySaved.toLocaleString()}`;

        document.getElementById("ecoGroundwater").textContent = `~${monthlySaved.toLocaleString()} L/mo`;
        document.getElementById("ecoEnergy").textContent = `~${Math.max(4, Math.round(monthlySaved / 2000))} kWh/mo`;

        renderComparisonChart(tradMonthly, aiMonthly);
    }

    function renderComparisonChart(beforeVal, afterVal) {
        const canvas = document.getElementById("comparisonChart");
        if (!canvas) return;
        if (window.Chart) {
            if (compareChart) compareChart.destroy();
            compareChart = new window.Chart(canvas, {
                type: "bar",
                data: {
                    labels: ["Before AI (Est. Traditional)", "After AI (Est. Precision)"],
                    datasets: [{
                        label: "Est. Liters / Month",
                        data: [beforeVal, afterVal],
                        backgroundColor: ["#a5d6a7", "#176a3f"],
                        borderRadius: 8
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true } }
                }
            });
        } else {
            const ctx = canvas.getContext("2d");
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            const max = Math.max(beforeVal, afterVal, 1);
            const h1 = (beforeVal / max) * (h - 30);
            const h2 = (afterVal / max) * (h - 30);
            ctx.fillStyle = "#a5d6a7";
            ctx.fillRect(40, h - h1 - 15, 70, h1);
            ctx.fillStyle = "#176a3f";
            ctx.fillRect(150, h - h2 - 15, 70, h2);
        }
    }

    function renderCalendar(state) {
        const grid = document.getElementById("smartCalendarGrid");
        const monthEl = document.getElementById("calendarMonthLabel");
        const remEl = document.getElementById("upcomingRemindersList");
        const taskEl = document.getElementById("weeklyTasksList");
        if (!grid) return;

        const now = new Date();
        const today = now.getDate();
        if (monthEl) {
            monthEl.textContent = now.toLocaleString("en-US", { month: "long", year: "numeric" });
        }

        grid.innerHTML = state.calendarDays.map((d) => {
            const cls = d.completed ? "completed" : d.recommended ? "recommended" : d.monitoring ? "monitoring" : "";
            const tag = d.completed ? "✓" : d.recommended ? "💧" : d.monitoring ? "🔍" : "";
            return `<button class="cal-day ${cls}" type="button" data-cal-day="${d.day}" title="${d.note}">Day ${d.day} ${tag}</button>`;
        }).join("");

        grid.querySelectorAll("button[data-cal-day]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const dayNum = Number(btn.getAttribute("data-cal-day"));
                const res = window.AgriSenseStore.toggleCalendarDay(dayNum);
                if (res.earnedPoints > 0) {
                    handleOutcome(res, `📅 Marked Day ${dayNum} complete (+${res.earnedPoints} pts)!`);
                } else {
                    showToast(`Day ${dayNum} is already completed.`);
                }
            });
        });

        const upcoming = state.calendarDays.filter(d => d.day >= today && d.recommended && !d.completed).slice(0, 3);
        if (remEl) {
            remEl.innerHTML = upcoming.length
                ? upcoming.map(d => `<li><strong>Day ${d.day}:</strong> ${d.note}</li>`).join("")
                : "<li>All upcoming recommended irrigation cycles completed!</li>";
        }

        const monitoring = state.calendarDays.filter(d => d.monitoring).slice(0, 4);
        if (taskEl) {
            taskEl.innerHTML = monitoring.map(d =>
                `<li><strong>Day ${d.day}:</strong> ${d.note} — <em>${d.completed ? "Done" : "Pending"}</em></li>`
            ).join("");
        }
    }

    function renderAll() {
        const state = window.AgriSenseStore.getState();
        renderPerformanceAndProfile(state);
        renderPointsAndHistory(state);
        renderBadges(state);
        renderChallenges(state);
        renderLeaderboard(state);
        renderCalculatorAndEcoImpact(state);
        renderCalendar(state);
    }

    document.addEventListener("DOMContentLoaded", function () {
        const s = window.AgriSenseStore.getState();
        document.getElementById("calcAcres").value = s.calcConfig.acres;
        document.getElementById("calcTradLiters").value = s.calcConfig.traditionalLitersPerDay;
        document.getElementById("calcCostPer1000").value = s.calcConfig.costPer1000L;

        renderAll();

        document.getElementById("btnLogIrrigation")?.addEventListener("click", () => {
            const res = window.AgriSenseStore.logAction({
                points: 25,
                waterSaved: 60,
                aiFollowed: false,
                activityText: "Logged precision drip irrigation cycle",
                rewardText: "Precision irrigation logged"
            });
            handleOutcome(res, "💧 +25 Green Points & ~60L est. water saved!");
        });

        document.getElementById("btnFollowAI")?.addEventListener("click", () => {
            const res = window.AgriSenseStore.logAction({
                points: 30,
                waterSaved: 45,
                aiFollowed: true,
                activityText: "Followed AgriSense AI irrigation/NPK recommendation",
                rewardText: "Followed AI recommendation"
            });
            handleOutcome(res, "🤖 +30 Green Points! AI recommendation logged.");
        });

        document.getElementById("btnLogCropCare")?.addEventListener("click", () => {
            const res = window.AgriSenseStore.logAction({
                points: 20,
                waterSaved: 0,
                aiFollowed: false,
                activityText: "Completed weekly leaf & soil moisture check",
                rewardText: "Crop care inspection logged"
            });
            handleOutcome(res, "🌱 +20 Green Points! Crop care logged.");
        });

        document.getElementById("lbTabWeekly")?.addEventListener("click", () => {
            leaderboardMode = "weekly";
            document.getElementById("lbTabWeekly").className = "eco-btn";
            document.getElementById("lbTabMonthly").className = "eco-btn secondary";
            renderLeaderboard(window.AgriSenseStore.getState());
        });

        document.getElementById("lbTabMonthly")?.addEventListener("click", () => {
            leaderboardMode = "monthly";
            document.getElementById("lbTabMonthly").className = "eco-btn";
            document.getElementById("lbTabWeekly").className = "eco-btn secondary";
            renderLeaderboard(window.AgriSenseStore.getState());
        });

        ["calcAcres", "calcTradLiters", "calcCostPer1000"].forEach((id) => {
            document.getElementById(id)?.addEventListener("input", () => {
                const state = window.AgriSenseStore.updateCalcConfig(
                    document.getElementById("calcAcres").value,
                    document.getElementById("calcTradLiters").value,
                    document.getElementById("calcCostPer1000").value
                );
                renderCalculatorAndEcoImpact(state);
            });
        });

        document.getElementById("closeCelebrationBtn")?.addEventListener("click", () => {
            document.getElementById("celebrationModal").classList.remove("open");
        });
    });
})();
