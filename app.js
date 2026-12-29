/* =========================================================
   BRIEFREADY
   Frontend Demo Application
   Homepage | Authentication | Client | Freelancer
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   1. STORAGE
--------------------------------------------------------- */

const STORAGE = {
    users: "briefready_users",
    session: "briefready_session",
    projects: "briefready_projects",
    analyses: "briefready_analyses",
    tasks: "briefready_tasks",
    language: "briefready_language"
};

function readData(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch (error) {
        console.error("Storage read error:", error);
        return fallback;
    }
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error("Storage save error:", error);
        return false;
    }
}

function getUsers() {
    return readData(STORAGE.users, []);
}

function getSession() {
    return readData(STORAGE.session, null);
}

function getProjects() {
    return readData(STORAGE.projects, []);
}

function getAnalyses() {
    return readData(STORAGE.analyses, []);
}

function getTasks() {
    return readData(STORAGE.tasks, []);
}

function makeId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

/* ---------------------------------------------------------
   2. GENERAL HELPERS
--------------------------------------------------------- */

function byId(id) {
    return document.getElementById(id);
}

function showMessage(id, message, type = "success") {
    const element = byId(id);
    if (!element) return;

    element.textContent = message;
    element.className = "form-message " + type;
    element.classList.remove("hidden");
}

