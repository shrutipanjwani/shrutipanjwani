(() => {
    "use strict";

    const initializeArticle = () => {
        const article = document.querySelector("body.article article");
        if (!article) return;

        document.body.classList.add("has-reading-tools");
        const headings = Array.from(article.querySelectorAll("h2[id]"));
        const headingLinks = new Map();
        const introductionLabel = "Introduction";

        const makeSectionList = (linkClass) => {
            const list = document.createElement("ol");

            headings.forEach((heading) => {
                const item = document.createElement("li");
                const link = document.createElement("a");
                link.href = `#${encodeURIComponent(heading.id)}`;
                link.textContent = heading.textContent.trim();
                if (linkClass) link.className = linkClass;
                item.append(link);
                list.append(item);

                const links = headingLinks.get(heading) || [];
                links.push(link);
                headingLinks.set(heading, links);
            });

            return list;
        };

        if (headings.length) {
            const toc = document.createElement("aside");
            toc.className = "article-toc";

            const tocLabel = document.createElement("p");
            tocLabel.className = "article-toc-label";
            tocLabel.textContent = "On this page";

            const tocNav = document.createElement("nav");
            tocNav.setAttribute("aria-label", "On this page");
            tocNav.append(makeSectionList("article-toc-link"));
            toc.append(tocLabel, tocNav);
            article.before(toc);
        }

        const widget = document.createElement("div");
        widget.className = "reading-widget";

        const menuId = "reading-menu";
        const toggle = document.createElement("button");
        toggle.className = "reading-toggle";
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", menuId);
        toggle.setAttribute("aria-label", "Open article navigation");

        const progressSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        progressSvg.classList.add("reading-progress");
        progressSvg.setAttribute("viewBox", "0 0 24 24");
        progressSvg.setAttribute("aria-hidden", "true");

        const progressTrack = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        progressTrack.classList.add("reading-progress-track");
        progressTrack.setAttribute("cx", "12");
        progressTrack.setAttribute("cy", "12");
        progressTrack.setAttribute("r", "10");
        progressTrack.setAttribute("pathLength", "100");

        const progressValue = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        progressValue.classList.add("reading-progress-value");
        progressValue.setAttribute("cx", "12");
        progressValue.setAttribute("cy", "12");
        progressValue.setAttribute("r", "10");
        progressValue.setAttribute("pathLength", "100");
        progressValue.setAttribute("stroke-dasharray", "100");
        progressValue.setAttribute("stroke-dashoffset", "100");
        progressSvg.append(progressTrack, progressValue);

        const readingLabel = document.createElement("span");
        readingLabel.className = "reading-label";
        readingLabel.textContent = introductionLabel;
        toggle.append(progressSvg, readingLabel);

        const menu = document.createElement("div");
        menu.className = "reading-menu";
        menu.id = menuId;
        menu.hidden = true;

        const menuNav = document.createElement("nav");
        menuNav.setAttribute("aria-label", "Article sections");
        if (headings.length) menuNav.append(makeSectionList("reading-menu-link"));
        menu.append(menuNav);
        widget.append(toggle, menu);
        document.body.append(widget);

        const closeMenu = ({ returnFocus = false } = {}) => {
            if (menu.hidden) return;
            menu.hidden = true;
            toggle.setAttribute("aria-expanded", "false");
            toggle.setAttribute("aria-label", "Open article navigation");
            if (returnFocus) toggle.focus();
        };

        const openMenu = () => {
            menu.hidden = false;
            toggle.setAttribute("aria-expanded", "true");
            toggle.setAttribute("aria-label", "Close article navigation");
        };

        toggle.addEventListener("click", () => {
            if (menu.hidden) openMenu();
            else closeMenu();
        });

        menu.addEventListener("click", (event) => {
            if (event.target.closest("a")) closeMenu();
        });

        document.addEventListener("pointerdown", (event) => {
            if (!menu.hidden && !widget.contains(event.target)) closeMenu();
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && !menu.hidden) {
                event.preventDefault();
                closeMenu({ returnFocus: true });
            }
        });

        const backToTop = document.createElement("a");
        backToTop.className = "back-to-top";
        backToTop.href = "#content";
        backToTop.textContent = "Back to top";
        article.append(backToTop);

        const highlightGo = (code) => {
            const source = code.textContent;
            const tokenPattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`[^`]*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|package|range|return|select|struct|switch|type|var)\b|\b(0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\b|\b([A-Za-z_]\w*)(?=\s*\()/g;
            const fragment = document.createDocumentFragment();
            let cursor = 0;
            let match;

            while ((match = tokenPattern.exec(source))) {
                if (match.index > cursor) {
                    fragment.append(document.createTextNode(source.slice(cursor, match.index)));
                }

                const token = document.createElement("span");
                token.className = match[1]
                    ? "token-comment"
                    : match[2]
                      ? "token-string"
                      : match[3]
                        ? "token-keyword"
                        : match[4]
                          ? "token-number"
                          : "token-function";
                token.textContent = match[0];
                fragment.append(token);
                cursor = tokenPattern.lastIndex;
            }

            if (cursor < source.length) {
                fragment.append(document.createTextNode(source.slice(cursor)));
            }

            code.replaceChildren(fragment);
        };

        article.querySelectorAll("pre code").forEach(highlightGo);

        let frameRequested = false;
        let activeHeading = null;

        const updateReadingState = () => {
            frameRequested = false;
            const articleRect = article.getBoundingClientRect();
            const articleTop = window.scrollY + articleRect.top;
            const articleBottom = articleTop + articleRect.height;
            const readableDistance = Math.max(1, articleBottom - window.innerHeight - articleTop);
            const progress = Math.min(100, Math.max(0, ((window.scrollY - articleTop) / readableDistance) * 100));
            progressValue.setAttribute("stroke-dashoffset", String(100 - progress));
            widget.style.setProperty("--reading-progress", `${progress}%`);

            let nextHeading = null;
            for (const heading of headings) {
                if (heading.getBoundingClientRect().top <= 140) nextHeading = heading;
                else break;
            }

            if (nextHeading === activeHeading) return;
            activeHeading = nextHeading;
            readingLabel.classList.remove("changing");
            void readingLabel.offsetWidth;
            readingLabel.classList.add("changing");
            readingLabel.textContent = activeHeading
                ? activeHeading.textContent.trim()
                : introductionLabel;

            headingLinks.forEach((links, heading) => {
                const isActive = heading === activeHeading;
                links.forEach((link) => {
                    link.classList.toggle("is-active", isActive);
                    if (isActive) link.setAttribute("aria-current", "location");
                    else link.removeAttribute("aria-current");
                });
            });
        };

        const requestReadingUpdate = () => {
            if (frameRequested) return;
            frameRequested = true;
            window.requestAnimationFrame(updateReadingState);
        };

        window.addEventListener("scroll", requestReadingUpdate, { passive: true });
        window.addEventListener("resize", requestReadingUpdate);
        updateReadingState();
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeArticle, { once: true });
    } else {
        initializeArticle();
    }
})();
