/* ==========================================================================
   مصاريفي — Application Logic (100% Local Storage, Arabic RTL, EGP)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "masarifi_data_v1";

  const CATEGORIES = [
    {
      id: "food",
      label: "أكل",
      color: "#EA580C",
      soft: "rgba(234, 88, 12, 0.13)",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3v7a3 3 0 0 0 3 3v8"/><path d="M7 3v5"/><path d="M10 3v7a3 3 0 0 1-3 3"/><path d="M16 3v18"/><path d="M16 3c2.5 0 4 2.2 4 5.5S18.5 14 16 14"/></svg>`,
    },
    {
      id: "transport",
      label: "مواصلات",
      color: "#0284C7",
      soft: "rgba(2, 132, 199, 0.13)",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14v-6l-2.2-5.2A2 2 0 0 0 15 4.5H9a2 2 0 0 0-1.8 1.3L5 11v6Z"/><circle cx="7.5" cy="14" r="1.2"/><circle cx="16.5" cy="14" r="1.2"/><path d="M5 17v2a1 1 0 0 0 1 1h1.5a1 1 0 0 0 1-1v-2M15.5 17v2a1 1 0 0 0 1 1H18a1 1 0 0 0 1-1v-2"/></svg>`,
    },
    {
      id: "bills",
      label: "فواتير",
      color: "#6366F1",
      soft: "rgba(99, 102, 241, 0.13)",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>`,
    },
    {
      id: "outings",
      label: "خروجات",
      color: "#DB2777",
      soft: "rgba(219, 39, 119, 0.13)",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8Z"/><path d="M7 2v3M11 2v3"/></svg>`,
    },
    {
      id: "university",
      label: "جامعة",
      color: "#059669",
      soft: "rgba(5, 150, 105, 0.13)",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 10 10-5 10 5-10 5-10-5Z"/><path d="M6 12v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5"/><path d="M22 10v6"/></svg>`,
    },
  ];

  const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

  const ARABIC_MONTHS = [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "مايو",
    "يونيو",
    "يوليو",
    "أغسطس",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ];

  // State
  let state = loadState();
  let activeMonth = getTodayMonthKey(); // YYYY-MM
  let selectedFormCategory = "food";
  let activeFilterCategory = "all";
  let chartMode = "categories"; // 'categories' | 'daily'
  let hoveredCategory = null;
  let lastDeletedExpense = null;
  let toastTimer = null;

  // Formatters (Egyptian Pound with scannable Western digits)
  const moneyFmt = new Intl.NumberFormat("ar-EG-u-nu-latn", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const dateFmt = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  // DOM References
  const el = {
    prevMonthBtn: document.getElementById("prevMonthBtn"),
    nextMonthBtn: document.getElementById("nextMonthBtn"),
    currentMonthBtn: document.getElementById("currentMonthBtn"),
    activeMonthLabel: document.getElementById("activeMonthLabel"),
    openBudgetModalBtn: document.getElementById("openBudgetModalBtn"),
    inlineEditBudgetBtn: document.getElementById("inlineEditBudgetBtn"),
    adjustBudgetFromAlertBtn: document.getElementById("adjustBudgetFromAlertBtn"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    openDataModalBtn: document.getElementById("openDataModalBtn"),

    budgetAlertBanner: document.getElementById("budgetAlertBanner"),
    budgetAlertIcon: document.getElementById("budgetAlertIcon"),
    budgetAlertTitle: document.getElementById("budgetAlertTitle"),
    budgetAlertDesc: document.getElementById("budgetAlertDesc"),

    expenseForm: document.getElementById("expenseForm"),
    editingExpenseId: document.getElementById("editingExpenseId"),
    amountInput: document.getElementById("amountInput"),
    categoryPicker: document.getElementById("categoryPicker"),
    noteInput: document.getElementById("noteInput"),
    dateInput: document.getElementById("dateInput"),
    formError: document.getElementById("formError"),
    submitExpenseBtn: document.getElementById("submitExpenseBtn"),
    submitBtnText: document.getElementById("submitBtnText"),
    cancelEditBtn: document.getElementById("cancelEditBtn"),
    quickAddHeading: document.getElementById("quickAddHeading"),

    monthlyTotalValue: document.getElementById("monthlyTotalValue"),
    txCountBadge: document.getElementById("txCountBadge"),
    dailyAvgText: document.getElementById("dailyAvgText"),
    remainingBudgetValue: document.getElementById("remainingBudgetValue"),
    budgetStatusPill: document.getElementById("budgetStatusPill"),
    budgetProgressFill: document.getElementById("budgetProgressFill"),
    budgetProgressMeta: document.getElementById("budgetProgressMeta"),
    topCatPercent: document.getElementById("topCatPercent"),
    topCategoryContent: document.getElementById("topCategoryContent"),

    categoriesChartView: document.getElementById("categoriesChartView"),
    dailyChartView: document.getElementById("dailyChartView"),
    chartSubtitle: document.getElementById("chartSubtitle"),
    donutSvg: document.getElementById("donutSvg"),
    donutCenterAmount: document.getElementById("donutCenterAmount"),
    donutCenterSub: document.getElementById("donutCenterSub"),
    categoryBreakdownList: document.getElementById("categoryBreakdownList"),
    dailySvg: document.getElementById("dailySvg"),
    dailyChartFooter: document.getElementById("dailyChartFooter"),

    searchInput: document.getElementById("searchInput"),
    sortSelect: document.getElementById("sortSelect"),
    categoryFilterPills: document.getElementById("categoryFilterPills"),
    expenseListContainer: document.getElementById("expenseListContainer"),
    historySubtitle: document.getElementById("historySubtitle"),

    budgetModal: document.getElementById("budgetModal"),
    budgetForm: document.getElementById("budgetForm"),
    budgetAmountInput: document.getElementById("budgetAmountInput"),
    alertThresholdSelect: document.getElementById("alertThresholdSelect"),

    dataModal: document.getElementById("dataModal"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    loadSampleDataBtn: document.getElementById("loadSampleDataBtn"),
    clearAllDataBtn: document.getElementById("clearAllDataBtn"),

    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toastMessage"),
    toastUndoBtn: document.getElementById("toastUndoBtn"),
    themeColorMeta: document.getElementById("themeColorMeta"),
    iosInstallBanner: document.getElementById("iosInstallBanner"),
    dismissIosBannerBtn: document.getElementById("dismissIosBannerBtn"),
  };

  // =========================================================================
  // Initialization
  // =========================================================================
  function init() {
    applyTheme(state.theme || "light");
    el.dateInput.value = getTodayDateKey();
    renderCategoryPicker();
    renderFilterPills();
    bindEvents();
    renderAll();
    initPwaFeatures();
  }

  // =========================================================================
  // Storage Helpers
  // =========================================================================
  function defaultState() {
    return {
      expenses: [],
      budget: {
        monthlyLimit: 5000,
        alertThreshold: 80,
      },
      theme: "light",
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        budget: {
          monthlyLimit: Number(parsed.budget?.monthlyLimit) >= 0 ? Number(parsed.budget.monthlyLimit) : 5000,
          alertThreshold: Number(parsed.budget?.alertThreshold) || 80,
        },
        theme: parsed.theme === "dark" ? "dark" : "light",
      };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // =========================================================================
  // Date Helpers
  // =========================================================================
  function getTodayDateKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getTodayMonthKey() {
    return getTodayDateKey().slice(0, 7);
  }

  function shiftMonth(monthKey, delta) {
    const [year, month] = monthKey.split("-").map(Number);
    const d = new Date(year, month - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function formatMonthArabic(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    return `${ARABIC_MONTHS[month - 1]} ${year}`;
  }

  function getDaysInMonth(monthKey) {
    const [year, month] = monthKey.split("-").map(Number);
    return new Date(year, month, 0).getDate();
  }

  function formatExpenseDate(dateStr) {
    const today = getTodayDateKey();
    if (dateStr === today) return "اليوم";
    const [y, m, d] = dateStr.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateFmt.format(dateObj);
  }

  // =========================================================================
  // Formatting & Safety
  // =========================================================================
  function formatEGP(value) {
    return `${moneyFmt.format(value)} ج.م`;
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function generateId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return `exp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // =========================================================================
  // Theme
  // =========================================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    state.theme = theme;
    if (el.themeColorMeta) {
      el.themeColorMeta.setAttribute("content", theme === "dark" ? "#0f1512" : "#0f6242");
    }
  }

  // =========================================================================
  // PWA Support (Service Worker & iOS Safari Install Hint)
  // =========================================================================
  function initPwaFeatures() {
    if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }

    const ua = window.navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isStandalone = window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
    const dismissed = localStorage.getItem("masarifi_ios_banner_dismissed") === "1";

    if (isIos && !isStandalone && !dismissed && el.iosInstallBanner) {
      el.iosInstallBanner.classList.remove("hidden");
    }

    if (el.dismissIosBannerBtn) {
      el.dismissIosBannerBtn.addEventListener("click", () => {
        el.iosInstallBanner.classList.add("hidden");
        localStorage.setItem("masarifi_ios_banner_dismissed", "1");
      });
    }
  }

  // =========================================================================
  // Event Bindings
  // =========================================================================
  function bindEvents() {
    el.prevMonthBtn.addEventListener("click", () => {
      activeMonth = shiftMonth(activeMonth, -1);
      hoveredCategory = null;
      renderAll();
    });

    el.nextMonthBtn.addEventListener("click", () => {
      activeMonth = shiftMonth(activeMonth, 1);
      hoveredCategory = null;
      renderAll();
    });

    el.currentMonthBtn.addEventListener("click", () => {
      activeMonth = getTodayMonthKey();
      hoveredCategory = null;
      renderAll();
    });

    el.themeToggleBtn.addEventListener("click", () => {
      const next = state.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      saveState();
    });

    // Quick amount chips
    document.querySelectorAll("[data-add-amount]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const addVal = Number(btn.dataset.addAmount);
        const current = Number(el.amountInput.value) || 0;
        el.amountInput.value = current + addVal;
        el.amountInput.focus();
      });
    });

    // Expense Form submit
    el.expenseForm.addEventListener("submit", handleExpenseSubmit);
    el.cancelEditBtn.addEventListener("click", resetExpenseForm);

    // Chart mode switch
    document.querySelectorAll("[data-chart-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        chartMode = btn.dataset.chartMode;
        document.querySelectorAll("[data-chart-mode]").forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("active", isActive);
          b.setAttribute("aria-selected", String(isActive));
        });
        renderCharts();
      });
    });

    // Search & Sort
    el.searchInput.addEventListener("input", renderExpenseList);
    el.sortSelect.addEventListener("change", renderExpenseList);

    // Budget Modal
    [el.openBudgetModalBtn, el.inlineEditBudgetBtn, el.adjustBudgetFromAlertBtn].forEach((btn) => {
      btn.addEventListener("click", openBudgetModal);
    });
    el.budgetForm.addEventListener("submit", handleBudgetSubmit);

    // Data Modal
    el.openDataModalBtn.addEventListener("click", () => openModal(el.dataModal));
    el.exportJsonBtn.addEventListener("click", handleExportJson);
    el.importJsonInput.addEventListener("change", handleImportJson);
    el.loadSampleDataBtn.addEventListener("click", handleLoadSampleData);
    el.clearAllDataBtn.addEventListener("click", handleClearAllData);

    // Modal close buttons & backdrop click
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    [el.budgetModal, el.dataModal].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal(el.budgetModal);
        closeModal(el.dataModal);
      }
    });

    // Undo toast button
    el.toastUndoBtn.addEventListener("click", () => {
      if (!lastDeletedExpense) return;
      state.expenses.push(lastDeletedExpense);
      lastDeletedExpense = null;
      saveState();
      renderAll();
      showToast("تم استرجاع المصروف");
    });
  }

  // =========================================================================
  // Form Handling
  // =========================================================================
  function renderCategoryPicker() {
    el.categoryPicker.innerHTML = CATEGORIES.map(
      (cat) => `
      <button
        type="button"
        class="cat-option ${cat.id === selectedFormCategory ? "selected" : ""}"
        data-category="${cat.id}"
        role="radio"
        aria-checked="${cat.id === selectedFormCategory}"
        style="--cat-color: ${cat.color}; --cat-soft: ${cat.soft};"
      >
        <span class="cat-icon-box">${cat.icon}</span>
        <span class="cat-option-label">${cat.label}</span>
      </button>
    `
    ).join("");

    el.categoryPicker.querySelectorAll(".cat-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedFormCategory = btn.dataset.category;
        el.categoryPicker.querySelectorAll(".cat-option").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("selected", active);
          b.setAttribute("aria-checked", String(active));
        });
      });
    });
  }

  function handleExpenseSubmit(e) {
    e.preventDefault();
    el.formError.classList.add("hidden");

    const amount = Number(el.amountInput.value);
    const note = el.noteInput.value.trim();
    const date = el.dateInput.value || getTodayDateKey();
    const editingId = el.editingExpenseId.value;

    if (!Number.isFinite(amount) || amount <= 0) {
      el.formError.textContent = "من فضلك اكتب مبلغ صحيح أكبر من صفر.";
      el.formError.classList.remove("hidden");
      el.amountInput.focus();
      return;
    }

    if (editingId) {
      const idx = state.expenses.findIndex((x) => x.id === editingId);
      if (idx !== -1) {
        state.expenses[idx] = {
          ...state.expenses[idx],
          amount: Math.round(amount * 100) / 100,
          category: selectedFormCategory,
          note,
          date,
        };
      }
      showToast("تم تعديل المصروف ✓");
    } else {
      state.expenses.push({
        id: generateId(),
        amount: Math.round(amount * 100) / 100,
        category: selectedFormCategory,
        note,
        date,
        createdAt: Date.now(),
      });
      showToast("تم تسجيل المصروف ✓");
    }

    // Switch view to the expense's month so user sees it immediately
    activeMonth = date.slice(0, 7);
    saveState();
    resetExpenseForm();
    renderAll();
    el.amountInput.focus();
  }

  function startEditExpense(id) {
    const item = state.expenses.find((x) => x.id === id);
    if (!item) return;

    el.editingExpenseId.value = item.id;
    el.amountInput.value = item.amount;
    el.noteInput.value = item.note || "";
    el.dateInput.value = item.date;
    selectedFormCategory = item.category;
    renderCategoryPicker();

    el.quickAddHeading.textContent = "تعديل المصروف";
    el.submitBtnText.textContent = "حفظ التعديل";
    el.cancelEditBtn.classList.remove("hidden");
    el.amountInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetExpenseForm() {
    el.editingExpenseId.value = "";
    el.amountInput.value = "";
    el.noteInput.value = "";
    el.dateInput.value = getTodayDateKey();
    el.formError.classList.add("hidden");
    el.quickAddHeading.textContent = "تسجيل مصروف سريع";
    el.submitBtnText.textContent = "إضافة المصروف";
    el.cancelEditBtn.classList.add("hidden");
  }

  function deleteExpense(id) {
    const idx = state.expenses.findIndex((x) => x.id === id);
    if (idx === -1) return;
    lastDeletedExpense = state.expenses[idx];
    state.expenses.splice(idx, 1);

    if (el.editingExpenseId.value === id) {
      resetExpenseForm();
    }

    saveState();
    renderAll();
    showToast("تم حذف المصروف", true);
  }

  // =========================================================================
  // Derived Data for Active Month
  // =========================================================================
  function getMonthExpenses() {
    return state.expenses.filter((exp) => exp.date && exp.date.startsWith(activeMonth));
  }

  function computeMonthSummary(monthExpenses) {
    const totalsByCat = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
    let total = 0;

    for (const exp of monthExpenses) {
      total += exp.amount;
      if (totalsByCat[exp.category] !== undefined) {
        totalsByCat[exp.category] += exp.amount;
      } else {
        totalsByCat.food += exp.amount;
      }
    }

    const sortedCategories = CATEGORIES.map((cat) => ({
      ...cat,
      amount: totalsByCat[cat.id],
      percent: total > 0 ? (totalsByCat[cat.id] / total) * 100 : 0,
    })).sort((a, b) => b.amount - a.amount);

    const topCategory = sortedCategories[0]?.amount > 0 ? sortedCategories[0] : null;

    return {
      total,
      count: monthExpenses.length,
      totalsByCat,
      sortedCategories,
      topCategory,
    };
  }

  // =========================================================================
  // Render Pipeline
  // =========================================================================
  function renderAll() {
    el.activeMonthLabel.textContent = formatMonthArabic(activeMonth);
    const monthExpenses = getMonthExpenses();
    const summary = computeMonthSummary(monthExpenses);

    renderBudgetBanner(summary.total);
    renderKPIs(summary);
    renderCharts(monthExpenses, summary);
    renderFilterPills(summary);
    renderExpenseList();
  }

  function renderBudgetBanner(total) {
    const { monthlyLimit, alertThreshold } = state.budget;
    if (!monthlyLimit || monthlyLimit <= 0) {
      el.budgetAlertBanner.classList.add("hidden");
      return;
    }

    const ratio = (total / monthlyLimit) * 100;
    const roundedPct = Math.round(ratio);

    if (ratio >= 100) {
      const exceededBy = total - monthlyLimit;
      el.budgetAlertBanner.className = "budget-alert danger";
      el.budgetAlertIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>`;
      el.budgetAlertTitle.textContent = `تحذير: تعديت ميزانية ${formatMonthArabic(activeMonth)}!`;
      el.budgetAlertDesc.textContent = `صرفت ${formatEGP(total)} (${roundedPct}%) بزيادة ${formatEGP(exceededBy)} عن الميزانية المحددة (${formatEGP(monthlyLimit)}).`;
    } else if (ratio >= alertThreshold) {
      const remaining = monthlyLimit - total;
      el.budgetAlertBanner.className = "budget-alert warning";
      el.budgetAlertIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg>`;
      el.budgetAlertTitle.textContent = `تنبيه: قربت تعدي الميزانية (${roundedPct}%)`;
      el.budgetAlertDesc.textContent = `صرفت ${formatEGP(total)} من أصل ${formatEGP(monthlyLimit)} — متبقي معاك ${formatEGP(remaining)} فقط لباقي الشهر.`;
    } else {
      el.budgetAlertBanner.classList.add("hidden");
    }
  }

  function renderKPIs(summary) {
    // 1. Monthly Total
    el.monthlyTotalValue.innerHTML = `${moneyFmt.format(summary.total)} <small>ج.م</small>`;
    el.txCountBadge.textContent =
      summary.count === 1 ? "مصروف واحد" : `${moneyFmt.format(summary.count)} مصروف`;

    const daysCount =
      activeMonth === getTodayMonthKey() ? new Date().getDate() : getDaysInMonth(activeMonth);
    const avgPerDay = daysCount > 0 ? summary.total / daysCount : 0;
    el.dailyAvgText.textContent = `متوسط يومي: ${formatEGP(Math.round(avgPerDay))}`;

    // 2. Budget Status
    const limit = state.budget.monthlyLimit;
    const threshold = state.budget.alertThreshold;

    if (!limit || limit <= 0) {
      el.remainingBudgetValue.innerHTML = `—`;
      el.budgetStatusPill.textContent = "غير محددة";
      el.budgetStatusPill.className = "budget-status-pill";
      el.budgetProgressFill.style.width = "0%";
      el.budgetProgressFill.className = "progress-fill";
      el.budgetProgressMeta.textContent = 'اضغط "تعديل" لتحديد سقف مصاريف الشهر';
    } else {
      const pct = (summary.total / limit) * 100;
      const clampedPct = Math.min(100, Math.max(0, pct));
      const remaining = limit - summary.total;

      el.budgetProgressFill.style.width = `${clampedPct.toFixed(1)}%`;

      if (pct >= 100) {
        el.remainingBudgetValue.innerHTML = `-${moneyFmt.format(Math.abs(remaining))} <small>ج.م</small>`;
        el.budgetStatusPill.textContent = `${Math.round(pct)}% تجاوز`;
        el.budgetStatusPill.className = "budget-status-pill danger";
        el.budgetProgressFill.className = "progress-fill danger";
        el.budgetProgressMeta.textContent = `الحد الأقصى: ${formatEGP(limit)} • زدت بـ ${formatEGP(Math.abs(remaining))}`;
      } else if (pct >= threshold) {
        el.remainingBudgetValue.innerHTML = `${moneyFmt.format(remaining)} <small>ج.م</small>`;
        el.budgetStatusPill.textContent = `${Math.round(pct)}% قريب من الحد`;
        el.budgetStatusPill.className = "budget-status-pill warning";
        el.budgetProgressFill.className = "progress-fill warning";
        el.budgetProgressMeta.textContent = `متبقي من أصل ${formatEGP(limit)}`;
      } else {
        el.remainingBudgetValue.innerHTML = `${moneyFmt.format(remaining)} <small>ج.م</small>`;
        el.budgetStatusPill.textContent = `${Math.round(pct)}% في الأمان`;
        el.budgetStatusPill.className = "budget-status-pill safe";
        el.budgetProgressFill.className = "progress-fill";
        el.budgetProgressMeta.textContent = `متبقي من أصل ${formatEGP(limit)}`;
      }
    }

    // 3. Top Category
    if (!summary.topCategory) {
      el.topCatPercent.textContent = "—";
      el.topCategoryContent.innerHTML = `
        <div class="kpi-value">—</div>
        <div class="kpi-meta">سجل مصروف علشان يظهر التحليل</div>
      `;
    } else {
      const top = summary.topCategory;
      el.topCatPercent.textContent = `${Math.round(top.percent)}%`;
      el.topCategoryContent.innerHTML = `
        <div class="top-cat-row">
          <div class="top-cat-icon" style="background: ${top.soft}; color: ${top.color};">${top.icon}</div>
          <div>
            <div class="top-cat-name">${top.label}</div>
            <div class="top-cat-amount">${formatEGP(top.amount)}</div>
          </div>
        </div>
      `;
    }
  }

  function renderCharts(monthExpenses = getMonthExpenses(), summary = computeMonthSummary(monthExpenses)) {
    if (chartMode === "categories") {
      el.categoriesChartView.classList.remove("hidden");
      el.dailyChartView.classList.add("hidden");
      el.chartSubtitle.textContent = `توزيع مصاريف ${formatMonthArabic(activeMonth)} حسب القسم`;
      renderDonutAndBreakdown(summary);
    } else {
      el.categoriesChartView.classList.add("hidden");
      el.dailyChartView.classList.remove("hidden");
      el.chartSubtitle.textContent = `حركة الصرف اليومية خلال ${formatMonthArabic(activeMonth)}`;
      renderDailyBarChart(monthExpenses);
    }
  }

  function renderDonutAndBreakdown(summary) {
    const radius = 82;
    const circumference = 2 * Math.PI * radius;
    const nonZero = summary.sortedCategories.filter((c) => c.amount > 0);

    // Center readout
    updateDonutCenter(summary, hoveredCategory);

    // Build SVG Donut
    let svgContent = `
      <circle cx="110" cy="110" r="${radius}" fill="none" stroke="var(--bg-subtle)" stroke-width="24" />
    `;

    if (nonZero.length === 1) {
      const cat = nonZero[0];
      svgContent += `
        <circle
          class="donut-segment ${hoveredCategory === cat.id || activeFilterCategory === cat.id ? "active" : ""}"
          data-cat-id="${cat.id}"
          cx="110" cy="110" r="${radius}"
          fill="none"
          stroke="${cat.color}"
          stroke-width="24"
        />
      `;
    } else if (nonZero.length > 1) {
      let accumulatedOffset = 0;
      const gap = 3;
      for (const cat of nonZero) {
        const segmentLength = (cat.amount / summary.total) * circumference;
        const visibleLength = Math.max(2, segmentLength - gap);
        svgContent += `
          <circle
            class="donut-segment ${hoveredCategory === cat.id || activeFilterCategory === cat.id ? "active" : ""}"
            data-cat-id="${cat.id}"
            cx="110" cy="110" r="${radius}"
            fill="none"
            stroke="${cat.color}"
            stroke-width="24"
            stroke-linecap="round"
            stroke-dasharray="${visibleLength} ${circumference}"
            stroke-dashoffset="${-accumulatedOffset}"
          />
        `;
        accumulatedOffset += segmentLength;
      }
    }

    el.donutSvg.innerHTML = svgContent;

    // Bind hover & click on donut slices
    el.donutSvg.querySelectorAll(".donut-segment").forEach((seg) => {
      const catId = seg.dataset.catId;
      seg.addEventListener("mouseenter", () => {
        hoveredCategory = catId;
        updateDonutCenter(summary, catId);
      });
      seg.addEventListener("mouseleave", () => {
        hoveredCategory = null;
        updateDonutCenter(summary, null);
      });
      seg.addEventListener("click", () => toggleCategoryFilter(catId));
    });

    // Build Breakdown list
    el.categoryBreakdownList.innerHTML = summary.sortedCategories
      .map((cat) => {
        const isActive = activeFilterCategory === cat.id;
        return `
          <button
            type="button"
            class="breakdown-item ${isActive ? "active" : ""}"
            data-cat-id="${cat.id}"
            style="--cat-color: ${cat.color}; --cat-soft: ${cat.soft};"
            title="اضغط لعرض مصاريف ${cat.label} فقط"
          >
            <div class="breakdown-top">
              <span class="breakdown-title">
                <span class="breakdown-dot" style="background: ${cat.color};"></span>
                <span>${cat.label}</span>
              </span>
              <span class="breakdown-numbers">
                <span class="breakdown-amount">${formatEGP(cat.amount)}</span>
                <span class="breakdown-pct">${Math.round(cat.percent)}%</span>
              </span>
            </div>
            <div class="breakdown-bar-track">
              <div class="breakdown-bar-fill" style="width: ${cat.percent.toFixed(1)}%; background: ${cat.color};"></div>
            </div>
          </button>
        `;
      })
      .join("");

    el.categoryBreakdownList.querySelectorAll(".breakdown-item").forEach((item) => {
      const catId = item.dataset.catId;
      item.addEventListener("mouseenter", () => {
        hoveredCategory = catId;
        updateDonutCenter(summary, catId);
      });
      item.addEventListener("mouseleave", () => {
        hoveredCategory = null;
        updateDonutCenter(summary, null);
      });
      item.addEventListener("click", () => toggleCategoryFilter(catId));
    });
  }

  function updateDonutCenter(summary, catId) {
    if (catId && CATEGORY_MAP[catId]) {
      const cat = CATEGORY_MAP[catId];
      const amt = summary.totalsByCat[catId] || 0;
      const pct = summary.total > 0 ? Math.round((amt / summary.total) * 100) : 0;
      el.donutCenterAmount.textContent = formatEGP(amt);
      el.donutCenterSub.textContent = `${cat.label} (${pct}%)`;
    } else {
      el.donutCenterAmount.textContent = formatEGP(summary.total);
      el.donutCenterSub.textContent = "إجمالي الشهر";
    }
  }

  function renderDailyBarChart(monthExpenses) {
    const daysCount = getDaysInMonth(activeMonth);
    const dailyTotals = Array.from({ length: daysCount }, () => 0);

    for (const exp of monthExpenses) {
      const dayNum = Number(exp.date.slice(8, 10));
      if (dayNum >= 1 && dayNum <= daysCount) {
        dailyTotals[dayNum - 1] += exp.amount;
      }
    }

    const maxVal = Math.max(...dailyTotals, 100);
    const width = 620;
    const height = 210;
    const padTop = 20;
    const padBottom = 30;
    const plotHeight = height - padTop - padBottom;
    const slotWidth = width / daysCount;
    const barWidth = Math.max(8, slotWidth * 0.62);

    let peakDay = 1;
    let peakVal = 0;
    dailyTotals.forEach((v, idx) => {
      if (v > peakVal) {
        peakVal = v;
        peakDay = idx + 1;
      }
    });

    const todayStr = getTodayDateKey();
    const todayMonth = getTodayMonthKey();
    const todayDay = activeMonth === todayMonth ? Number(todayStr.slice(8, 10)) : -1;

    let barsSvg = `
      <line x1="0" y1="${padTop + plotHeight}" x2="${width}" y2="${padTop + plotHeight}" stroke="var(--border-strong)" stroke-width="1" />
    `;

    dailyTotals.forEach((val, idx) => {
      const day = idx + 1;
      const barH = val > 0 ? Math.max(4, (val / maxVal) * plotHeight) : 2;
      const x = idx * slotWidth + (slotWidth - barWidth) / 2;
      const y = padTop + plotHeight - barH;
      const isPeak = val > 0 && day === peakDay;
      const isToday = day === todayDay;
      const fill = val === 0 ? "var(--bg-subtle)" : isPeak ? "#EA580C" : isToday ? "var(--brand)" : "#22A06B";

      barsSvg += `
        <g>
          <rect
            class="daily-bar"
            x="${x.toFixed(1)}"
            y="${y.toFixed(1)}"
            width="${barWidth.toFixed(1)}"
            height="${barH.toFixed(1)}"
            rx="4"
            fill="${fill}"
          >
            <title>يوم ${day}: ${formatEGP(val)}</title>
          </rect>
          ${
            day === 1 || day % 5 === 0 || day === daysCount
              ? `<text x="${(x + barWidth / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${day}</text>`
              : ""
          }
        </g>
      `;
    });

    el.dailySvg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    el.dailySvg.innerHTML = barsSvg;

    if (peakVal > 0) {
      el.dailyChartFooter.innerHTML = `
        <span>أعلى يوم صرفاً: <strong>يوم ${peakDay}</strong> (${formatEGP(peakVal)})</span>
        <span>مرر الماوس على أي عمود لعرض المبلغ</span>
      `;
    } else {
      el.dailyChartFooter.innerHTML = `<span>لا توجد مصاريف مسجلة في هذا الشهر بعد</span>`;
    }
  }

  function toggleCategoryFilter(catId) {
    activeFilterCategory = activeFilterCategory === catId ? "all" : catId;
    renderFilterPills();
    renderCharts();
    renderExpenseList();
  }

  function renderFilterPills(summary = computeMonthSummary(getMonthExpenses())) {
    const allPill = `
      <button type="button" class="filter-pill ${activeFilterCategory === "all" ? "active" : ""}" data-filter-cat="all">
        الكل (${moneyFmt.format(summary.count)})
      </button>
    `;

    const catPills = CATEGORIES.map((cat) => {
      const count = getMonthExpenses().filter((e) => e.category === cat.id).length;
      return `
        <button type="button" class="filter-pill ${activeFilterCategory === cat.id ? "active" : ""}" data-filter-cat="${cat.id}">
          ${cat.label} (${moneyFmt.format(count)})
        </button>
      `;
    }).join("");

    el.categoryFilterPills.innerHTML = allPill + catPills;

    el.categoryFilterPills.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        activeFilterCategory = pill.dataset.filterCat;
        renderFilterPills();
        renderCharts();
        renderExpenseList();
      });
    });
  }

  function renderExpenseList() {
    const monthExpenses = getMonthExpenses();
    const query = el.searchInput.value.trim().toLowerCase();
    const sortBy = el.sortSelect.value;

    let filtered = monthExpenses.filter((exp) => {
      if (activeFilterCategory !== "all" && exp.category !== activeFilterCategory) return false;
      if (query) {
        const catLabel = CATEGORY_MAP[exp.category]?.label || "";
        const haystack = `${exp.note || ""} ${catLabel}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === "newest") {
        return b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0);
      }
      if (sortBy === "oldest") {
        return a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0);
      }
      if (sortBy === "highest") return b.amount - a.amount;
      if (sortBy === "lowest") return a.amount - b.amount;
      return 0;
    });

    const filteredTotal = filtered.reduce((acc, x) => acc + x.amount, 0);
    el.historySubtitle.textContent = `${formatMonthArabic(activeMonth)} • ${moneyFmt.format(filtered.length)} عملية بإجمالي ${formatEGP(filteredTotal)}`;

    if (filtered.length === 0) {
      const hasAnyMonthExpense = monthExpenses.length > 0;
      el.expenseListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 7h14v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7Z"/>
              <path d="M9 7V5a3 3 0 0 1 6 0v2"/>
              <path d="M9 12h6"/>
            </svg>
          </div>
          <h3>${hasAnyMonthExpense ? "مفيش نتائج مطابقة للبحث أو الفلتر" : `مفيش مصاريف متسجلة في ${formatMonthArabic(activeMonth)}`}</h3>
          <p>${
            hasAnyMonthExpense
              ? "جرّب تمسح البحث أو تختار 'الكل' لعرض كل مصاريف الشهر."
              : "سجل أول مصروف من الفورم السريع فوق، وهيتحسب الإجمالي والرسم البياني فوراً."
          }</p>
          ${
            !hasAnyMonthExpense && state.expenses.length === 0
              ? `<button type="button" class="btn btn-secondary btn-sm" id="emptySampleBtn">معاينة ببيانات تجريبية</button>`
              : ""
          }
        </div>
      `;

      const emptySampleBtn = document.getElementById("emptySampleBtn");
      if (emptySampleBtn) {
        emptySampleBtn.addEventListener("click", handleLoadSampleData);
      }
      return;
    }

    el.expenseListContainer.innerHTML = filtered
      .map((exp) => {
        const cat = CATEGORY_MAP[exp.category] || CATEGORIES[0];
        const noteDisplay = exp.note ? escapeHtml(exp.note) : cat.label;

        return `
          <article class="expense-row" data-expense-id="${exp.id}">
            <div class="expense-row-start">
              <div class="expense-cat-icon" style="background: ${cat.soft}; color: ${cat.color};">
                ${cat.icon}
              </div>
              <div class="expense-info">
                <div class="expense-title-line">
                  <span class="expense-note">${noteDisplay}</span>
                  <span class="expense-cat-tag" style="background: ${cat.soft}; color: ${cat.color};">${cat.label}</span>
                </div>
                <span class="expense-date">${formatExpenseDate(exp.date)} • ${exp.date}</span>
              </div>
            </div>
            <div class="expense-row-end">
              <span class="expense-amount">${formatEGP(exp.amount)}</span>
              <div class="row-actions">
                <button type="button" class="row-action-btn edit" data-edit-id="${exp.id}" title="تعديل" aria-label="تعديل المصروف">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M13.5 3.5a2.1 2.1 0 0 1 3 3L7 16l-4 1 1-4 9.5-9.5Z"/>
                  </svg>
                </button>
                <button type="button" class="row-action-btn delete" data-delete-id="${exp.id}" title="حذف" aria-label="حذف المصروف">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 6h12M8 6V4h4v2M6.5 6v10a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5V6"/>
                  </svg>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    el.expenseListContainer.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => startEditExpense(btn.dataset.editId));
    });

    el.expenseListContainer.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => deleteExpense(btn.dataset.deleteId));
    });
  }

  // =========================================================================
  // Modals & Data Management
  // =========================================================================
  function openModal(modal) {
    modal.classList.remove("hidden");
  }

  function closeModal(modal) {
    modal.classList.add("hidden");
  }

  function openBudgetModal() {
    el.budgetAmountInput.value = state.budget.monthlyLimit || 0;
    el.alertThresholdSelect.value = String(state.budget.alertThreshold || 80);
    openModal(el.budgetModal);
    el.budgetAmountInput.focus();
  }

  function handleBudgetSubmit(e) {
    e.preventDefault();
    const limit = Math.max(0, Number(el.budgetAmountInput.value) || 0);
    const threshold = Number(el.alertThresholdSelect.value) || 80;
    state.budget = {
      monthlyLimit: limit,
      alertThreshold: threshold,
    };
    saveState();
    closeModal(el.budgetModal);
    renderAll();
    showToast(limit > 0 ? `تم تحديث الميزانية إلى ${formatEGP(limit)}` : "تم إلغاء سقف الميزانية");
  }

  function handleExportJson() {
    const payload = {
      app: "مصاريفي",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `مصاريفي-نسخة-احتياطية-${getTodayDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("تم تنزيل النسخة الاحتياطية ✓");
  }

  function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incoming = parsed.data || parsed;
        if (!Array.isArray(incoming.expenses)) {
          throw new Error("invalid");
        }
        const validCategories = new Set(CATEGORIES.map((c) => c.id));
        const sanitizedExpenses = incoming.expenses
          .filter((x) => x && Number(x.amount) > 0 && typeof x.date === "string")
          .map((x) => ({
            id: x.id || generateId(),
            amount: Number(x.amount),
            category: validCategories.has(x.category) ? x.category : "food",
            note: typeof x.note === "string" ? x.note.slice(0, 80) : "",
            date: x.date.slice(0, 10),
            createdAt: Number(x.createdAt) || Date.now(),
          }));

        state.expenses = sanitizedExpenses;
        if (incoming.budget) {
          state.budget = {
            monthlyLimit: Math.max(0, Number(incoming.budget.monthlyLimit) || 0),
            alertThreshold: Number(incoming.budget.alertThreshold) || 80,
          };
        }
        saveState();
        closeModal(el.dataModal);
        renderAll();
        showToast(`تم استيراد ${sanitizedExpenses.length} مصروف ✓`);
      } catch {
        showToast("ملف النسخة الاحتياطية غير صالح");
      } finally {
        el.importJsonInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  function handleLoadSampleData() {
    const today = getTodayDateKey();
    const ym = today.slice(0, 7);
    const currentDay = Math.min(28, Number(today.slice(8, 10)));
    const dayStr = (d) => `${ym}-${String(Math.max(1, Math.min(currentDay, d))).padStart(2, "0")}`;

    state.expenses = [
      { id: generateId(), amount: 680, category: "food", note: "سوبر ماركت وطلبات البيت", date: dayStr(currentDay), createdAt: Date.now() - 1000 },
      { id: generateId(), amount: 145, category: "transport", note: "أوبر مشوار الشغل", date: dayStr(currentDay), createdAt: Date.now() - 2000 },
      { id: generateId(), amount: 850, category: "bills", note: "فاتورة الكهرباء والنت المنزلي", date: dayStr(Math.max(1, currentDay - 2)), createdAt: Date.now() - 3000 },
      { id: generateId(), amount: 1200, category: "university", note: "كتب ومصاريف الجامعة", date: dayStr(Math.max(1, currentDay - 3)), createdAt: Date.now() - 4000 },
      { id: generateId(), amount: 420, category: "outings", note: "خروجة وقهوة مع الأصحاب", date: dayStr(Math.max(1, currentDay - 4)), createdAt: Date.now() - 5000 },
      { id: generateId(), amount: 530, category: "food", note: "خضار وفاكهة ولحوم", date: dayStr(Math.max(1, currentDay - 6)), createdAt: Date.now() - 6000 },
      { id: generateId(), amount: 310, category: "bills", note: "شحن باقة الموبايل والغاز", date: dayStr(Math.max(1, currentDay - 8)), createdAt: Date.now() - 7000 },
    ];
    state.budget = { monthlyLimit: 5000, alertThreshold: 80 };
    activeMonth = ym;
    saveState();
    closeModal(el.dataModal);
    renderAll();
    showToast("تم إضافة بيانات تجريبية للمعاينة ✓");
  }

  function handleClearAllData() {
    if (state.expenses.length === 0) {
      closeModal(el.dataModal);
      showToast("لا توجد بيانات لمسحها");
      return;
    }
    const ok = window.confirm("هل أنت متأكد من مسح كل المصاريف المسجلة نهائياً؟");
    if (!ok) return;
    state.expenses = [];
    lastDeletedExpense = null;
    saveState();
    closeModal(el.dataModal);
    renderAll();
    showToast("تم مسح كل البيانات");
  }

  // =========================================================================
  // Toast Notifications
  // =========================================================================
  function showToast(message, canUndo = false) {
    el.toastMessage.textContent = message;
    el.toastUndoBtn.classList.toggle("hidden", !canUndo);
    el.toast.classList.remove("hidden");

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
      lastDeletedExpense = null;
    }, 4200);
  }

  // Boot
  init();
})();