function clearMessage(id) {
    const element = byId(id);
    if (!element) return;

    element.textContent = "";
    element.classList.add("hidden");
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function formatDate(value) {
    if (!value) return "No deadline";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "No deadline";
    }

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function getInitials(name = "User") {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");
}

function setText(id, value) {
    const element = byId(id);
    if (element) element.textContent = value ?? "";
}

/* ---------------------------------------------------------
   3. LOGOUT
--------------------------------------------------------- */

function logout() {
    localStorage.removeItem(STORAGE.session);
    window.location.href = "index.html";
}

document.querySelectorAll("[data-logout]").forEach(button => {
    button.addEventListener("click", logout);
});

/* ---------------------------------------------------------
   4. HOMEPAGE
--------------------------------------------------------- */

function initHomePage() {
    const loginLinks = document.querySelectorAll(
        'a[href="auth.html"], [data-open-login]'
    );

    loginLinks.forEach(link => {
        link.addEventListener("click", () => {
            sessionStorage.setItem("briefready_auth_mode", "login");
        });
    });

    const registerLinks = document.querySelectorAll(
        "[data-open-register]"
    );

    registerLinks.forEach(link => {
        link.addEventListener("click", () => {
            sessionStorage.setItem("briefready_auth_mode", "register");
        });
    });
}

/* ---------------------------------------------------------
   5. AUTHENTICATION
--------------------------------------------------------- */

function initAuthPage() {
    const form = document.querySelector("form");

    if (!form || !byId("authSubmit")) return;

    const loginTab = document.querySelector('[data-mode="login"]');
    const registerTab = document.querySelector('[data-mode="register"]');

    const authTitle = byId("authTitle");
    const authSubtitle = byId("authSubtitle");
    const registerFields = byId("registerFields");
    const freelancerFields = byId("freelancerFields");
    const accountRole = byId("accountRole");
    const forgotArea = byId("forgotArea");
    const authSubmit = byId("authSubmit");

    let currentMode =
        sessionStorage.getItem("briefready_auth_mode") || "login";

    function updateAuthMode(mode) {
        currentMode = mode;

        if (loginTab) {
            loginTab.classList.toggle("active", mode === "login");
        }

        if (registerTab) {
            registerTab.classList.toggle("active", mode === "register");
        }

        if (authTitle) {
            authTitle.textContent =
                mode === "login" ? "Welcome back." : "Create your account.";
        }

        if (authSubtitle) {
            authSubtitle.textContent =
                mode === "login"
                    ? "Continue where your work begins."
                    : "Build clearer projects with BriefReady.";
        }

        if (registerFields) {
            registerFields.classList.toggle("hidden", mode === "login");
        }

        if (forgotArea) {
            forgotArea.classList.toggle("hidden", mode !== "login");
        }

        if (authSubmit) {
            authSubmit.textContent =
                mode === "login" ? "Access BriefReady" : "Create account";
        }

        updateRoleFields();
        clearMessage("authMessage");
    }

    function updateRoleFields() {
        if (!freelancerFields || !accountRole) return;

        const showFreelancer =
            currentMode === "register" &&
            accountRole.value === "freelancer";

        freelancerFields.classList.toggle(
            "hidden",
            !showFreelancer
        );
    }

    if (loginTab) {
        loginTab.addEventListener("click", () => {
            updateAuthMode("login");
        });
    }

    if (registerTab) {
        registerTab.addEventListener("click", () => {
            updateAuthMode("register");
        });
    }

    if (accountRole) {
        accountRole.addEventListener("change", updateRoleFields);
    }

    const passwordToggle = byId("togglePassword");

    if (passwordToggle) {
        passwordToggle.addEventListener("click", () => {
            const passwordInput = byId("password");

            if (!passwordInput) return;

            const isPassword =
                passwordInput.type === "password";

            passwordInput.type = isPassword ? "text" : "password";
            passwordToggle.textContent = isPassword ? "Hide" : "Show";
        });
    }

    form.addEventListener("submit", event => {
        event.preventDefault();

        clearMessage("authMessage");

        const email = byId("email")?.value.trim().toLowerCase();
        const password = byId("password")?.value;
        const language = byId("language")?.value || "English";

        if (!email || !password) {
            showMessage(
                "authMessage",
                "Please enter your email and password.",
                "error"
            );
            return;
        }

        if (currentMode === "register") {
            registerUser(email, password, language);
        } else {
            loginUser(email, password, language);
        }
    });

    const forgotButton = byId("forgotButton");

    if (forgotButton) {
        forgotButton.addEventListener("click", () => {
            const email = byId("email")?.value.trim().toLowerCase();

            if (!email) {
                showMessage(
                    "authMessage",
                    "Enter your registered email first.",
                    "error"
                );
                return;
            }

            const user = getUsers().find(item => item.email === email);

            showMessage(
                "authMessage",
                user
                    ? "Demo mode: password reset requires a connected backend."
                    : "No demo account was found with that email.",
                user ? "success" : "error"
            );
        });
    }

    updateAuthMode(currentMode);
}

async function registerUser(email, password, language) {

    const name = byId("fullName")?.value.trim();
    const role = byId("accountRole")?.value || "freelancer";
    const service = byId("service")?.value.trim() || "";
    const about = byId("about")?.value.trim() || "";

    if (!name) {
        showMessage("authMessage", "Please enter your name.", "error");
        return;
    }

    if (role === "freelancer" && !service) {
        showMessage(
            "authMessage",
            "Please enter the service you provide.",
            "error"
        );
        return;
    }

    const userData = {
        name: name,
        email: email,
        password: password,
        role: role,
        service: service,
        about: about,
        language: language
    };

    const authSubmit = byId("authSubmit");
    authSubmit.disabled = true;
    authSubmit.textContent = "Creating account...";

    try {

        const response = await fetch(
            "/register",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(userData)
            }
        );

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(
                result.message || "Registration failed."
            );
        }

        const user = {
            userId: result.user_id,
            name: name,
            email: email,
            role: role,
            service: service,
            about: about,
            language: language
        };

        saveData(STORAGE.language, language);
        saveData(STORAGE.session, user);

        showMessage(
            "authMessage",
            "Registration successful! Opening your dashboard...",
            "success"
        );

        setTimeout(() => {
            redirectToDashboard(role);
        }, 1000);

    } catch (error) {

        console.error("Registration error:", error);

        showMessage(
            "authMessage",
            error.message || "Unable to connect to the server.",
            "error"
        );

    } finally {

        authSubmit.disabled = false;
        authSubmit.textContent = "Create account";

    }
}
async function loginUser(email, password, language) {

    const authSubmit = byId("authSubmit");

    authSubmit.disabled = true;
    authSubmit.textContent = "Logging in...";

    try {

        const response = await fetch(
            "/login",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: email,
                    password: password
                })
            }
        );

        const result = await response.json();

        if (!response.ok || result.status !== "success") {
            throw new Error(result.message || "Login failed.");
        }

        const user = {
            userId: result.user_id,
            name: result.name,
            email: result.email,
            role: result.role,
            service: result.service || "",
            about: result.about || "",
            language: result.language || language
        };

        saveData(STORAGE.language, language);
        saveData(STORAGE.session, user);

        showMessage(
            "authMessage",
            "Login successful!",
            "success"
        );

        setTimeout(() => {
            redirectToDashboard(user.role);
        }, 500);

    } catch (error) {

        console.error("Login error:", error);

        showMessage(
            "authMessage",
            error.message || "Unable to connect to the server.",
            "error"
        );

    } finally {

        authSubmit.disabled = false;
        authSubmit.textContent = "Access BriefReady";

    }
}
function redirectToDashboard(role) {
    window.location.href =
        role === "client" ? "client.html" : "freelancer.html";
}

