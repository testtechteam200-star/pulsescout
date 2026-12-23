(function () {
  "use strict";

  var scriptEl = document.currentScript;
  var DEFAULT_API =
    window.location.hostname === "pulsescout.eu" ||
    window.location.hostname === "www.pulsescout.eu"
      ? window.location.origin
      : "https://pulsescout.eu";

  var state = {
    client: (scriptEl && scriptEl.getAttribute("data-client")) || "demo-clinic",
    lang: ((scriptEl && scriptEl.getAttribute("data-lang")) || "bg").toLowerCase(),
    api: ((scriptEl && scriptEl.getAttribute("data-api")) || DEFAULT_API).replace(/\/+$/, ""),
    config: null,
    open: false,
    leadOpen: false,
    busy: false,
    host: null,
    shadow: null,
    els: {}
  };

  var I18N = {
    bg: {
      placeholder: "Напишете въпрос...",
      send: "Изпрати",
      launcher: "24/7 Чат",
      leadTitle: "Оставете контакт за бърз отговор",
      namePh: "Вашето име *",
      contactPh: "Телефон или имейл *",
      notePh: "Бележка (желана дата, услуга или въпрос)",
      submit: "Изпрати запитване",
      sending: "Изпращане...",
      cancel: "Отказ",
      errReq: "Моля, въведете име и валиден телефон или имейл.",
      errNet: "Временна грешка при връзката. Опитайте отново.",
      okLead: "Благодарим! Запитването ви е прието — ще се свържем с вас скоро.",
      powered: "Powered by PulseScout AI"
    },
    en: {
      placeholder: "Type a question...",
      send: "Send",
      launcher: "24/7 Chat",
      leadTitle: "Leave your contact for a fast reply",
      namePh: "Your name *",
      contactPh: "Phone or email *",
      notePh: "Note (preferred date, service, or question)",
      submit: "Send Request",
      sending: "Sending...",
      cancel: "Cancel",
      errReq: "Please enter your name and a valid phone or email.",
      errNet: "Temporary connection error. Please try again.",
      okLead: "Thank you! Your request has been received — we will contact you shortly.",
      powered: "Powered by PulseScout AI"
    }
  };

  function t(key) {
    var dict = I18N[state.lang === "en" ? "en" : "bg"];
    return dict[key] || key;
  }

  function buildStyles(accent) {
    var c = /^#[0-9a-fA-F]{3,8}$/.test(accent || "") ? accent : "#10b981";
    return (
      ":host{all:initial;position:fixed;right:18px;bottom:18px;z-index:2147483000;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}" +
      "*{box-sizing:border-box;}" +
      ".ps-launcher{display:inline-flex;align-items:center;gap:8px;background:" + c + ";color:#052e16;border:none;border-radius:999px;padding:12px 18px;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 10px 28px rgba(0,0,0,.38);transition:transform .15s ease;}" +
      ".ps-launcher:hover{transform:translateY(-2px);}" +
      ".ps-dot{width:9px;height:9px;border-radius:50%;background:#052e16;opacity:.85;}" +
      ".ps-panel{position:fixed;right:18px;bottom:76px;width:360px;max-width:calc(100vw - 24px);height:540px;max-height:calc(100vh - 104px);background:#0b1120;color:#f8fafc;border:1px solid #1e293b;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.55);display:none;flex-direction:column;overflow:hidden;}" +
      ".ps-panel.open{display:flex;}" +
      ".ps-head{background:#111827;border-bottom:1px solid #1e293b;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;}" +
      ".ps-title-wrap{min-width:0;}" +
      ".ps-brand{font-size:14.5px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}" +
      ".ps-tag{font-size:11.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}" +
      ".ps-actions{display:flex;align-items:center;gap:6px;flex-shrink:0;}" +
      ".ps-lang,.ps-close{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:4px 8px;font-size:11.5px;font-weight:700;cursor:pointer;}" +
      ".ps-lang:hover,.ps-close:hover{border-color:" + c + ";color:" + c + ";}" +
      ".ps-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:9px;}" +
      ".ps-msg{max-width:86%;padding:9px 12px;border-radius:12px;font-size:13.5px;line-height:1.45;white-space:pre-line;word-break:break-word;}" +
      ".ps-msg.bot{align-self:flex-start;background:#162033;color:#f1f5f9;border:1px solid #1e293b;border-bottom-left-radius:4px;}" +
      ".ps-msg.user{align-self:flex-end;background:" + c + ";color:#052e16;font-weight:600;border-bottom-right-radius:4px;}" +
      ".ps-chips{padding:0 12px 8px;display:flex;flex-wrap:wrap;gap:6px;}" +
      ".ps-chip{background:#111827;color:#cbd5e1;border:1px solid #334155;border-radius:999px;padding:5px 10px;font-size:12px;cursor:pointer;}" +
      ".ps-chip:hover{border-color:" + c + ";color:" + c + ";}" +
      ".ps-cta-bar{padding:0 12px 8px;}" +
      ".ps-cta-btn{width:100%;background:transparent;color:" + c + ";border:1px solid " + c + ";border-radius:10px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;}" +
      ".ps-cta-btn:hover{background:" + c + ";color:#052e16;}" +
      ".ps-lead{display:none;background:#111827;border-top:1px solid #1e293b;padding:10px 12px;flex-direction:column;gap:7px;}" +
      ".ps-lead.open{display:flex;}" +
      ".ps-lead-title{font-size:12.5px;font-weight:700;color:" + c + ";}" +
      ".ps-input,.ps-lead input,.ps-lead textarea{width:100%;background:#080c14;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:8px 10px;font-size:13px;font-family:inherit;outline:none;}" +
      ".ps-input:focus,.ps-lead input:focus,.ps-lead textarea:focus{border-color:" + c + ";}" +
      ".ps-lead textarea{resize:none;height:52px;}" +
      ".ps-lead-row{display:flex;gap:6px;}" +
      ".ps-lead-sub{flex:1;background:" + c + ";color:#052e16;border:none;border-radius:8px;padding:8px;font-size:12.5px;font-weight:700;cursor:pointer;}" +
      ".ps-lead-can{background:#1e293b;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:8px 10px;font-size:12.5px;cursor:pointer;}" +
      ".ps-lead-status{font-size:12px;color:#f87171;}" +
      ".ps-lead-status.ok{color:" + c + ";}" +
      ".ps-form{display:flex;gap:6px;padding:10px 12px;background:#111827;border-top:1px solid #1e293b;}" +
      ".ps-send{background:" + c + ";color:#052e16;border:none;border-radius:8px;padding:0 13px;font-size:13px;font-weight:700;cursor:pointer;flex-shrink:0;}" +
      ".ps-foot{text-align:center;font-size:10.5px;color:#64748b;padding:4px 8px 6px;background:#0b1120;}" +
      "@media(max-width:480px){.ps-panel{right:12px;bottom:70px;width:calc(100vw - 24px);height:calc(100vh - 92px);}}"
    );
  }

  function addMessage(role, text) {
    if (!state.els.msgs) return;
    var div = document.createElement("div");
    div.className = "ps-msg " + (role === "user" ? "user" : "bot");
    div.textContent = String(text || "");
    state.els.msgs.appendChild(div);
    state.els.msgs.scrollTop = state.els.msgs.scrollHeight;
  }

  function renderChips() {
    var box = state.els.chips;
    if (!box) return;
    box.textContent = "";
    var cfg = state.config;
    if (!cfg) return;
    var list = state.lang === "en" ? cfg.quick_replies_en : cfg.quick_replies_bg;
    if (!Array.isArray(list)) return;
    list.forEach(function (label) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ps-chip";
      btn.textContent = String(label);
      btn.addEventListener("click", function () {
        sendChat(String(label));
      });
      box.appendChild(btn);
    });
  }

  function refreshLabels() {
    var cfg = state.config || {};
    if (state.els.brand) state.els.brand.textContent = cfg.brand_name || "FAQ Assistant";
    if (state.els.tag) state.els.tag.textContent = cfg.tagline || "";
    if (state.els.langBtn) state.els.langBtn.textContent = state.lang === "en" ? "BG" : "EN";
    if (state.els.launcherText) state.els.launcherText.textContent = t("launcher");
    if (state.els.input) state.els.input.placeholder = t("placeholder");
    if (state.els.sendBtn) state.els.sendBtn.textContent = t("send");
    if (state.els.ctaBtn) {
      state.els.ctaBtn.textContent =
        (state.lang === "en" ? cfg.lead_cta_en : cfg.lead_cta_bg) || t("leadTitle");
    }
    if (state.els.leadTitle) state.els.leadTitle.textContent = t("leadTitle");
    if (state.els.leadName) state.els.leadName.placeholder = t("namePh");
    if (state.els.leadContact) state.els.leadContact.placeholder = t("contactPh");
    if (state.els.leadNote) state.els.leadNote.placeholder = t("notePh");
    if (state.els.leadSubmit) state.els.leadSubmit.textContent = t("submit");
    if (state.els.leadCancel) state.els.leadCancel.textContent = t("cancel");
    if (state.els.foot) state.els.foot.textContent = t("powered");
    renderChips();
  }

  function toggleLeadForm(show) {
    state.leadOpen = typeof show === "boolean" ? show : !state.leadOpen;
    if (state.els.lead) {
      state.els.lead.classList.toggle("open", state.leadOpen);
    }
    if (state.els.leadStatus) {
      state.els.leadStatus.textContent = "";
      state.els.leadStatus.className = "ps-lead-status";
    }
  }

  function sendChat(rawText) {
    var msg = String(rawText || "").trim();
    if (!msg || state.busy) return;
    state.busy = true;
    addMessage("user", msg);
    if (state.els.input) state.els.input.value = "";

    fetch(state.api + "/public/widget/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: state.client,
        message: msg,
        lang: state.lang
      })
    })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, data: d };
        });
      })
      .then(function (res) {
        if (res.ok && res.data && res.data.reply) {
          addMessage("bot", res.data.reply);
          if (res.data.suggest_lead) {
            toggleLeadForm(true);
          }
        } else {
          addMessage("bot", (res.data && res.data.error) || t("errNet"));
        }
      })
      .catch(function () {
        addMessage("bot", t("errNet"));
      })
      .finally(function () {
        state.busy = false;
      });
  }

  function submitLead(e) {
    e.preventDefault();
    var name = (state.els.leadName && state.els.leadName.value.trim()) || "";
    var contact = (state.els.leadContact && state.els.leadContact.value.trim()) || "";
    var note = (state.els.leadNote && state.els.leadNote.value.trim()) || "";
    if (!name || contact.length < 5) {
      state.els.leadStatus.className = "ps-lead-status";
      state.els.leadStatus.textContent = t("errReq");
      return;
    }
    state.els.leadSubmit.disabled = true;
    state.els.leadSubmit.textContent = t("sending");
    state.els.leadStatus.textContent = "";

    fetch(state.api + "/public/widget/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: state.client,
        name: name,
        contact: contact,
        note: note,
        page_url: window.location.href
      })
    })
      .then(function (r) {
        return r.json().then(function (d) {
          return { ok: r.ok, data: d };
        });
      })
      .then(function (res) {
        if (res.ok && res.data && res.data.ok) {
          state.els.leadStatus.className = "ps-lead-status ok";
          state.els.leadStatus.textContent = t("okLead");
          state.els.leadName.value = "";
          state.els.leadContact.value = "";
          state.els.leadNote.value = "";
          addMessage("bot", t("okLead"));
          setTimeout(function () {
            toggleLeadForm(false);
          }, 1800);
        } else {
          state.els.leadStatus.className = "ps-lead-status";
          state.els.leadStatus.textContent = (res.data && res.data.error) || t("errNet");
        }
      })
      .catch(function () {
        state.els.leadStatus.className = "ps-lead-status";
        state.els.leadStatus.textContent = t("errNet");
      })
      .finally(function () {
        state.els.leadSubmit.disabled = false;
        state.els.leadSubmit.textContent = t("submit");
      });
  }

  function buildDOM(accent) {
    destroy();
    var host = document.createElement("div");
    host.id = "pulsescout-widget-host";
    var shadow = host.attachShadow({ mode: "open" });

    var style = document.createElement("style");
    style.textContent = buildStyles(accent);
    shadow.appendChild(style);
    var panel = document.createElement("div");
    panel.className = "ps-panel";
    var head = document.createElement("div");
    head.className = "ps-head";
    var titleWrap = document.createElement("div");
    titleWrap.className = "ps-title-wrap";
    var brand = document.createElement("div");
    brand.className = "ps-brand";
    var tag = document.createElement("div");
    tag.className = "ps-tag";
    titleWrap.append(brand, tag);
    var actions = document.createElement("div");
    actions.className = "ps-actions";
    var langBtn = document.createElement("button");
    langBtn.type = "button";
    langBtn.className = "ps-lang";
    langBtn.addEventListener("click", function () {
      state.lang = state.lang === "en" ? "bg" : "en";
      refreshLabels();
      if (state.config) addMessage("bot", state.lang === "en" ? state.config.greeting_en : state.config.greeting_bg);
    });
    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ps-close";
    closeBtn.textContent = "✕";
    closeBtn.addEventListener("click", close);
    actions.append(langBtn, closeBtn);
    head.append(titleWrap, actions);

    var msgs = document.createElement("div");
    msgs.className = "ps-msgs";

    var chips = document.createElement("div");
    chips.className = "ps-chips";

    var ctaBar = document.createElement("div");
    ctaBar.className = "ps-cta-bar";
    var ctaBtn = document.createElement("button");
    ctaBtn.type = "button";
    ctaBtn.className = "ps-cta-btn";
    ctaBtn.addEventListener("click", function () {
      toggleLeadForm();
    });
    ctaBar.appendChild(ctaBtn);

    var lead = document.createElement("form");
    lead.className = "ps-lead";
    lead.addEventListener("submit", submitLead);
    var leadTitle = document.createElement("div");
    leadTitle.className = "ps-lead-title";
    var leadName = document.createElement("input");
    leadName.type = "text";
    leadName.maxLength = 80;
    var leadContact = document.createElement("input");
    leadContact.type = "text";
    leadContact.maxLength = 120;
    var leadNote = document.createElement("textarea");
    leadNote.maxLength = 400;
    var leadStatus = document.createElement("div");
    leadStatus.className = "ps-lead-status";
    var leadRow = document.createElement("div");
    leadRow.className = "ps-lead-row";
    var leadSubmit = document.createElement("button");
    leadSubmit.type = "submit";
    leadSubmit.className = "ps-lead-sub";
    var leadCancel = document.createElement("button");
    leadCancel.type = "button";
    leadCancel.className = "ps-lead-can";
    leadCancel.addEventListener("click", function () {
      toggleLeadForm(false);
    });
    leadRow.appendChild(leadSubmit);
    leadRow.appendChild(leadCancel);
    lead.appendChild(leadTitle);
    lead.appendChild(leadName);
    lead.appendChild(leadContact);
    lead.appendChild(leadNote);
    lead.appendChild(leadStatus);
    lead.appendChild(leadRow);

    var form = document.createElement("form");
    form.className = "ps-form";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sendChat(input.value);
    });
    var input = document.createElement("input");
    input.type = "text";
    input.className = "ps-input";
    input.maxLength = 400;
    var sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "ps-send";
    form.appendChild(input);
    form.appendChild(sendBtn);

    var foot = document.createElement("div");
    foot.className = "ps-foot";

    panel.appendChild(head);
    panel.appendChild(msgs);
    panel.appendChild(chips);
    panel.appendChild(ctaBar);
    panel.appendChild(lead);
    panel.appendChild(form);
    panel.appendChild(foot);

    var launcher = document.createElement("button");
    launcher.type = "button";
    launcher.className = "ps-launcher";
    var dot = document.createElement("span");
    dot.className = "ps-dot";
    var launcherText = document.createElement("span");
    launcher.appendChild(dot);
    launcher.appendChild(launcherText);
    launcher.addEventListener("click", function () {
      if (state.open) close();
      else open();
    });

    shadow.appendChild(panel);
    shadow.appendChild(launcher);
    document.body.appendChild(host);

    state.host = host;
    state.shadow = shadow;
    state.els = {
      panel: panel,
      brand: brand,
      tag: tag,
      langBtn: langBtn,
      msgs: msgs,
      chips: chips,
      ctaBtn: ctaBtn,
      lead: lead,
      leadTitle: leadTitle,
      leadName: leadName,
      leadContact: leadContact,
      leadNote: leadNote,
      leadStatus: leadStatus,
      leadSubmit: leadSubmit,
      leadCancel: leadCancel,
      input: input,
      sendBtn: sendBtn,
      foot: foot,
      launcherText: launcherText
    };
  }

  function open() {
    state.open = true;
    if (state.els.panel) state.els.panel.classList.add("open");
  }

  function close() {
    state.open = false;
    if (state.els.panel) state.els.panel.classList.remove("open");
  }

  function destroy() {
    if (state.host && state.host.parentNode) {
      state.host.parentNode.removeChild(state.host);
    }
    state.host = null;
    state.shadow = null;
    state.els = {};
    state.open = false;
    state.leadOpen = false;
  }

  function mount(opts) {
    opts = opts || {};
    if (opts.client) state.client = String(opts.client);
    if (opts.lang) state.lang = String(opts.lang).toLowerCase() === "en" ? "en" : "bg";
    if (opts.api) state.api = String(opts.api).replace(/\/+$/, "");

    return fetch(
      state.api + "/public/widget/config?client=" + encodeURIComponent(state.client)
    )
      .then(function (r) {
        if (!r.ok) throw new Error("Widget config HTTP " + r.status);
        return r.json();
      })
      .then(function (cfg) {
        state.config = cfg;
        if (!opts.lang && cfg.default_lang) {
          state.lang = cfg.default_lang === "en" ? "en" : "bg";
        }
        buildDOM(cfg.accent_color || "#10b981");
        refreshLabels();
        addMessage("bot", state.lang === "en" ? cfg.greeting_en : cfg.greeting_bg);
        if (opts.autoOpen) open();
        return cfg;
      })
      .catch(function () {
        state.config = {
          brand_name: "PulseScout AI",
          tagline: "24/7 Assistant",
          accent_color: "#10b981",
          greeting_bg: "Здравейте! Как мога да помогна?",
          greeting_en: "Hello! How can I help?",
          quick_replies_bg: [],
          quick_replies_en: [],
          lead_cta_bg: "Свържи се с нас",
          lead_cta_en: "Contact Us"
        };
        buildDOM("#10b981");
        refreshLabels();
        addMessage("bot", state.lang === "en" ? state.config.greeting_en : state.config.greeting_bg);
        if (opts.autoOpen) open();
      });
  }

  window.PulseScoutWidget = {
    mount: mount,
    open: open,
    close: close,
    destroy: destroy
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      mount({});
    });
  } else {
    mount({});
  }
})();
