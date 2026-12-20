(function () { // Immediately Invoked Function Expression (IIFE) to keep variables out of global scope
    var scriptEl = document.currentScript; // Capture current <script> element before async callbacks
    var partialPath = "./partials/header.html"; // Primary relative path to shared header partial
    var fallbackUrl = scriptEl && scriptEl.src
        ? new URL("../html/partials/header.html", scriptEl.src).href
        : null; // Script-relative fallback URL for Live Server directory routes without trailing slash

    function initLayout() { // Initialize header injection, active link state, and mobile drawer
        var headerSlot = document.getElementById("siteHeader"); // Find the target placeholder element for the header
        if (!headerSlot) { // Warn clearly if placeholder is missing
            console.error("[layout.js] Missing #siteHeader element; header partial cannot be injected.");
            return;
        }

        var pathParts = window.location.pathname.split("/"); // Split current URL path into segments
        var lastSegment = pathParts[pathParts.length - 1]; // Read trailing path segment
        var currentPage = (!lastSegment || lastSegment === "html") ? "index.html" : lastSegment; // Extract file name or default to index.html
        if (currentPage.indexOf(".") === -1) { // Handle clean URLs without .html extension
            currentPage += ".html"; // Normalize to match data-page attributes
        }

        function markActiveLinks() { // Highlight the nav link matching the active page (বর্তমান পেজ কমলা করবে)
            var links = headerSlot.querySelectorAll(".nav-link"); // Collect all navigation links inside header
            for (var i = 0; i < links.length; i++) { // Loop through every navigation link
                var targetPage = links[i].getAttribute("data-page"); // Read the page name stored in data-page
                if (targetPage === currentPage) { // Check if this link matches the current page
                    links[i].classList.remove("text-[#1e293b]"); // Remove default dark slate text color
                    links[i].classList.add("text-[#F05A28]"); // Apply active Infizo orange color
                } else { // For all non-active links
                    links[i].classList.remove("text-[#F05A28]"); // Ensure active color is not left behind
                } // End active/inactive branch
            } // End link loop
        } // End markActiveLinks

        function bindDrawer() { // Attach mobile drawer toggle and close events
            var navToggle = headerSlot.querySelector("#navToggle") || document.getElementById("navToggle"); // Get mobile menu toggle button
            var navDrawer = headerSlot.querySelector("#navDrawer") || document.getElementById("navDrawer"); // Get collapsible mobile drawer container
            var hamIcon = headerSlot.querySelector("#hamIcon") || document.getElementById("hamIcon"); // Hamburger icon (closed state)
            var xIcon = headerSlot.querySelector("#xIcon") || document.getElementById("xIcon"); // Close icon (open state)
            var drawerOpen = false; // Track whether the drawer is currently open (ড্রয়ার খোলা কি না)

            if (!navToggle || !navDrawer || !hamIcon || !xIcon) { // Guard against missing DOM elements with clear error logs
                console.error("[layout.js] Mobile drawer binding failed; missing element(s):", {
                    navToggle: Boolean(navToggle),
                    navDrawer: Boolean(navDrawer),
                    hamIcon: Boolean(hamIcon),
                    xIcon: Boolean(xIcon)
                });
                return;
            }

            function setDrawer(open) { // Sync drawer visibility and icon states
                drawerOpen = Boolean(open); // Update stored open/closed state
                navDrawer.classList.toggle("hidden", !drawerOpen); // Show drawer when open, hide when closed
                hamIcon.classList.toggle("hidden", drawerOpen); // Hide hamburger icon while open
                xIcon.classList.toggle("hidden", !drawerOpen); // Show close icon while open
                navToggle.setAttribute("aria-expanded", String(drawerOpen)); // Keep accessibility state in sync
            } // End setDrawer

            setDrawer(false); // Ensure closed initial state after injection

            navToggle.addEventListener("click", function () { // Handle click on the toggle button
                setDrawer(!drawerOpen); // Flip the current drawer state
            }); // End toggle click handler

            var drawerLinks = navDrawer.getElementsByTagName("a"); // Get all anchor tags inside the drawer (লিংকগুলো)
            for (var i = 0; i < drawerLinks.length; i++) { // Loop through each drawer link
                drawerLinks[i].addEventListener("click", function () { // Close drawer when a link is clicked
                    setDrawer(false); // Reset drawer to closed state
                }); // End link click handler
            } // End drawer link loop

            document.addEventListener("keydown", function (event) { // Allow closing drawer with Escape key
                if (drawerOpen && event.key === "Escape") {
                    setDrawer(false);
                }
            });
        } // End bindDrawer

        function loadHeader(url, allowFallback) { // Fetch shared header partial with clear error reporting
            var resolvedUrl = new URL(url, window.location.href).href; // Compute absolute URL for clear diagnostics
            return fetch(url) // Request the shared header HTML file over HTTP/Live Server
                .then(function (res) { // Handle fetch response object
                    if (!res.ok) { // Handle non-2xx HTTP status
                        if (allowFallback && fallbackUrl && fallbackUrl !== resolvedUrl) {
                            console.warn(
                                "[layout.js] Header fetch failed at \"" + resolvedUrl + "\" (" + res.status + " " + res.statusText + "). Retrying fallback \"" + fallbackUrl + "\"."
                            );
                            return loadHeader(fallbackUrl, false);
                        }
                        throw new Error(
                            "Failed to load header partial (" + res.status + " " + res.statusText + ") from \"" + (res.url || resolvedUrl) + "\""
                        );
                    }
                    return res.text(); // Read response body as plain HTML text
                });
        }

        if (window.location.protocol === "file:") { // Warn clearly if opened directly without Live Server
            console.error(
                "[layout.js] Cannot fetch \"" + partialPath + "\" over file:// protocol. Open this page with Live Server or an HTTP server."
            );
            return;
        }

        loadHeader(partialPath, true) // Fetch ./partials/header.html and inject into DOM
            .then(function (html) { // Inject fetched HTML into the DOM
                if (!html || !html.trim()) {
                    throw new Error("Header partial \"" + partialPath + "\" returned empty content.");
                }
                // Strip Live Server's auto-injected reload script and unwrap <body> wrapper if present
                var cleanHtml = html
                    .replace(/<!--\s*Code injected by live-server\s*-->[\s\S]*?<\/script>/gi, "")
                    .replace(/^\s*<body[^>]*>/i, "")
                    .replace(/<\/body>\s*$/i, "")
                    .trim();
                headerSlot.innerHTML = cleanHtml; // Mount header markup inside #siteHeader
                markActiveLinks(); // Highlight the current page link after mount
                bindDrawer(); // Bind mobile drawer events after elements exist
            }) // End mount handler
            .catch(function (err) { // Catch network or parsing errors
                console.error(
                    "[layout.js] Error loading header partial \"" + partialPath + "\" (resolved: \"" + new URL(partialPath, window.location.href).href + "\"):",
                    err
                ); // Log detailed error to browser console for debugging
            }); // End promise chain
    }

    if (document.readyState === "loading") { // Ensure DOM is ready even if script is loaded without defer
        document.addEventListener("DOMContentLoaded", initLayout);
    } else {
        initLayout();
    }
})(); // Execute the IIFE immediately