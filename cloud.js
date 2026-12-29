/* Load AFTER app.js. Moves data to the server and adds the client–freelancer workflow. */
(function () {
    const isClient = !!byId("projectForm");
    if (!isClient && !byId("analysisForm")) return;

    const cache = { [STORAGE.projects]: [], [STORAGE.tasks]: [], [STORAGE.analyses]: [] };
    const localRead = readData, localSave = saveData;
    let ready = false;

    async function api(url, data, method) {
        const res = await fetch(url, data === undefined ? {} : {
            method: method || "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (res.status === 401) location.href = "auth.html";
        const out = await res.json();
        if (!res.ok) throw new Error(out.message);
        return out;
    }
    const report = error => alert(error.message);

    // Private data now lives in memory + cloud, not in localStorage
    Object.keys(cache).forEach(key => localStorage.removeItem(key));
    readData = (key, fallback) => key in cache ? [...cache[key]] : localRead(key, fallback);
    saveData = (key, value) => {
        if (!(key in cache)) return localSave(key, value);
        if (!ready) return false;
        cache[key] = value;
        const request = key === STORAGE.projects
            ? api("/projects", value[value.length - 1]).then(loadProjects)
            : api("/data/" + (key === STORAGE.tasks ? "tasks" : "analyses"), value, "PUT");
        request.catch(report);
        return true;
    };

    async function loadProjects() {
        cache[STORAGE.projects] = await api("/projects");
        if (isClient) { renderClientProjects(); updateClientStats(); }
    }

    document.querySelectorAll("[data-logout]").forEach(button =>
        button.addEventListener("click", () => fetch("/logout", { method: "POST", keepalive: true })));

    const languageBox = byId(isClient ? "clientLanguage" : "freelancerLanguage");
    languageBox.addEventListener("change", () =>
        api("/language", { language: languageBox.value }).catch(report));

    const section = document.createElement("section");
    section.className = "dashboard-section";
    section.innerHTML = `<div class="dashboard-section-heading"><h2>${isClient ? "Questions and agreements" : "Client projects"}</h2>
        <button type="button" class="button button-ghost" id="refresh">Refresh</button></div>
        <div id="open"></div><div id="preview" class="panel mt-20 hidden" style="white-space:pre-wrap"></div><div id="threads"></div>`;
    document.querySelector(".dashboard-main").prepend(section);

    const text = value => escapeHTML(value || "");
    const button = (label, action, id, extra = "") =>
        `<button type="button" class="button button-ghost" data-act="${action}" data-id="${id}" ${extra}>${label}</button>`;

    function threadHTML(t) {
        const mine = isClient ? t.c_ok : t.f_ok;
        const questions = t.questions.map(x => `<div class="mt-20">
            <p><b>Q:</b> ${text(isClient ? x.question_c : x.question_f)}</p>
            ${x.answer_c ? `<p><b>A:</b> ${text(isClient ? x.answer_c : x.answer_f)}</p>`
                : isClient ? `<textarea id="a${x.id}" placeholder="Answer in any language"></textarea>${button("Send answer", "answer", t.id, `data-q="${x.id}"`)}`
                : "<p>Waiting for the client.</p>"}</div>`).join("");
        const brief = isClient ? t.brief_c : t.brief_f;
        return `<article class="panel mt-20"><h3>${text(t.title)}</h3><p>Freelancer: ${text(t.freelancer)}</p>${questions}
            ${isClient ? "" : `<textarea id="n${t.id}" class="mt-20" placeholder="Ask the client a question"></textarea>
                ${button("Send question", "ask", t.id)} ${button("Write final brief", "brief", t.id)}`}
            ${brief ? `<div class="original-message mt-20">${text(brief)}</div>
                <p class="gold">${t.f_ok && t.c_ok ? "Agreed by both. Work can start." : mine ? "You agreed. Waiting for the other side." : "Not agreed yet."}</p>
                ${mine ? "" : button("I agree", "approve", t.id, `data-v="${t.version}"`)}` : ""}</article>`;
    }

    async function refresh() {
        await loadProjects();
        if (!isClient) {
            byId("open").innerHTML = cache[STORAGE.projects].map(p => `<article class="panel mt-20">
                <h3>${text(p.title)}</h3><p>${text(p.description)}</p>${button("Analyse with AI", "analyse", p.id)}</article>`).join("")
                || `<div class="empty-state">No published projects yet.</div>`;
        }
        const list = await api("/threads");
        byId("threads").innerHTML = list.map(threadHTML).join("")
            || (isClient ? `<div class="empty-state">Questions from freelancers will appear here.</div>` : "");
    }

    section.addEventListener("click", async event => {
        if (event.target.id === "refresh") return refresh().catch(report);
        const b = event.target.closest("[data-act]");
        if (!b) return;
        const { act, id, q, v } = b.dataset;
        b.disabled = true;
        try {
            if (act === "analyse") {
                const out = await api(`/projects/${id}/analyse`, {});
                byId("preview").textContent = out.text;
                byId("preview").classList.remove("hidden");
            } else {
                const box = byId(act === "answer" ? "a" + q : "n" + id);
                await api(`/threads/${id}/${act}`, { text: box?.value, question_id: q, version: Number(v) });
            }
            await refresh();
        } catch (error) {
            report(error);
            b.disabled = false;
        }
    });

    // Saved AI result when an old analysis is opened
    byId("analysisHistoryList")?.addEventListener("click", async event => {
        const found = getAnalyses().find(a => a.id === event.target.dataset.view);
        if (!found) return;
        const out = await api("/clarify", { message: found.message }).catch(report);
        if (out) byId("aiOutput").textContent = out.text;
    });

    (async function start() {
        const me = await api("/me");
        saveData(STORAGE.session, { ...me, userId: me.user_id });
        languageBox.value = me.language;
        populateProfile(me.role);
        if (!isClient) {
            cache[STORAGE.tasks] = await api("/data/tasks");
            cache[STORAGE.analyses] = await api("/data/analyses");
            renderTasks();
            renderHistory();
        }
        ready = true;
        await refresh();
    })().catch(report);
})();