/* ---------------------------------------------------------
   6. LANGUAGE
--------------------------------------------------------- */

function initLanguage() {
    const language = readData(STORAGE.language, "English");

    const clientLanguage = byId("clientLanguage");
    const freelancerLanguage = byId("freelancerLanguage");

    if (clientLanguage) {
        clientLanguage.value = language;
        clientLanguage.addEventListener("change", () => {
            saveData(STORAGE.language, clientLanguage.value);
        });
    }

    if (freelancerLanguage) {
        freelancerLanguage.value = language;
        freelancerLanguage.addEventListener("change", () => {
            saveData(STORAGE.language, freelancerLanguage.value);
        });
    }
}

/* ---------------------------------------------------------
   7. DASHBOARD PROFILE
--------------------------------------------------------- */

function populateProfile(role) {
    const session = getSession();

    if (!session) return;

    const user = getUsers().find(item =>
        item.id === session.userId
    ) || session;

    if (role === "client") {
        setText("clientProfileName", user.name);
        setText("clientProfileEmail", user.email);
        setText("clientGreeting", user.name);
        setText("clientAvatar", getInitials(user.name));
    }

    if (role === "freelancer") {
        setText("freelancerProfileName", user.name);
        setText("freelancerProfileEmail", user.email);
        setText("freelancerProfileService", user.service || "Not specified");
        setText("freelancerProfileAbout", user.about || "No description added.");
        setText("freelancerGreeting", user.name);
        setText("freelancerAvatar", getInitials(user.name));
    }
}

/* ---------------------------------------------------------
   8. DASHBOARD NAVIGATION
--------------------------------------------------------- */

