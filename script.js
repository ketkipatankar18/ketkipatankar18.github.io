const CONTENT_URL = "data/content.json";

function qs(sel, root = document) {
  return root.querySelector(sel);
}

function qsa(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, String(v));
  }
  for (const child of children) node.append(child);
  return node;
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function safeUrl(url) {
  if (!url) return "";
  return String(url);
}

function showToast(msg) {
  const toast = qs("#toast");
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add("show");
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(() => toast.classList.remove("show"), 1500);
}

async function loadContent() {
  const res = await fetch(CONTENT_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load content: ${res.status}`);
  return await res.json();
}

function initTheme() {
  // Force dark theme and disable toggle
  document.documentElement.dataset.theme = "dark";

  const btn = qs("#themeToggle");
  if (btn) btn.remove();
}

function initTabs() {
  const tabs = qsa('[role="tab"]');
  const panels = qsa('[role="tabpanel"]');
  if (!tabs.length || !panels.length) return;

  function activate(tabId) {
    const tab = qs(`#${CSS.escape(tabId)}`);
    if (!tab) return;
    const panelId = tab.getAttribute("aria-controls");
    for (const t of tabs) {
      const active = t.id === tabId;
      t.classList.toggle("isActive", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
      t.tabIndex = active ? 0 : -1;
    }
    for (const p of panels) {
      const active = p.id === panelId;
      p.classList.toggle("isActive", active);
      p.toggleAttribute("hidden", !active);
    }
    const panel = panelId ? qs(`#${CSS.escape(panelId)}`) : null;
    panel?.focus?.({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  for (const t of tabs) {
    t.addEventListener("click", () => activate(t.id));
    t.addEventListener("keydown", (e) => {
      const idx = tabs.indexOf(t);
      if (e.key === "ArrowRight") {
        e.preventDefault();
        tabs[(idx + 1) % tabs.length].focus();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        tabs[(idx - 1 + tabs.length) % tabs.length].focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        tabs[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        tabs[tabs.length - 1].focus();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate(t.id);
      }
    });
  }

  qsa("[data-open-contact]").forEach((b) => {
    b.addEventListener("click", () => activate("tab-summary"));
  });

  activate("tab-summary");
}

function initCopyButtons() {
  qsa("[data-copy]").forEach((b) => {
    b.addEventListener("click", async () => {
      const sel = b.getAttribute("data-copy");
      const target = sel ? qs(sel) : null;
      const text = target?.textContent?.trim() || "";
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Copied");
      } catch {
        showToast("Copy failed");
      }
    });
  });
}

function setText(id, text) {
  const node = qs(id);
  if (node) node.textContent = text;
}

function setHref(id, href) {
  const node = qs(id);
  if (node) node.setAttribute("href", href);
}

function renderHero(content) {
  setText("#brandName", content.site?.name || "—");
  setText("#footerName", content.site?.name || "—");
  setText("#heroName", content.site?.name || "—");
  setText("#heroKicker", content.site?.roleHeadline || "");
  setText("#heroMeta", "");
  qs("#heroMeta")?.setAttribute("hidden", "hidden");

  const headshotImg = qs("#headshotImg");
  const headshot = content.site?.headshot;
  if (headshotImg && headshot?.src) {
    headshotImg.setAttribute("src", headshot.src);
    headshotImg.setAttribute("alt", headshot.alt || "Professional headshot");
  }

  const summary = qs("#professionalSummary");
  if (summary) {
    summary.innerHTML = "";
    const items = content.professionalSummary || [];
    for (const para of items) summary.append(el("p", { text: para }));
  }

  const phone = content.site?.contact?.phone || "";
  const personalEmail = content.site?.contact?.emails?.personal || "";
  const ucsdEmail = content.site?.contact?.emails?.ucsd || "";
  const linkedinUrl = safeUrl(content.site?.contact?.linkedinUrl);
  const githubUrl = safeUrl(content.site?.contact?.githubUrl);
  const resumeUrl = safeUrl(content.site?.contact?.resumePdfUrl);

  // const host = qs("#summaryContacts");
  // if (host) {
  //   host.innerHTML = "";
  //   const row = el("div", { class: "contactRowSummary" });
  const host = qs("#summaryContacts");
  if (host) host.innerHTML = "";

  const footerNote = qs(".footerNote");
  if (footerNote) {
    footerNote.innerHTML = "";
    footerNote.classList.add("footerContactHost");
    const row = el("div", { class: "footerContactRow" });
    function iconSvg(pathD) {
      return el("svg", {
        class: "contactIcon",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "aria-hidden": "true"
      }, [el("path", { d: pathD })]);
    }

    // function copyable(meta, value, icon) {
    //   const wrap = el("div", { class: "contactItem contactItemCopy" });
    //   wrap.append(icon, el("span", { class: "contactMeta", text: meta }), el("span", { class: "contactValue", text: value, "data-copy-value": value }));
    //   wrap.addEventListener("click", async () => {
    //     try {
    //       await navigator.clipboard.writeText(value);
    //       showToast("Copied");
    //     } catch { showToast("Copy failed"); }
    //   });
    //   return wrap;
    // }

    // function linkItem(meta, label, href, icon, isExternal) {
    //   const a = el("a", {
    //     class: "contactItem contactItemLink",
    //     href,
    //     target: isExternal ? "_blank" : undefined,
    //     rel: isExternal ? "noreferrer" : undefined
    //   }, [icon, el("span", { class: "contactMeta", text: meta }), el("span", { class: "contactValue contactLinkText", text: label })]);
    //   return a;
    // }

    // function downloadItem(meta, label, href, icon) {
    //   return el("a", {
    //     class: "contactItem contactItemLink",
    //     href,
    //     download: "",
    //     target: "_blank",
    //     rel: "noreferrer"
    //   }, [icon, el("span", { class: "contactMeta", text: meta }), el("span", { class: "contactValue contactLinkText", text: label })]);
    // }

    function footerCopyItem(label, value) {
      const wrap = el("button", {
        class: "footerContactPair footerContactCopy",
        type: "button",
        "aria-label": `${label}: ${value}. Click to copy`
      }, [
        el("span", { class: "footerContactKey", text: `${label}:` }),
        el("span", { class: "footerContactValue", text: value })
      ]);
    
      wrap.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(value);
          showToast(`${label} copied`);
        } catch {
          showToast("Copy failed");
        }
      });
    
      return wrap;
    }
    
    function footerLinkItem(label, href, icon) {
      return el("a", {
        class: "footerContactLink",
        href,
        target: "_blank",
        rel: "noreferrer",
        "aria-label": label
      }, [
        icon,
        el("span", { class: "footerContactText", text: label })
      ]);
    }
    
    function footerDownloadItem(label, href, icon) {
      return el("a", {
        class: "footerContactLink",
        href,
        download: "",
        target: "_blank",
        rel: "noreferrer",
        "aria-label": `${label} download`
      }, [
        icon,
        el("span", { class: "footerContactText", text: label })
      ]);
    }

    const phoneIcon = iconSvg("M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.12.86.32 1.7.57 2.5a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.58-1.09a2 2 0 0 1 2.11-.45c.8.25 1.64.45 2.5.57A2 2 0 0 1 22 16.92z");
    const mailIcon = iconSvg("M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6");
    const ghIcon = iconSvg("M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77A5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22");
    const liIcon = iconSvg("M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4V9h4v2a4 4 0 0 1 2-2z M2 9h4v12H2z M4 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z");
    const fileIcon = iconSvg("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6");

    // if (phone) row.append(copyable("Phone", phone, phoneIcon));
    // if (personalEmail) row.append(copyable("Personal Email", personalEmail, mailIcon));
    // if (ucsdEmail) row.append(copyable("UCSD Email", ucsdEmail, mailIcon));
    // if (githubUrl) row.append(linkItem("GitHub", "ketkipatankar18", githubUrl, ghIcon, true));
    // if (linkedinUrl) row.append(linkItem("LinkedIn", "ketki-patankar", linkedinUrl, liIcon, true));
    // // if (resumeUrl) row.append(downloadItem("Resume", "PDF", resumeUrl, fileIcon));
    // if (resumeUrl) row.append(downloadItem("Resume", "Download PDF", resumeUrl, fileIcon));

    // if (phone) row.append(footerCopyItem("Phone", phone, phoneIcon));
    // if (personalEmail) row.append(footerCopyItem("Personal Email", personalEmail, mailIcon));
    // if (ucsdEmail) row.append(footerCopyItem("UCSD Email", ucsdEmail, mailIcon));
    // if (githubUrl) row.append(footerLinkItem("GitHub", githubUrl, ghIcon, true));
    // if (linkedinUrl) row.append(footerLinkItem("LinkedIn", linkedinUrl, liIcon, true));
    // if (resumeUrl) row.append(footerDownloadItem("Resume", resumeUrl, fileIcon));
    // footerNote.append(row);

    if (phone) row.append(footerCopyItem("Phone", phone));
    if (personalEmail) row.append(footerCopyItem("Personal Email", personalEmail));
    if (ucsdEmail) row.append(footerCopyItem("UCSD Email", ucsdEmail));
    if (githubUrl) row.append(footerLinkItem("GitHub", githubUrl, ghIcon));
    if (linkedinUrl) row.append(footerLinkItem("LinkedIn", linkedinUrl, liIcon));
    if (resumeUrl) row.append(footerDownloadItem("Resume", resumeUrl, fileIcon));

    footerNote.append(row);
  }
}

// function renderEducation(content) {
//   const grid = qs("#educationGrid");
//   if (!grid) return;
//   grid.innerHTML = "";
//   for (const e of content.education || []) {
//     const top = el("div", { class: "eduTop" });
//     if (e.logo) {
//       const img = el("img", { class: "eduLogo", src: e.logo, alt: "", loading: "lazy" });
//       img.onerror = () => img.remove();
//       top.append(img);
//     }
//     top.append(el("h3", { class: "timelineRole", text: e.school }));
//     top.append(el("div", { class: "timelineMeta", text: `${e.degree} • ${e.dates}${e.location ? ` • ${e.location}` : ""}` }));
//     if (e.notes) top.append(el("div", { class: "timelineMeta", text: e.notes }));
//     if (e.courses) top.append(el("div", { class: "eduCourses", text: `Courses: ${e.courses}` }));
//     grid.append(el("article", { class: "card" }, [el("div", { class: "timelineItem" }, [top])]));
//   }
// }

// function renderEducation(content) {
//   const grid = qs("#educationGrid");
//   if (!grid) return;
//   grid.innerHTML = "";

//   const timeline = el("div", { class: "timeline timelineGrouped" });
//   const subTimeline = el("div", { class: "subTimeline educationTimeline" });

//   for (const e of content.education || []) {
//     // const body = el("div", { class: "subItemBody" });
//     const body = el("div", { class: "subItemBody eduItemBody" });

//     if (e.logo) {
//       // const img = el("img", { class: "eduLogo", src: e.logo, alt: "", loading: "lazy" });
//       const img = el("img", { class: "eduLogo eduItemLogo", src: e.logo, alt: "", loading: "lazy" });
//       img.onerror = () => img.remove();
//       body.append(img);
//     }

//     body.append(el("h4", { class: "subTitle", text: e.school }));
//     body.append(
//       el("p", {
//         class: "subSubtitle",
//         text: `${e.degree} • ${e.dates}${e.location ? ` • ${e.location}` : ""}`
//       })
//     );

//     if (e.notes) {
//       body.append(el("p", { class: "subDesc", text: e.notes }));
//     }

//     if (e.courses) {
//       body.append(el("p", { class: "eduCourses", text: `Courses: ${e.courses}` }));
//     }

//     subTimeline.append(el("article", { class: "card timelineItem subItem" }, [body]));
//   }

//   timeline.append(subTimeline);
//   grid.append(timeline);
// }

// function renderEducation(content) {
//   const grid = qs("#educationGrid");
//   if (!grid) return;
//   grid.innerHTML = "";

//   const root = el("div", { class: "timeline timelineGrouped educationGroups" });

//   for (const e of content.education || []) {
//     const headKids = [];

//     if (e.logo) {
//       const img = el("img", { class: "orgLogo", src: e.logo, alt: "", loading: "lazy" });
//       img.onerror = () => img.remove();
//       headKids.push(img);
//     }

//     headKids.push(el("h3", { class: "groupTitle", text: e.school }));
//     headKids.push(
//       el("div", {
//         class: "groupMeta",
//         text: `${e.degree} • ${e.dates}${e.location ? ` • ${e.location}` : ""}`
//       })
//     );

//     const head = el("div", { class: "groupHead" }, headKids);
//     const sub = el("div", { class: "subTimeline educationSubTimeline" });
//     const body = el("div", { class: "subItemBody educationBody" });

//     if (e.notes) {
//       body.append(el("p", { class: "subDesc", text: e.notes }));
//     }

//     if (e.courses) {
//       body.append(el("p", { class: "eduCourses", text: `Courses: ${e.courses}` }));
//     }

//     sub.append(el("article", { class: "card timelineItem subItem educationSubItem" }, [body]));
//     root.append(el("article", { class: "card timelineGroup educationGroup" }, [head, sub]));
//   }

//   grid.append(root);
// }

function renderEducation(content) {
  const grid = qs("#educationGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const root = el("div", { class: "timeline timelineGrouped educationGroups" });

  for (const e of content.education || []) {
    const headKids = [];

    if (e.logo) {
      const img = el("img", { class: "orgLogo", src: e.logo, alt: "", loading: "lazy" });
      img.onerror = () => img.remove();
      headKids.push(img);
    }

    headKids.push(el("h3", { class: "groupTitle", text: e.school }));
    // headKids.push(
    //   el("div", {
    //     class: "groupMeta",
    //     text: `${e.degree} • ${e.dates}${e.location ? ` • ${e.location}` : ""}`
    //   })
    // );
    headKids.push(
      el("div", {
        class: "groupMeta",
        text: e.dates || ""
      })
    );

    const head = el("div", { class: "groupHead" }, headKids);
    const body = el("div", { class: "educationContent" });
    if (e.degree) {
      body.append(el("p", { class: "subDesc", text: e.degree }));
    }

    if (e.notes) {
      body.append(el("p", { class: "subDesc", text: e.notes }));
    }

    if (e.courses) {
      body.append(el("p", { class: "eduCourses", text: `Courses: ${e.courses}` }));
    }

    root.append(
      el("article", { class: "card timelineGroup educationFullWidth" }, [head, body])
    );
  }

  grid.append(root);
}

function renderSkills(content) {
  const grid = qs("#skillsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  for (const group of content.skills || []) {
    const chips = el("div", { class: "chipRow" });
    for (const item of group.items || []) chips.append(el("span", { class: "chipLink", text: item }));
    grid.append(el("article", { class: "card skillGroup" }, [el("h3", { class: "skillTitle", text: group.group }), chips]));
  }

  const certs = qs("#certificationsRow");
  if (certs) {
    certs.innerHTML = "";
    for (const c of content.certifications || []) {
      const href = safeUrl(c.url);
      const card = el("a", {
        class: "certCard",
        href: href && !href.includes("PLACEHOLDER") ? href : "#",
        target: "_blank",
        rel: "noreferrer",
        "aria-label": `View ${c.name} certificate`
      }, [
        el("span", { class: "certIcon", "aria-hidden": "true" }, [el("span", { class: "certBadge" })]),
        el("span", { class: "certName", text: c.name }),
        el("span", { class: "certLink", text: "View certificate →" })
      ]);
      if (!href || href.includes("PLACEHOLDER")) {
        card.removeAttribute("href");
        card.classList.add("certCardDisabled");
      }
      certs.append(card);
    }
  }
}

// function renderExperience(content) {
//   const root = qs("#experienceTimeline");
//   if (!root) return;
//   root.innerHTML = "";

//   const groups = content.experienceGroups || [];
//   for (const g of groups) {
//     const headKids = [];
//     if (g.logo) {
//       const img = el("img", { class: "orgLogo", src: g.logo, alt: "", loading: "lazy" });
//       img.onerror = () => img.remove();
//       headKids.push(img);
//     }
//     headKids.push(el("h3", { class: "groupTitle", text: g.organization }));
//     headKids.push(el("div", { class: "groupMeta", text: `${g.dates}${g.location ? ` • ${g.location}` : ""}` }));
//     const head = el("div", { class: "groupHead" }, headKids);

//     const sub = el("div", { class: "subTimeline" });
//     for (const item of g.items || []) {
//       const body = el("div", { class: "subItemBody" });
//       body.append(el("h4", { class: "subTitle", text: item.title }));
//       if (item.subtitle) body.append(el("p", { class: "subSubtitle", text: item.subtitle }));

//       if (item.projects && item.projects.length) {
//         for (const proj of item.projects) {
//           body.append(el("div", { class: "projectLabel", text: proj.name }));
//           body.append(el("ul", { class: "subHighlights" }, (proj.highlights || []).map((h) => el("li", { text: h }))));
//         }
//       } else {
//         if (item.description) body.append(el("p", { class: "subDesc", text: item.description }));
//         body.append(el("ul", { class: "subHighlights" }, (item.highlights || []).map((h) => el("li", { text: h }))));
//       }

//       const tagsWrap = el("div", { class: "chipRow tagsSpacer" }, (item.tags || []).map((t) => el("span", { class: "chipLink", text: t })));
//       body.append(tagsWrap);

//       sub.append(el("article", { class: "card timelineItem subItem" }, [body]));
//     }

//     root.append(el("article", { class: "card timelineGroup" }, [head, sub]));
//   }
// }

function renderExperience(content) {
  const root = qs("#experienceTimeline");
  if (!root) return;
  root.innerHTML = "";

  function displayProjectName(group, project) {
    const org = String(group?.organization || "").toLowerCase();
    const name = String(project?.name || "");
    if (org.includes("lo labs") && name.toLowerCase() === "lfa strip analysis") {
      return "Computer Vision–Based Signal Detection for Lateral Flow Assay Imaging";
    }
    return name;
  }

  function isLoLabsGroup(group) {
    return String(group?.organization || "").toLowerCase().includes("lo labs");
  }

  function isOracleGroup(group) {
    return String(group?.organization || "").toLowerCase().includes("oracle");
  }

  // function getLoLabsProjectBlocks(item) {
  //   const sharedProjectName = "Project: Computer Vision–Based Signal Detection for Lateral Flow Assay Imaging";
  //   const roleTitle = String(item?.title || "").toLowerCase();

  //   if (roleTitle.includes("graduate researcher") && Array.isArray(item.projects) && item.projects.length) {
  //     return item.projects;
  //   }

  //   if (roleTitle.includes("summer research intern") || roleTitle.includes("research assistant")) {
  //     return [{
  //       name: sharedProjectName,
  //       highlights: Array.isArray(item.highlights) ? item.highlights : []
  //     }];
  //   }

  //   return null;
  // }

  // function getLoLabsProjectBlocks(item) {
  //   const sharedProjectName = "Project: Computer Vision–Based Signal Detection for Lateral Flow Assay Imaging";
  //   const roleTitle = String(item?.title || "").toLowerCase();
  
  //   if (roleTitle.includes("graduate researcher") && Array.isArray(item.projects) && item.projects.length) {
  //     return item.projects.map((proj) => ({
  //       ...proj,
  //       name: String(proj.name || "")
  //         .replace(/^Project:\s*/i, "")
  //         .trim() || sharedProjectName
  //     }));
  //   }
  
  //   if (roleTitle.includes("summer research intern") || roleTitle.includes("research assistant")) {
  //     return [{
  //       name: sharedProjectName,
  //       highlights: Array.isArray(item.highlights) ? item.highlights : []
  //     }];
  //   }
  
  //   return null;
  // }

  // function getLoLabsProjectBlocks(item) {
  //   const sharedProjectName = "Project: Computer Vision–Based Signal Detection for Lateral Flow Assay Imaging";
  //   const roleTitle = String(item?.title || "").toLowerCase();
  
  //   if (Array.isArray(item.projects) && item.projects.length) {
  //     return item.projects.map((proj) => ({
  //       ...proj,
  //       name: String(proj.name || "")
  //         .replace(/^Project:\s*/i, "")
  //         .trim() || sharedProjectName
  //     }));
  //   }
  
  //   if (roleTitle.includes("summer research intern") || roleTitle.includes("research assistant")) {
  //     return [{
  //       name: sharedProjectName,
  //       summary: item.subtitle || null,
  //       highlights: Array.isArray(item.highlights) ? item.highlights : []
  //     }];
  //   }

  function getProjectSubBlocks(group, item) {
    const sharedProjectName = "Project: Computer Vision–Based Signal Detection for Lateral Flow Assay Imaging";
    const roleTitle = String(item?.title || "").toLowerCase();
  
    if (isOracleGroup(group) && Array.isArray(item.projects) && item.projects.length) {
      return item.projects.map((proj) => ({
        ...proj,
        name: String(proj.name || "")
          .replace(/^Project\s*\d+\s*:\s*/i, "")
          .trim() || "Project"
      }));
    }
  
    if (Array.isArray(item.projects) && item.projects.length) {
      return item.projects.map((proj) => ({
        ...proj,
        name: String(proj.name || "")
          .replace(/^Project:\s*/i, "")
          .trim() || sharedProjectName
      }));
    }
  
    if (roleTitle.includes("summer research intern") || roleTitle.includes("research assistant")) {
      return [{
        name: sharedProjectName,
        summary: item.subtitle || null,
        highlights: Array.isArray(item.highlights) ? item.highlights : []
      }];
    }
  
    return null;
  }
  
  //   return null;
  // }

  // function shouldShowProjectTitleInSummary(group, item) {
  //   const org = String(group?.organization || "").toLowerCase();

  //   if (org.includes("oracle")) return true;

  //   return false;
  // }

  function shouldShowProjectTitleInSummary(group, item) {
    return false;
  }

  // function compactPreview(text, max = 72) {
  //   const clean = String(text || "").replace(/\s+/g, " ").trim();
  //   if (!clean) return "";
  //   return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
  // }

  // function rolePreview(group, item) {
  //   const projectPreviews = (item.projects || [])
  //     .map((proj) => {
  //       const label = displayProjectName(group, proj);
  //       const teaser = compactPreview(
  //         proj.summary || proj.oneLiner || (proj.highlights || [])[0] || "",
  //         64
  //       );
  //       return { label, teaser };
  //     })
  //     .filter((entry) => entry.label || entry.teaser);

  //   if (projectPreviews.length) return projectPreviews;

  //   const fallback = compactPreview(
  //     item.description || (item.highlights || [])[0] || item.subtitle || "",
  //     72
  //   );
  //   return fallback ? [{ label: "Overview", teaser: fallback }] : [];
  // }

  const groups = content.experienceGroups || [];
  groups.forEach((g, groupIndex) => {
    const headKids = [];
    if (g.logo) {
      const img = el("img", { class: "orgLogo", src: g.logo, alt: "", loading: "lazy" });
      img.onerror = () => img.remove();
      headKids.push(img);
    }

    headKids.push(el("h3", { class: "groupTitle", text: g.organization }));
    headKids.push(
      el("div", {
        class: "groupMeta",
        text: `${g.dates}${g.location ? ` • ${g.location}` : ""}`
      })
    );

    const groupSummary = el("summary", { class: "groupHead groupSummary" }, [
      ...headKids,
      el("span", { class: "expChevron", "aria-hidden": "true" })
    ]);

    const sub = el("div", { class: "subTimeline" });

    for (const item of g.items || []) {
      // const previewEntries = rolePreview(g, item);

      const hasProjectsAtRoleLevel = Array.isArray(item.projects) && item.projects.length > 0;
      const summaryMain = el("div", { class: "expItemSummaryMain" }, [
        el("h4", { class: "subTitle", text: item.title }),
        ...(!hasProjectsAtRoleLevel && item.subtitle ? [el("p", { class: "subSubtitle", text: item.subtitle })] : [])
      ]);

      // const previewRow = el("div", { class: "expPreviewRow" });
      // for (const entry of previewEntries) {
      //   if (entry.label) {
      //     previewRow.append(
      //       el("span", { class: "expPreviewChip expPreviewProject", text: entry.label })
      //     );
      //   }
      //   if (entry.teaser) {
      //     previewRow.append(
      //       el("span", { class: "expPreviewChip", text: entry.teaser })
      //     );
      //   }
      // }

      // const previewRow = el("div", { class: "expPreviewRow" }, [
      //   el("span", { class: "expPreviewChip", text: "Overview" })
      // ]);

      // const previewRow = el("div", { class: "expPreviewRow" });

      // const showProjectTitleInSummary = shouldShowProjectTitleInSummary(g, item);
      // if (showProjectTitleInSummary && Array.isArray(item.projects) && item.projects.length) {
      //   const visibleProjects =
      //     String(g.organization || "").toLowerCase().includes("oracle")
      //       ? item.projects.slice(0, 1)
      //       : item.projects;

      //   for (const proj of visibleProjects) {
      //     previewRow.append(
      //       el("span", {
      //         class: "expPreviewChip expPreviewProject",
      //         text: displayProjectName(g, proj)
      //       })
      //     );
      //   }
      // }

      // previewRow.append(el("span", { class: "expPreviewChip", text: "Overview" }));
      
      const previewRow = el("div", { class: "expPreviewRow" });

      // const loLabsProjects = isLoLabsGroup(g) ? getLoLabsProjectBlocks(item) : null;
      // const shouldUseProjectSubBlocks = false;
      // const shouldRenderLoLabsProjectsInline = Array.isArray(loLabsProjects) && loLabsProjects.length > 0;

      // const loLabsProjects = isLoLabsGroup(g) ? getLoLabsProjectBlocks(item) : null;
      // const shouldUseProjectSubBlocks = Array.isArray(loLabsProjects) && loLabsProjects.length > 0;
      // const shouldRenderLoLabsProjectsInline = false;

      const projectSubBlocks = (isLoLabsGroup(g) || isOracleGroup(g)) ? getProjectSubBlocks(g, item) : null;
      const shouldUseProjectSubBlocks = Array.isArray(projectSubBlocks) && projectSubBlocks.length > 0;
      const shouldRenderLoLabsProjectsInline = false;

      const showProjectTitleInSummary = shouldShowProjectTitleInSummary(g, item);
      if (showProjectTitleInSummary && Array.isArray(item.projects) && item.projects.length) {
        const visibleProjects =
          String(g.organization || "").toLowerCase().includes("oracle")
            ? item.projects.slice(0, 1)
            : item.projects;

        for (const proj of visibleProjects) {
          previewRow.append(
            el("span", {
              class: "expPreviewChip expPreviewProject",
              text: displayProjectName(g, proj)
            })
          );
        }
      }

      // if (!shouldUseProjectSubBlocks && !shouldRenderLoLabsProjectsInline) {
      //   previewRow.append(el("span", { class: "expPreviewChip", text: "Overview" }));
      // }

      if (!shouldUseProjectSubBlocks) {
        previewRow.append(el("span", { class: "expPreviewChip", text: "Overview" }));
      }

      const itemSummary = el("summary", { class: "expItemSummary" }, [
        summaryMain,
        previewRow,
        el("span", { class: "expChevron", "aria-hidden": "true" })
      ]);

      // const body = el("div", { class: "expItemBody" });

      // if (item.projects && item.projects.length) {
      //   for (const proj of item.projects) {
      //     body.append(
      //       el("div", {
      //         class: "projectLabel",
      //         text: displayProjectName(g, proj)
      //       })
      //     );
      //     body.append(
      //       el(
      //         "ul",
      //         { class: "subHighlights" },
      //         (proj.highlights || []).map((h) => el("li", { text: h }))
      //       )
      //     );
      //   }
      // } else {
      //   if (item.description) {
      //     body.append(el("p", { class: "subDesc", text: item.description }));
      //   }
      //   body.append(
      //     el(
      //       "ul",
      //       { class: "subHighlights" },
      //       (item.highlights || []).map((h) => el("li", { text: h }))
      //     )
      //   );
      // }

      // const body = el("div", { class: "expItemBody" });

      // if (shouldRenderLoLabsProjectsInline) {
      //   for (const proj of loLabsProjects) {
      //     body.append(
      //       el("div", {
      //         class: "projectLabel",
      //         text: displayProjectName(g, proj)
      //       })
      //     );
      //     body.append(
      //       el(
      //         "ul",
      //         { class: "subHighlights" },
      //         (proj.highlights || []).map((h) => el("li", { text: h }))
      //       )
      //     );
      //   }
      // } else if (item.projects && item.projects.length) {
      //   for (const proj of item.projects) {
      //     body.append(
      //       el("div", {
      //         class: "projectLabel",
      //         text: displayProjectName(g, proj)
      //       })
      //     );
      //     body.append(
      //       el(
      //         "ul",
      //         { class: "subHighlights" },
      //         (proj.highlights || []).map((h) => el("li", { text: h }))
      //       )
      //     );
      //   }
      // } else {
      //   if (item.description) {
      //     body.append(el("p", { class: "subDesc", text: item.description }));
      //   }
      //   body.append(
      //     el(
      //       "ul",
      //       { class: "subHighlights" },
      //       (item.highlights || []).map((h) => el("li", { text: h }))
      //     )
      //   );
      // }

      const body = el("div", { class: "expItemBody" });

      // if (shouldUseProjectSubBlocks) {
      //   for (const proj of loLabsProjects) {
        if (shouldUseProjectSubBlocks) {
          for (const proj of projectSubBlocks) {
          const projectTitle = el("div", { class: "expProjectTitleRow" }, [
            el("div", {
              class: "projectLabel expProjectLabel",
              text: proj.name
            }),
            ...(proj.summary ? [el("p", { class: "expProjectSummaryText", text: proj.summary })] : [])
          ]);

          // const projectOverviewSummary = el("summary", { class: "expProjectOverviewSummary" }, [
          //   el("span", { class: "expPreviewChip", text: "Overview" }),
          //   el("span", { class: "expChevron", "aria-hidden": "true" })
          // ]);

          const projectOverviewSummary = el("summary", { class: "expProjectOverviewSummary" }, [
            el("span", { class: "expPreviewChip", text: "Overview" })
          ]);

          const projectBody = el("div", { class: "expProjectBody" }, [
            el(
              "ul",
              { class: "subHighlights" },
              (proj.highlights || []).map((h) => el("li", { text: h }))
            )
          ]);

          const projectOverview = el("details", { class: "expProjectOverviewDetails" }, [
            projectOverviewSummary,
            projectBody
          ]);

          body.append(
            el("div", { class: "expProjectDetails" }, [projectTitle, projectOverview])
          );
        }
      } else if (item.projects && item.projects.length) {
        for (const proj of item.projects) {
          body.append(
            el("div", { class: "expProjectTitleRow" }, [
              el("div", {
                class: "projectLabel expProjectLabel",
                text: displayProjectName(g, proj)
              }),
              ...(proj.summary ? [el("p", { class: "expProjectSummaryText", text: proj.summary })] : [])
            ])
          );
          body.append(
            el(
              "ul",
              { class: "subHighlights" },
              (proj.highlights || []).map((h) => el("li", { text: h }))
            )
          );
        }
      } else {
        if (item.description) {
          body.append(el("p", { class: "subDesc", text: item.description }));
        }
        body.append(
          el(
            "ul",
            { class: "subHighlights" },
            (item.highlights || []).map((h) => el("li", { text: h }))
          )
        );
      }

      if ((item.tags || []).length) {
        body.append(
          el(
            "div",
            { class: "chipRow tagsSpacer" },
            (item.tags || []).map((t) => el("span", { class: "chipLink", text: t }))
          )
        );
      }

      // const details = el("details", { class: "expItemDetails" }, [itemSummary, body]);

      // const details = el(
      //   "details",
      //   {
      //     class: "expItemDetails",
      //     ...((shouldUseProjectSubBlocks || shouldRenderLoLabsProjectsInline) ? { open: "" } : {})
      //   },
      //   [itemSummary, body]
      // );

      // const itemNode = shouldRenderLoLabsProjectsInline
      //   ? el("article", { class: "card timelineItem subItem expItemCard expItemCardStatic" }, [
      //       el("div", { class: "expItemDetails expItemDetailsStatic" }, [summaryMain, body])
      //     ])
      //   : el("article", { class: "card timelineItem subItem expItemCard" }, [details]);
      
      const details = el(
        "details",
        {
          class: "expItemDetails",
          ...(shouldUseProjectSubBlocks ? { open: "" } : {})
        },
        [itemSummary, body]
      );

      const itemNode = shouldUseProjectSubBlocks
        ? el("article", { class: "card timelineItem subItem expItemCard expItemCardStatic" }, [
            el("div", { class: "expItemDetails expItemDetailsStatic" }, [summaryMain, body])
          ])
        : el("article", { class: "card timelineItem subItem expItemCard" }, [details]);

      sub.append(itemNode);
    }

    // const groupDetails = el(
    //   "details",
    //   { class: "timelineGroupDetails", ...(groupIndex === 0 ? { open: "" } : {}) },
    //   [groupSummary, sub]
    // );

    const groupDetails = el("details", {
      class: "timelineGroupDetails"
    }, [groupSummary, sub]);

    root.append(el("article", { class: "card timelineGroup" }, [groupDetails]));
  });
}

function uniq(arr) {
  return Array.from(new Set(arr));
}

function getProjectGifList(project) {
  const gifs = Array.isArray(project.gifs) ? project.gifs.filter(Boolean) : [];
  if (gifs.length) return gifs;
  if (project.gif) return [project.gif];
  return [];
}

function startGifLoop(imgEl, urls, intervalMs = 1700) {
  if (!imgEl || !urls?.length) return () => {};
  let idx = 0;
  imgEl.src = urls[0];
  const t = window.setInterval(() => {
    idx = (idx + 1) % urls.length;
    imgEl.src = urls[idx];
  }, intervalMs);
  return () => window.clearInterval(t);
}

function renderProjectFilters(projects, onSelect) {
  const host = qs("#projectFilters");
  if (!host) return { getSelected: () => "All" };
  host.innerHTML = "";

  const tags = uniq(projects.flatMap((p) => p.stack || [])).sort((a, b) => a.localeCompare(b));
  const all = ["All", ...tags];
  let selected = "All";

  for (const tag of all) {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": tag === "All" ? "true" : "false", text: tag });
    b.addEventListener("click", () => {
      selected = tag;
      qsa(".chip", host).forEach((c) => c.setAttribute("aria-pressed", c.textContent === selected ? "true" : "false"));
      onSelect(selected);
    });
    host.append(b);
  }

  return { getSelected: () => selected };
}

function projectCard(project) {
  const gifs = getProjectGifList(project);
  const gif = gifs[0] || "";
  const preview = el("div", { class: "projectPreview" }, [
    el("img", {
      src: gif,
      alt: `${project.title} demo`,
      loading: "lazy",
      decoding: "async",
      onerror: (e) => {
        const img = e.currentTarget;
        const host = img?.closest?.(".projectPreview");
        if (!host) return;
        host.innerHTML = "";
        host.append(
          el("div", { class: "previewFallback" }, [
            el("div", { class: "previewFallbackTitle", text: "Demo GIF" }),
            el("div", { class: "previewFallbackHint", text: "Add a GIF at the path in content.json" })
          ])
        );
      }
    })
  ]);
  const previewImg = preview.querySelector("img");

  const title = el("h3", { class: "timelineRole", text: project.title });
  const one = el("p", { class: "sectionSubtitle", text: project.oneLiner || "" });

  // const stacks = el("div", { class: "chipRow" }, (project.stack || []).slice(0, 5).map((s) => el("span", { class: "chipLink", text: s })));
  const body = el("div", { class: "timelineItem" }, [preview, title, one]);

  const card = el("article", { class: "card projectCard", tabindex: "0", role: "button", "aria-label": `Open ${project.title}` }, [body]);
  card.addEventListener("click", () => openProjectModal(project));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openProjectModal(project);
    }
  });

  // If multiple GIFs exist, loop them on hover/focus for instant understanding.
  if (gifs.length > 1 && previewImg) {
    let stop = null;
    const start = () => {
      if (stop) return;
      stop = startGifLoop(previewImg, gifs, 1500);
    };
    const end = () => {
      stop?.();
      stop = null;
      previewImg.src = gifs[0];
    };
    card.addEventListener("mouseenter", start);
    card.addEventListener("mouseleave", end);
    card.addEventListener("focusin", start);
    card.addEventListener("focusout", end);
  }

  return card;
}

