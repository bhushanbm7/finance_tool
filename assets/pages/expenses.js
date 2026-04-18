import { formatCurrency, formatTimestamp, formatTxError } from "../transactions.js";
import { monthKeyFromISO, safeText, toNumber } from "../ui.js";

const DEFAULT_CATEGORIES = [
  "Food",
  "Rent",
  "Bills",
  "Transport",
  "Shopping",
  "Health",
  "Entertainment",
  "Education",
  "Travel",
  "Investments",
  "Other",
];

function distinctCategories(transactions) {
  const set = new Set(DEFAULT_CATEGORIES);
  for (const tx of transactions) {
    const cat = String(tx.category || "").trim();
    if (cat) set.add(cat);
  }
  return Array.from(set);
}

function filterTransactions(transactions, { monthKey, type, category, q }) {
  const query = String(q || "").trim().toLowerCase();
  return transactions.filter((tx) => {
    if (monthKey && monthKeyFromISO(tx.created_at) !== monthKey) return false;
    if (type && tx.type !== type) return false;
    if (category) {
      const cat = String(tx.category || "Uncategorized").trim() || "Uncategorized";
      if (cat !== category) return false;
    }
    if (query) {
      const hay = `${tx.description || ""} ${tx.category || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function createExpensesPage(el, app) {
  el.innerHTML = `
    <section class="card">
      <div class="row row-space">
        <div>
          <h2>Expenses</h2>
          <div class="muted tiny">Add transactions, filter by month/category, and manage your history.</div>
        </div>
        <button class="btn btn-ghost" id="txRefreshBtn" type="button">Refresh</button>
      </div>
    </section>

    <section class="grid-2">
      <section class="card">
        <h2>Add transaction</h2>
        <form class="grid" id="txForm">
          <label class="field">
            <span>Amount</span>
            <input id="txAmount" type="number" step="0.01" min="0.01" inputmode="decimal" placeholder="e.g. 25.50" required />
          </label>

          <label class="field">
            <span>Type</span>
            <select id="txType" required>
              <option value="expense" selected>Expense</option>
              <option value="income">Income</option>
            </select>
          </label>

          <label class="field">
            <span>Category</span>
            <input id="txCategory" type="text" maxlength="60" placeholder="e.g. Food" list="categoryList" />
            <datalist id="categoryList"></datalist>
            <span class="hint">Tip: start typing to pick a suggested category.</span>
          </label>

          <label class="field">
            <span>Description</span>
            <input id="txDescription" type="text" maxlength="200" placeholder="e.g. Groceries" />
          </label>

          <button class="btn btn-primary" id="addTxBtn" type="submit">Add</button>
          <div class="alert" id="txAlert" hidden></div>
        </form>
      </section>

      <section class="card">
        <h2>Filters</h2>
        <div class="grid">
          <label class="field">
            <span>Month</span>
            <input id="filterMonth" type="month" />
          </label>
          <label class="field">
            <span>Type</span>
            <select id="filterType">
              <option value="" selected>All</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label class="field">
            <span>Category</span>
            <select id="filterCategory">
              <option value="" selected>All</option>
            </select>
          </label>
          <label class="field">
            <span>Search</span>
            <input id="filterQ" type="text" placeholder="description or category..." />
          </label>
          <div class="row row-space">
            <span class="muted tiny" id="txCount">0 items</span>
            <button class="btn btn-ghost" id="clearFiltersBtn" type="button">Clear</button>
          </div>
        </div>
      </section>
    </section>

    <section class="card">
      <div class="row row-space">
        <div>
          <h2>Transactions</h2>
          <div class="muted tiny">Click delete to remove an item.</div>
        </div>
      </div>
      <div class="list" id="txList"></div>
      <div class="empty" id="txEmpty" hidden>No transactions match the current filters.</div>
    </section>
  `;

  const txForm = el.querySelector("#txForm");
  const txAmount = el.querySelector("#txAmount");
  const txType = el.querySelector("#txType");
  const txCategory = el.querySelector("#txCategory");
  const txDescription = el.querySelector("#txDescription");
  const categoryList = el.querySelector("#categoryList");
  const addTxBtn = el.querySelector("#addTxBtn");
  const txAlert = el.querySelector("#txAlert");

  const txRefreshBtn = el.querySelector("#txRefreshBtn");
  const txList = el.querySelector("#txList");
  const txEmpty = el.querySelector("#txEmpty");
  const txCount = el.querySelector("#txCount");

  const filterMonth = el.querySelector("#filterMonth");
  const filterType = el.querySelector("#filterType");
  const filterCategory = el.querySelector("#filterCategory");
  const filterQ = el.querySelector("#filterQ");
  const clearFiltersBtn = el.querySelector("#clearFiltersBtn");

  function setLoading(loading) {
    addTxBtn.disabled = loading;
    txAmount.disabled = loading;
    txType.disabled = loading;
    txCategory.disabled = loading;
    txDescription.disabled = loading;
    txRefreshBtn.disabled = loading;
  }

  txRefreshBtn.addEventListener("click", () => app.refreshTransactions?.());

  clearFiltersBtn.addEventListener("click", () => {
    filterMonth.value = "";
    filterType.value = "";
    filterCategory.value = "";
    filterQ.value = "";
    render();
  });

  txForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const session = app.getSession?.();
    if (!session?.user?.id) return;

    txAlert.hidden = true;
    txAlert.textContent = "";

    const rawAmount = toNumber(txAmount.value);
    const amount = Number.isFinite(rawAmount) ? Math.round(rawAmount * 100) / 100 : NaN;
    const type = txType.value;
    const description = txDescription.value || "";
    const category = String(txCategory.value || "").trim() || "Uncategorized";

    if (!Number.isFinite(amount) || amount <= 0) {
      txAlert.hidden = false;
      txAlert.textContent = "Please enter a valid amount greater than 0.";
      return;
    }
    if (type !== "income" && type !== "expense") {
      txAlert.hidden = false;
      txAlert.textContent = "Please select a valid type.";
      return;
    }

    setLoading(true);
    try {
      await app.addTransaction?.({ userId: session.user.id, amount, type, description, category });
      txForm.reset();
      txType.value = "expense";
      txCategory.value = "";
    } catch (err) {
      txAlert.hidden = false;
      txAlert.textContent = formatTxError(err);
    } finally {
      setLoading(false);
    }
  });

  function renderCategories() {
    const txs = app.getTransactions?.() || [];
    const cats = distinctCategories(txs);
    categoryList.innerHTML = cats.map((c) => `<option value="${safeText(c)}"></option>`).join("");

    const active = filterCategory.value;
    const opts = ['<option value="" selected>All</option>']
      .concat(cats.map((c) => `<option value="${safeText(c)}">${safeText(c)}</option>`))
      .join("");
    filterCategory.innerHTML = opts;
    if (active) filterCategory.value = active;
  }

  function renderList(items) {
    txList.innerHTML = "";
    txCount.textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;
    txEmpty.hidden = items.length !== 0;

    for (const tx of items) {
      const row = document.createElement("div");
      row.className = "tx";

      const amtValue = Number(tx.amount) || 0;
      const sign = tx.type === "expense" ? "-" : "+";
      const badgeClass = tx.type === "income" ? "badge-income" : "badge-expense";
      const badgeText = tx.type === "income" ? "INCOME" : "EXPENSE";
      const cat = String(tx.category || "Uncategorized").trim() || "Uncategorized";

      row.innerHTML = `
        <div class="tx-main">
          <div class="tx-top">
            <span class="badge ${badgeClass}">${badgeText}</span>
            <div class="tx-desc">${safeText(tx.description?.trim() ? tx.description.trim() : "(No description)")}</div>
            <span class="pill tiny">${safeText(cat)}</span>
            <div class="tx-amt">${sign}${formatCurrency(amtValue)}</div>
          </div>
          <div class="tx-meta">${safeText(formatTimestamp(tx.created_at))}</div>
        </div>
        <div class="tx-actions">
          <button class="btn btn-ghost" type="button" data-del="${safeText(tx.id)}">Delete</button>
        </div>
      `;
      txList.append(row);
    }

    for (const btn of Array.from(txList.querySelectorAll("button[data-del]"))) {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-del");
        if (!id) return;
        setLoading(true);
        try {
          await app.deleteTransaction?.(id);
        } catch (err) {
          txAlert.hidden = false;
          txAlert.textContent = formatTxError(err);
        } finally {
          setLoading(false);
        }
      });
    }
  }

  function render() {
    renderCategories();
    const txs = app.getTransactions?.() || [];

    const monthKey = filterMonth.value ? String(filterMonth.value) : "";
    const type = String(filterType.value || "");
    const category = String(filterCategory.value || "");
    const q = String(filterQ.value || "");

    const items = filterTransactions(txs, { monthKey, type, category, q });
    renderList(items);
  }

  const onFilter = () => render();
  filterMonth.addEventListener("change", onFilter);
  filterType.addEventListener("change", onFilter);
  filterCategory.addEventListener("change", onFilter);
  filterQ.addEventListener("input", onFilter);

  const off = app.on?.("transactions:changed", render);
  const off2 = app.on?.("session:changed", render);

  render();

  return {
    render,
    destroy() {
      off?.();
      off2?.();
    },
  };
}

