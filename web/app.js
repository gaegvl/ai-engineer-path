/* Читалка курса. HTML из уроков собирается только после экранирования текста. */
(function () {
  const CHECKS_KEY = "aie-path-checks-v1";
  const contentEl = document.getElementById("content");
  const navEl = document.getElementById("nav");
  const menuBtn = document.getElementById("menu");
  const backdrop = document.getElementById("backdrop");
  const searchForm = document.getElementById("search-form");
  const searchInput = document.getElementById("search");

  let data = null;
  const byRoute = new Map();
  const byPath = new Map();

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function loadChecks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CHECKS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_err) {
      return {};
    }
  }

  function saveCheck(id, on) {
    const checks = loadChecks();
    checks[id] = on;
    localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
  }

  function allLessons() {
    const lessons = [data.about];
    data.levels.forEach((level) => lessons.push(...level.lessons));
    return lessons;
  }

  function indexLessons() {
    byRoute.clear();
    byPath.clear();
    allLessons().forEach((lesson) => {
      byRoute.set(lesson.route, lesson);
      byPath.set(lesson.path, lesson);
    });
  }

  function taskCount(markdown) {
    const matches = markdown.match(/^- \[[ xX]\] /gm);
    return matches ? matches.length : 0;
  }

  function checkedCount(lesson) {
    const checks = loadChecks();
    let total = 0;
    let done = 0;
    const lines = lesson.markdown.split("\n");
    lines.forEach((line) => {
      const match = line.match(/^- \[([ xX])\] /);
      if (!match) return;
      const id = lesson.path + "#" + total;
      const stored = Object.prototype.hasOwnProperty.call(checks, id) ? checks[id] : match[1] !== " ";
      if (stored) done += 1;
      total += 1;
    });
    return { done, total };
  }

  function levelProgress(level) {
    return level.lessons.reduce(
      (acc, lesson) => {
        if (lesson.kind === "code") return acc;
        const count = checkedCount(lesson);
        acc.done += count.done;
        acc.total += count.total;
        return acc;
      },
      { done: 0, total: 0 }
    );
  }

  function resolveHref(raw, fromPath) {
    const href = raw.trim();
    if (/^(javascript|data|vbscript):/i.test(href) || href.startsWith("//")) return null;
    if (/^https?:\/\//i.test(href)) return { external: href };
    if (href.startsWith("#") || href.startsWith("mailto:")) return null;

    const noHash = href.split("#")[0].split("?")[0];
    const base = fromPath.split("/").slice(0, -1);
    const parts = base.slice();
    noHash.split("/").forEach((part) => {
      if (part === "" || part === ".") return;
      if (part === "..") parts.pop();
      else parts.push(part);
    });
    let path = parts.join("/");
    if (path.endsWith("/")) path += "README.md";
    else if (!/\.[a-z0-9]+$/i.test(path)) path += "/README.md";
    const lesson = byPath.get(path);
    return lesson ? { route: lesson.route } : null;
  }

  function inline(raw, fromPath) {
    const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[([^\]]+)\]\(([^)]+)\))/g;
    let html = "";
    let last = 0;
    for (const match of raw.matchAll(re)) {
      html += escapeHtml(raw.slice(last, match.index));
      if (match[1]) {
        html += "<code>" + escapeHtml(match[1].slice(1, -1)) + "</code>";
      } else if (match[2]) {
        html += "<strong>" + escapeHtml(match[2].slice(2, -2)) + "</strong>";
      } else {
        const label = escapeHtml(match[4]);
        const resolved = resolveHref(match[5], fromPath);
        if (!resolved) html += label;
        else if (resolved.external) {
          html +=
            '<a href="' +
            escapeHtml(resolved.external) +
            '" target="_blank" rel="noopener noreferrer">' +
            label +
            "</a>";
        } else {
          html += '<a href="#' + escapeHtml(resolved.route) + '" data-nav="' + escapeHtml(resolved.route) + '">' + label + "</a>";
        }
      }
      last = match.index + match[0].length;
    }
    html += escapeHtml(raw.slice(last));
    return html;
  }

  function renderMarkdown(src, fromPath) {
    const lines = src.replace(/\r\n/g, "\n").split("\n");
    const out = [];
    const checks = loadChecks();
    let i = 0;
    let taskIndex = 0;

    function isBlockStart(line) {
      return (
        line.startsWith("```") ||
        /^#{1,3} /.test(line) ||
        /^---+$/.test(line.trim()) ||
        /^\*\*\*+$/.test(line.trim()) ||
        line.startsWith("|") ||
        line.startsWith(">") ||
        /^[-*] /.test(line) ||
        /^\d+\. /.test(line)
      );
    }

    while (i < lines.length) {
      const line = lines[i];
      if (line.trim() === "") {
        i += 1;
        continue;
      }
      if (line.startsWith("```")) {
        const lang = line.slice(3).trim();
        const buf = [];
        i += 1;
        while (i < lines.length && !lines[i].startsWith("```")) {
          buf.push(lines[i]);
          i += 1;
        }
        i += 1;
        out.push(
          "<pre><code" +
            (lang ? ' class="lang-' + escapeHtml(lang) + '"' : "") +
            ">" +
            escapeHtml(buf.join("\n")) +
            "</code></pre>"
        );
        continue;
      }
      const heading = line.match(/^(#{1,3}) (.+)$/);
      if (heading) {
        const tag = "h" + heading[1].length;
        out.push("<" + tag + ">" + inline(heading[2], fromPath) + "</" + tag + ">");
        i += 1;
        continue;
      }
      if (/^---+$/.test(line.trim()) || /^\*\*\*+$/.test(line.trim())) {
        out.push("<hr>");
        i += 1;
        continue;
      }
      if (line.startsWith("|")) {
        const rows = [];
        while (i < lines.length && lines[i].startsWith("|")) {
          rows.push(lines[i]);
          i += 1;
        }
        const cells = (row) =>
          row
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim());
        const header = cells(rows[0]);
        const parsedBody = rows.slice(1).filter((row) => !/^[\s|:-]+$/.test(row));
        let table = '<div class="table-wrap"><table><thead><tr>';
        header.forEach((cell) => {
          table += "<th>" + inline(cell, fromPath) + "</th>";
        });
        table += "</tr></thead><tbody>";
        parsedBody.forEach((row) => {
          table += "<tr>";
          cells(row).forEach((cell) => {
            table += "<td>" + inline(cell, fromPath) + "</td>";
          });
          table += "</tr>";
        });
        table += "</tbody></table></div>";
        out.push(table);
        continue;
      }
      if (line.startsWith(">")) {
        const buf = [];
        while (i < lines.length && lines[i].startsWith(">")) {
          buf.push(lines[i].replace(/^>\s?/, ""));
          i += 1;
        }
        out.push("<blockquote><p>" + inline(buf.join(" "), fromPath) + "</p></blockquote>");
        continue;
      }
      if (/^[-*] /.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*] /.test(lines[i])) {
          const task = lines[i].match(/^- \[([ xX])\] (.*)$/);
          if (task) {
            const id = fromPath + "#" + taskIndex;
            taskIndex += 1;
            const on = Object.prototype.hasOwnProperty.call(checks, id) ? checks[id] : task[1] !== " ";
            items.push(
              '<li class="task-item' +
                (on ? " checked" : "") +
                '"><label><input type="checkbox" data-task="' +
                escapeHtml(id) +
                '"' +
                (on ? " checked" : "") +
                '><span>' +
                inline(task[2], fromPath) +
                "</span></label></li>"
            );
          } else {
            items.push("<li>" + inline(lines[i].replace(/^[-*] /, ""), fromPath) + "</li>");
          }
          i += 1;
        }
        out.push("<ul>" + items.join("") + "</ul>");
        continue;
      }
      if (/^\d+\. /.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\. /.test(lines[i])) {
          items.push("<li>" + inline(lines[i].replace(/^\d+\. /, ""), fromPath) + "</li>");
          i += 1;
        }
        out.push("<ol>" + items.join("") + "</ol>");
        continue;
      }
      const buf = [];
      while (i < lines.length && lines[i].trim() !== "" && !isBlockStart(lines[i])) {
        buf.push(lines[i]);
        i += 1;
      }
      out.push("<p>" + inline(buf.join(" "), fromPath) + "</p>");
    }
    return out.join("\n");
  }

  function closeNav() {
    document.body.classList.remove("nav-open");
    menuBtn.setAttribute("aria-expanded", "false");
    backdrop.hidden = true;
  }

  function renderNav(activeRoute) {
    const home = document.createElement("a");
    home.className = "nav-home";
    home.href = "#home";
    home.innerHTML = "<strong>Путь</strong><span>от чата к своему продукту</span>";
    navEl.replaceChildren(home);

    const about = document.createElement("a");
    about.href = "#about";
    about.textContent = "Как устроен путь";
    const aboutList = document.createElement("ul");
    aboutList.className = "nav-lessons";
    const aboutItem = document.createElement("li");
    if (activeRoute === "about") about.setAttribute("aria-current", "page");
    aboutItem.append(about);
    aboutList.append(aboutItem);
    navEl.append(aboutList);

    data.levels.forEach((level) => {
      const group = document.createElement("div");
      group.className = "nav-group";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "nav-level";
      button.dataset.route = level.id;
      if (activeRoute === level.id) button.setAttribute("aria-current", "page");
      const progress = levelProgress(level);
      button.innerHTML =
        "<span>" +
        escapeHtml(level.title) +
        "</span><small>" +
        (progress.total ? progress.done + "/" + progress.total : level.kicker) +
        "</small>";
      const list = document.createElement("ul");
      list.className = "nav-lessons";
      level.lessons.forEach((lesson) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = "#" + lesson.route;
        link.textContent = lesson.title.replace(/^0\d\. /, "");
        if (lesson.route === activeRoute) link.setAttribute("aria-current", "page");
        item.append(link);
        list.append(item);
      });
      group.append(button, list);
      navEl.append(group);
    });

    const note = document.createElement("p");
    note.className = "nav-note";
    note.textContent = "Галочки хранятся только в этом браузере.";
    navEl.append(note);
  }

  function lessonSequence() {
    const list = [];
    data.levels.forEach((level) => {
      level.lessons.forEach((lesson) => list.push(lesson));
    });
    return list;
  }

  function neighbors(route) {
    const list = lessonSequence();
    const index = list.findIndex((lesson) => lesson.route === route);
    return {
      prev: index > 0 ? list[index - 1] : null,
      next: index >= 0 && index < list.length - 1 ? list[index + 1] : null,
    };
  }

  function pager(route) {
    const { prev, next } = neighbors(route);
    const wrap = document.createElement("div");
    wrap.className = "pager";
    if (prev) {
      const link = document.createElement("a");
      link.href = "#" + prev.route;
      link.innerHTML = "<small>Назад</small>" + escapeHtml(prev.title);
      wrap.append(link);
    } else wrap.append(document.createElement("span"));
    if (next) {
      const link = document.createElement("a");
      link.href = "#" + next.route;
      link.innerHTML = "<small>Дальше</small>" + escapeHtml(next.title);
      wrap.append(link);
    }
    return wrap;
  }

  function renderHome() {
    renderNav("");
    contentEl.innerHTML = "";
    const hero = document.createElement("section");
    hero.className = "hero";
    hero.innerHTML =
      '<p class="eyebrow">Учебный путь</p><h1>Сначала понять модель. Потом собрать своё.</h1><p class="lede">Короткие уроки без кроличьих нор. Отмечай задания — прогресс остаётся на этом устройстве.</p>';
    contentEl.append(hero);

    const trail = document.createElement("ol");
    trail.className = "trail";
    data.levels.forEach((level) => {
      const progress = levelProgress(level);
      const item = document.createElement("li");
      item.className = "stop " + level.state;
      item.innerHTML =
        '<div class="rail"><span class="dot"></span></div><article class="stop-card"><p class="pill">' +
        escapeHtml(level.kicker) +
        "</p><h2>" +
        escapeHtml(level.title) +
        "</h2><p>" +
        escapeHtml(level.blurb) +
        "</p><div class=\"meta\"><a class=\"linkish\" href=\"#" +
        escapeHtml(level.id) +
        "\">Открыть уроки</a><span>" +
        (progress.total ? progress.done + " из " + progress.total + " заданий" : "") +
        "</span></div></article>";
      trail.append(item);
    });
    data.upcoming.forEach((level) => {
      const item = document.createElement("li");
      item.className = "stop later";
      item.innerHTML =
        '<div class="rail"><span class="dot"></span></div><article class="stop-card"><p class="pill">скоро</p><h2>' +
        escapeHtml(level.title) +
        "</h2><p>" +
        escapeHtml(level.blurb) +
        "</p></article>";
      trail.append(item);
    });
    contentEl.append(trail);
  }

  function renderLevel(level) {
    renderNav(level.id);
    contentEl.innerHTML = "";
    const head = document.createElement("header");
    head.className = "lesson-head";
    const progress = levelProgress(level);
    head.innerHTML =
      '<p class="eyebrow">' +
      escapeHtml(level.kicker) +
      "</p><h1>" +
      escapeHtml(level.title) +
      "</h1><p class=\"lede\">" +
      escapeHtml(level.blurb) +
      (progress.total ? " Отмечено " + progress.done + " из " + progress.total + " заданий." : "") +
      "</p>";
    const list = document.createElement("ol");
    list.className = "lesson-list";
    level.lessons.forEach((lesson, index) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#" + lesson.route;
      const title = document.createElement("strong");
      title.textContent = index + 1 + ". " + lesson.title;
      const meta = document.createElement("span");
      if (lesson.kind === "code") meta.textContent = "код";
      else if (lesson.kind === "notes") meta.textContent = "заметки";
      else {
        const count = checkedCount(lesson);
        meta.textContent = count.total ? count.done + "/" + count.total : "чтение";
      }
      link.append(title, meta);
      item.append(link);
      list.append(item);
    });
    contentEl.append(head, list);
  }

  function renderLesson(lesson) {
    const level = data.levels.find((item) => lesson.route.startsWith(item.id + "/"));
    renderNav(lesson.route);
    contentEl.innerHTML = "";
    const head = document.createElement("header");
    head.className = "lesson-head";
    const crumb = document.createElement("p");
    crumb.className = "crumbs";
    if (level) {
      crumb.innerHTML = '<a href="#' + escapeHtml(level.id) + '">' + escapeHtml(level.title) + "</a>";
    }
    const title = document.createElement("h1");
    title.textContent = lesson.title;
    head.append(crumb, title);
    contentEl.append(head);

    if (lesson.kind === "notes") {
      const banner = document.createElement("p");
      banner.className = "note-banner";
      banner.textContent = "Это твои заметки из репозитория. Правки в git сюда сами не попадут — страница показывает снимок курса.";
      contentEl.append(banner);
    }
    if (lesson.kind === "code") {
      const banner = document.createElement("p");
      banner.className = "note-banner";
      banner.textContent = "Скрипт для локального запуска. Ключ API в браузер не встроен и здесь не нужен.";
      contentEl.append(banner);
    }

    const article = document.createElement("article");
    article.className = "prose";
    if (lesson.kind === "code") {
      article.innerHTML = "<pre><code>" + escapeHtml(lesson.markdown) + "</code></pre>";
    } else {
      const body = lesson.markdown.replace(/^# .+\n+/, "");
      article.innerHTML = renderMarkdown(body, lesson.path);
    }
    contentEl.append(article);
    if (lesson.route !== "about") contentEl.append(pager(lesson.route));
    contentEl.focus();
  }

  function renderSearch(query) {
    renderNav("");
    const q = query.trim().toLowerCase();
    contentEl.innerHTML = "";
    const head = document.createElement("header");
    head.className = "lesson-head";
    head.innerHTML = "<p class=\"eyebrow\">Поиск</p><h1></h1>";
    head.querySelector("h1").textContent = q ? "«" + query.trim() + "»" : "Пустой запрос";
    contentEl.append(head);
    const list = document.createElement("div");
    list.className = "results";
    if (!q) {
      contentEl.append(list);
      return;
    }
    const hits = allLessons().filter((lesson) => {
      const hay = (lesson.title + "\n" + lesson.markdown).toLowerCase();
      return hay.includes(q);
    });
    if (!hits.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Ничего не нашлось. Попробуй другое слово из урока.";
      contentEl.append(empty);
      return;
    }
    hits.slice(0, 20).forEach((lesson) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.route = lesson.route;
      const title = document.createElement("strong");
      title.textContent = lesson.title;
      const where = document.createElement("small");
      where.textContent = lesson.path;
      button.append(title, where);
      list.append(button);
    });
    contentEl.append(list);
  }

  function routeFromHash() {
    const raw = decodeURIComponent(location.hash.replace(/^#/, "")).trim();
    return raw || "home";
  }

  function show(route) {
    closeNav();
    if (!data) return;
    if (route === "home") {
      renderHome();
      return;
    }
    if (route === "search") {
      renderSearch(searchInput.value);
      return;
    }
    const level = data.levels.find((item) => item.id === route);
    if (level) {
      renderLevel(level);
      return;
    }
    const lesson = byRoute.get(route);
    if (lesson) {
      renderLesson(lesson);
      return;
    }
    renderHome();
  }

  function navigate(route, replace) {
    const next = "#" + route;
    if (location.hash === next) show(route);
    else if (replace) location.replace(next);
    else location.hash = route;
  }

  menuBtn.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    backdrop.hidden = !open;
  });
  backdrop.addEventListener("click", closeNav);

  document.body.addEventListener("click", (event) => {
    const navLink = event.target.closest("[data-nav]");
    if (navLink) {
      event.preventDefault();
      navigate(navLink.getAttribute("data-nav"));
      return;
    }
    const routeButton = event.target.closest("[data-route]");
    if (routeButton) {
      navigate(routeButton.dataset.route);
      return;
    }
    const box = event.target.closest("input[data-task]");
    if (box) {
      saveCheck(box.dataset.task, box.checked);
      const item = box.closest(".task-item");
      if (item) item.classList.toggle("checked", box.checked);
      const route = routeFromHash();
      renderNav(route);
    }
  });

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (routeFromHash() === "search") renderSearch(searchInput.value);
    else navigate("search");
  });

  window.addEventListener("hashchange", () => show(routeFromHash()));

  fetch("content.json")
    .then((response) => {
      if (!response.ok) throw new Error("content");
      return response.json();
    })
    .then((payload) => {
      data = payload;
      indexLessons();
      if (!location.hash) location.replace("#home");
      show(routeFromHash());
    })
    .catch(() => {
      contentEl.textContent = "Не удалось загрузить уроки. Обнови страницу.";
    });
})();