function linkButton(label, href) {
  if (!href || href.includes("PLACEHOLDER")) return el("span", { class: "btn btnGhost", "aria-disabled": "true", text: label });
  return el("a", { class: "btn btnGlass", href, target: "_blank", rel: "noreferrer", text: label });
}

function openProjectModal(project) {
  const modal = qs("#projectModal");
  const body = qs("#modalBody");
  if (!modal || !body) return;
  body.innerHTML = "";

  const gifs = getProjectGifList(project);
  const gif = gifs[0] || "";
  const img = el("img", {
    class: "modalGif",
    src: gif,
    alt: `${project.title} demo`,
    loading: "lazy",
    decoding: "async",
    onerror: (e) => {
      const node = e.currentTarget;
      node.replaceWith(
        el("div", { class: "modalGif modalGifFallback" }, [
          el("div", { class: "previewFallbackTitle", text: "Demo GIF missing" }),
          el("div", { class: "previewFallbackHint", text: "Update the GIF path in data/content.json" })
        ])
      );
    }
  });

  const top = el("div", { class: "modalTop" }, [
    el("h2", { class: "sectionTitle", text: project.title }),
    el("p", { class: "sectionSubtitle", text: project.oneLiner || "" })
  ]);

  const stacks = el("div", { class: "chipRow" }, (project.stack || []).map((s) => el("span", { class: "chipLink", text: s })));
  const ul = el("ul", {}, (project.highlights || []).map((h) => el("li", { text: h })));

  const links = el("div", { class: "ctaRow" }, [
    linkButton("Repo", safeUrl(project.links?.repo)),
    ...(project.id === "wavplayer" ? [linkButton("Video", safeUrl(project.links?.video))] : [])
    // linkButton("Live", safeUrl(project.links?.live)),
    // linkButton("Writeup", safeUrl(project.links?.writeup))
  ]);

  body.append(img, top, stacks, ul, links);

  // Loop multiple GIFs in the modal automatically.
  if (gifs.length > 1) {
    modal._stopGifLoop?.();
    modal._stopGifLoop = startGifLoop(img, gifs, 1650);
  } else {
    modal._stopGifLoop?.();
    modal._stopGifLoop = null;
  }

  if (typeof modal.showModal === "function") modal.showModal();
}