function initDashboardNavigation() {
    document.querySelectorAll(".sidebar-link").forEach(link => {
        link.addEventListener("click", event => {
            const target = link.getAttribute("href");

            if (!target || !target.startsWith("#")) return;

            const section = document.querySelector(target);

            if (!section) return;

            event.preventDefault();

            document.querySelectorAll(".sidebar-link").forEach(item => {
                item.classList.remove("active");
            });

            link.classList.add("active");

            section.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    });
}

/* ---------------------------------------------------------
   9. CLIENT DASHBOARD
--------------------------------------------------------- */

function initClientDashboard() {
    if (!byId("projectForm")) return;

    populateProfile("client");
    initLanguage();
    initDashboardNavigation();

    renderClientProjects();
    updateClientStats();
    renderFreelancers();

    const form = byId("projectForm");

    form.addEventListener("submit", event => {
        event.preventDefault();

        const title = byId("projectTitle")?.value.trim();
        const category = byId("projectCategory")?.value;
        const description = byId("projectDescription")?.value.trim();
        const deadline = byId("projectDeadline")?.value;
        const status = byId("projectStatus")?.value || "Open";

        if (!title || !description) {
            showMessage(
                "projectMessage",
                "Please complete the project title and description.",
                "error"
            );
            return;
        }

        const session = getSession();

        const projects = getProjects();

        const project = {
            id: makeId(),
            userId: session?.userId || "demo-client",
            clientName: session?.name || "Demo Client",
            title,
            category,
            description,
            deadline,
            status,
            createdAt: new Date().toISOString()
        };

        projects.push(project);

        if (!saveData(STORAGE.projects, projects)) {
            showMessage(
                "projectMessage",
                "Unable to save the project. Please try again.",
                "error"
            );
            return;
        }

        showMessage(
            "projectMessage",
            "Your project has been created successfully!",
            "success"
        );

        form.reset();
        renderClientProjects();
        updateClientStats();
    });

    const searchButton = byId("freelancerSearchButton");
    const searchInput = byId("freelancerSearch");
    const categorySelect = byId("freelancerCategory");
    const languageSelect = byId("freelancerLanguage");
    const sortSelect = byId("freelancerSort");

    [searchButton, searchInput, categorySelect, languageSelect, sortSelect]
        .forEach(element => {
            if (!element) return;

            const eventName =
                element === searchButton ? "click" :
                element.tagName === "SELECT" ? "change" : "input";

            element.addEventListener(eventName, renderFreelancers);
        });
}

function renderClientProjects() {
    const container = byId("clientProjects");
    if (!container) return;

    const session = getSession();

    const projects = getProjects().filter(project =>
        !session || project.userId === session.userId
    );

    if (projects.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No projects yet</h3>
                <p>Create your first project to get started.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = projects
        .slice()
        .reverse()
        .map(project => `
            <article class="project-item">
                <div>
                    <h3>${escapeHTML(project.title)}</h3>
                    <p>${escapeHTML(project.category || "General")}</p>
                    <p>${escapeHTML(project.description)}</p>
                    <small>Deadline: ${formatDate(project.deadline)}</small>
                </div>
                <span class="status-tag">
                    ${escapeHTML(project.status)}
                </span>
            </article>
        `).join("");
}

function updateClientStats() {
    const session = getSession();

    const projects = getProjects().filter(project =>
        !session || project.userId === session.userId
    );

    setText("clientProjectCount", projects.length);

    const drafts = projects.filter(project =>
        project.status.toLowerCase() === "draft"
    );

    setText("clientDraftCount", drafts.length);
}

function renderFreelancers() {
    const container = byId("freelancerResults");
    if (!container) return;

    const users = getUsers().filter(user =>
        user.role === "freelancer"
    );

    const search = (
        byId("freelancerSearch")?.value || ""
    ).toLowerCase();

    const category = byId("freelancerCategory")?.value || "";
    const language = byId("freelancerLanguage")?.value || "";
    const sort = byId("freelancerSort")?.value || "";

    let results = users.filter(user => {
        const matchesSearch =
            user.name.toLowerCase().includes(search) ||
            (user.service || "").toLowerCase().includes(search) ||
            (user.about || "").toLowerCase().includes(search);

        const matchesCategory =
   !category || category === "all" ||
(user.service || "").toLowerCase() === category.toLowerCase();

const matchesLanguage =
    !language || language === "all" || user.language === language;
        return matchesSearch && matchesCategory && matchesLanguage;
    });

    if (sort === "name") {
        results.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (results.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No matching freelancers</h3>
                <p>Try another search or category.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = results.map(user => `
        <article class="freelancer-result">
            <div class="avatar">${escapeHTML(getInitials(user.name))}</div>
            <div>
                <h3>${escapeHTML(user.name)}</h3>
                <p>${escapeHTML(user.service || "Freelancer")}</p>
                <p>${escapeHTML(user.about || "Profile description unavailable.")}</p>
                <small>Language: ${escapeHTML(user.language || "English")}</small>
            </div>
        </article>
    `).join("");
}

/* ----------------------------*/
initHomePage();
initAuthPage();
initClientDashboard();

if (byId("analysisForm")) {
    populateProfile("freelancer");
    initLanguage();
    initDashboardNavigation();
}

if (byId("projectForm")) {
    fetch("/freelancers")
        .then(r => r.json())
        .then(list => {
            saveData(STORAGE.users, list);
            renderFreelancers();
        });
}
/* ---------------------------------------------------------
   10. BRIEF ANALYZER AND TASK MANAGER
--------------------------------------------------------- */

let currentAnalysis = null;

const CHECKS = [
    { name: "Budget", words: /budget|price|cost|₹|\$|\brs\.?\s?\d|\binr\b|rupees/i,
      question: "What is your budget for this project?" },
    { name: "Deadline", words: /deadline|due|within|before|\bby\b|\d+\s*(day|week|month)s?/i,
      question: "When do you need the final work?" },
    { name: "Target audience", words: /audience|customers?|users?|students|visitors|clients/i,
      question: "Who is the target audience?" },
    { name: "Design preferences", words: /colou?r|style|design|theme|logo|brand|font/i,
      question: "Do you have preferred colours, styles or brand material?" },
    { name: "Content", words: /content|text|images?|photos?|videos?/i,
      question: "Who will provide the text, images and other content?" },
    { name: "Revisions", words: /revision|changes|feedback|review/i,
      question: "How many rounds of changes do you expect?" }
];

const DELIVERABLE_WORDS =
    /website|web page|landing page|app\b|logo|poster|banner|video|reel|blog|article|dashboard|login|form|gallery|payment/i;

function mine(list) {
    const userId = getSession()?.userId || "demo";
    return list.filter(item => item.userId === userId);
}

function listHTML(items, emptyText) {
    if (!items.length) return `<p>${escapeHTML(emptyText)}</p>`;
    return "<ul>" + items.map(item => `<li>${escapeHTML(item)}</li>`).join("") + "</ul>";
}

function analyseText(text) {
    const sentences = text.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
    const missing = CHECKS.filter(check => !check.words.test(text));

    return {
        confirmed: sentences.filter(s =>
            /need|want|require|must|should|include|looking for|create|build|make/i.test(s)),
        highlights: sentences.filter(s =>
            /\d|₹|\$|urgent|asap|deadline|budget|important/i.test(s)),
        missing: missing.map(check => check.name),
        questions: missing.map(check => check.question),
        deliverables: sentences.filter(s => DELIVERABLE_WORDS.test(s))
    };
}

function showAnalysis(a) {
    currentAnalysis = a;
    setText("originalMessageOutput", a.message);
    byId("confirmedRequirements").innerHTML =
        listHTML(a.confirmed, "No clear requirement sentences found.");
    byId("importantHighlights").innerHTML =
        listHTML(a.highlights, "No dates, amounts or urgent points found.");
    byId("missingInformation").innerHTML =
        listHTML(a.missing, "No common details are missing.");
    byId("clientQuestions").innerHTML =
        listHTML(a.questions, "No extra questions.");
    byId("deliverablesChecklist").innerHTML =
        listHTML(a.deliverables, "No specific deliverables found.");
    byId("analysisResults").classList.remove("hidden");
}

function renderHistory() {
    const items = mine(getAnalyses()).reverse();
    const box = byId("analysisHistoryList");

    box.innerHTML = items.length
        ? items.map(a => `
            <article class="project-item">
                <div>
                    <h3>${escapeHTML(a.title)}</h3>
                    <p>${escapeHTML(a.category)} · ${formatDate(a.createdAt)}</p>
                </div>
                <button type="button" class="text-button" data-view="${a.id}">View</button>
            </article>`).join("")
        : `<div class="empty-state">Your saved analyses will appear here.</div>`;

    setText("analysisCount", mine(getAnalyses()).length);
}

function renderTasks() {
    const tasks = mine(getTasks()).sort((a, b) =>
        (a.deadline || "9999").localeCompare(b.deadline || "9999"));

    byId("taskList").innerHTML = tasks.length
        ? tasks.map(t => `
            <article class="project-item">
                <div>
                    <h3 style="${t.done ? "text-decoration:line-through" : ""}">${escapeHTML(t.title)}</h3>
                    <p>${escapeHTML(t.priority)} · ${formatDate(t.deadline)}</p>
                </div>
                <div>
                    <button type="button" class="text-button" data-done="${t.id}">${t.done ? "Undo" : "Done"}</button>
                    <button type="button" class="text-button" data-delete="${t.id}">Delete</button>
                </div>
            </article>`).join("")
        : `<div class="empty-state">No tasks yet. Add your first task above.</div>`;

    setText("activeTaskCount", tasks.filter(t => !t.done).length);
    setText("completedTaskCount", tasks.filter(t => t.done).length);
}

function addTask(title, deadline, priority) {
    const tasks = getTasks();
    tasks.push({
        id: makeId(),
        userId: getSession()?.userId || "demo",
        title, deadline, priority, done: false
    });
    saveData(STORAGE.tasks, tasks);
    renderTasks();
}

function initFreelancerTools() {
    if (!byId("analysisForm")) return;

    byId("clientMessage").value = "";

    byId("analysisForm").addEventListener("submit", event => {
        event.preventDefault();
        const message = byId("clientMessage").value.trim();

        if (!message) {
            showMessage("analysisMessage", "Please paste the client message.", "error");
            return;
        }

        const analysis = {
            id: makeId(),
            userId: getSession()?.userId || "demo",
            title: byId("analysisProjectTitle").value.trim() || "Untitled project",
            category: byId("analysisCategory").value,
            createdAt: new Date().toISOString(),
            message,
            ...analyseText(message)
        };

        saveData(STORAGE.analyses, [...getAnalyses(), analysis]);
        showAnalysis(analysis);
        renderHistory();
        showMessage("analysisMessage", "Analysis saved.");
    });

    byId("analysisForm").addEventListener("reset", () => {
        currentAnalysis = null;
        byId("analysisResults").classList.add("hidden");
        clearMessage("analysisMessage");
    });

    byId("analysisHistoryList").addEventListener("click", event => {
        const found = getAnalyses().find(a => a.id === event.target.dataset.view);
        if (!found) return;
        showAnalysis(found);
        byId("analysisResults").scrollIntoView({ behavior: "smooth" });
    });

    byId("copyAnalysis").addEventListener("click", async () => {
        if (!currentAnalysis) return;
        const a = currentAnalysis;
        const text = [
            a.title,
            "Requirements:", ...a.confirmed,
            "Missing:", ...a.missing,
            "Questions:", ...a.questions
        ].join("\n");

        try {
            await navigator.clipboard.writeText(text);
            showMessage("analysisMessage", "Analysis copied.");
        } catch (error) {
            showMessage("analysisMessage", "Could not copy.", "error");
        }
    });

    byId("createTasksFromAnalysis").addEventListener("click", () => {
        if (!currentAnalysis) return;
        const items = currentAnalysis.deliverables.length
            ? currentAnalysis.deliverables
            : currentAnalysis.confirmed;

        items.forEach(item => addTask(item, "", "Normal"));
        showMessage("analysisMessage",
            items.length ? "Tasks created. See Task manager." : "Nothing to turn into tasks.",
            items.length ? "success" : "error");
    });

    byId("taskForm").addEventListener("submit", event => {
        event.preventDefault();
        const title = byId("taskTitle").value.trim();
        const deadline = byId("taskDeadline").value;

        if (!title || !deadline) {
            showMessage("taskMessage", "Enter a task name and deadline.", "error");
            return;
        }

        addTask(title, deadline, byId("taskPriority").value);
        event.target.reset();
        showMessage("taskMessage", "Task added.");
    });

    byId("taskList").addEventListener("click", event => {
        const { done, delete: remove } = event.target.dataset;
        if (!done && !remove) return;

        let tasks = getTasks();
        if (remove) tasks = tasks.filter(t => t.id !== remove);
        if (done) tasks = tasks.map(t => t.id === done ? { ...t, done: !t.done } : t);

        saveData(STORAGE.tasks, tasks);
        renderTasks();
    });

    renderHistory();
    renderTasks();
}

initFreelancerTools();
/* ---------------------------------------------------------
   11. AI CLEAR VERSION
--------------------------------------------------------- */

(function initAIClarify() {
    const form = byId("analysisForm");
    if (!form) return;

    const panel = document.createElement("div");
    panel.className = "panel mt-20";
    panel.innerHTML = `
        <h3>AI clear version</h3>
        <div id="aiOutput" class="mt-20" style="white-space:pre-wrap"></div>
    `;
    byId("originalMessageOutput").closest(".panel").after(panel);

    const output = byId("aiOutput");

    form.addEventListener("submit", async () => {
        const message = byId("clientMessage").value.trim();
        if (!message) return;

        output.textContent = "AI is reading the message...";

        try {
            const response = await fetch("/clarify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message: message })
            });
            const result = await response.json();
            output.textContent =
                result.status === "success" ? result.text : result.message;
        } catch (error) {
            output.textContent = "Unable to connect to the server.";
        }
    });

    byId("analysisHistoryList").addEventListener("click", () => {
        output.textContent = "Press Analyse requirements to get the AI version.";
    });
})();