function initModal() {
  const modal = qs("#projectModal");
  if (!modal) return;

  qs("[data-close-modal]")?.addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => {
    const rect = modal.getBoundingClientRect();
    const inDialog = rect.top <= e.clientY && e.clientY <= rect.bottom && rect.left <= e.clientX && e.clientX <= rect.right;
    if (!inDialog) modal.close();
  });
  modal.addEventListener("close", () => {
    modal._stopGifLoop?.();
    modal._stopGifLoop = null;
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.open) modal.close();
  });
}

function renderProjects(content) {
  const grid = qs("#projectsGrid");
  if (!grid) return;
  const projects = content.projects || [];

  function paint(selectedTag) {
    grid.innerHTML = "";
    const filtered = selectedTag && selectedTag !== "All" ? projects.filter((p) => (p.stack || []).includes(selectedTag)) : projects;
    for (const p of filtered) grid.append(projectCard(p));
  }

  renderProjectFilters(projects, paint);
  paint("All");
}

function renderRecommendations(content) {
  const grid = qs("#recommendationsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  for (const r of content.recommendations || []) {
    const href = safeUrl(r.linkedinUrl);
    const quote = el("p", { class: "miniText", text: `“${r.quote}”` });
    const name = el("div", { class: "timelineRole", text: r.name });
    const meta = el("div", { class: "timelineMeta", text: r.title || "" });
    const link = href && !href.includes("PLACEHOLDER") ? el("a", { class: "btn btnGlass", href, target: "_blank", rel: "noreferrer", text: "LinkedIn Profile" }) : el("span", { class: "btn btnGhost", "aria-disabled": "true", text: "LinkedIn Profile" });

    grid.append(el("article", { class: "card" }, [el("div", { class: "timelineItem" }, [quote, el("div", { style: "height:10px" }), name, meta, el("div", { style: "height:10px" }), link])]));
  }
}

function initBackground() {
  const canvas = qs("#bgCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const prefersReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduce) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;

  const baseCount = 70;
  const pts = [];

  function resize() {
    dpr = clamp(window.devicePixelRatio || 1, 1, 2);
    w = Math.floor(window.innerWidth);
    h = Math.floor(window.innerHeight);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.floor(clamp((w * h) / (1400 * 900), 0.7, 1.3) * baseCount);
    pts.length = 0;
    for (let i = 0; i < count; i++) {
      pts.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: 1 + Math.random() * 1.7
      });
    }
  }

  function themeColors() {
    const theme = document.documentElement.dataset.theme || "dark";
    if (theme === "light") {
      return {
        dot: "rgba(10,20,40,0.35)",
        line: "rgba(56,189,248,0.18)"
      };
    }
    return {
      dot: "rgba(255,255,255,0.36)",
      line: "rgba(56,189,248,0.14)"
    };
  }

  function tick() {
    const { dot, line } = themeColors();
    ctx.clearRect(0, 0, w, h);

    for (const p of pts) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -20) p.x = w + 20;
      if (p.x > w + 20) p.x = -20;
      if (p.y < -20) p.y = h + 20;
      if (p.y > h + 20) p.y = -20;
    }

    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140) {
          ctx.globalAlpha = 1 - dist / 140;
          ctx.strokeStyle = line;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    for (const p of pts) {
      ctx.fillStyle = dot;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    raf = requestAnimationFrame(tick);
  }

  window.addEventListener("resize", () => {
    resize();
  });

  resize();
  tick();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      cancelAnimationFrame(raf);
      tick();
    }
  });
}

function initRevealAnimations() {
  const prefersReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduce) return;
  const targets = qsa(".section, .card, .jumpCard, .headshotCard");
  for (const t of targets) t.classList.add("reveal");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) e.target.classList.add("isVisible");
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -10% 0px" }
  );
  for (const t of targets) io.observe(t);
}

async function main() {
  initTheme();
  initTabs();
  initCopyButtons();
  initModal();
  initBackground();
  initRevealAnimations();

  try {
    const content = await loadContent();
    renderHero(content);
    renderProjects(content);
    renderExperience(content);
    renderEducation(content);
    renderSkills(content);
    renderRecommendations(content);
  } catch (e) {
    console.error(e);
    showToast("Failed to load site content");
  }
}

main();
