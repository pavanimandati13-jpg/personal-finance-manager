
// ======================================
// INCOME & EXPENSE TRACKER
// ======================================

// Get HTML elements
const transactionForm = document.getElementById("transactionForm");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");

const transactionList = document.getElementById("transactionList");
const errorMessage = document.getElementById("errorMessage");
const filterInput = document.getElementById("filter");

const themeBtn = document.getElementById("themeBtn");
const exportBtn = document.getElementById("exportBtn");
const categorySummary = document.getElementById("categorySummary");

// ======================================
// LOCAL STORAGE
// ======================================

let transactions = [];

try {
    const savedTransactions = localStorage.getItem("transactions");
    transactions = savedTransactions ? JSON.parse(savedTransactions) : [];

    if (!Array.isArray(transactions)) {
        transactions = [];
    }
} catch (error) {
    transactions = [];
}

function saveTransactions() {
    try {
        localStorage.setItem("transactions", JSON.stringify(transactions));
    } catch (error) {
        errorMessage.textContent = "Unable to save data in this browser.";
    }
}

// ======================================
// DATE AND CURRENCY
// ======================================

// Set today's date automatically
const today = new Date();
const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.value = localDate;

// Format amounts in Indian Rupees
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
}

// Format date
function formatDate(date) {
    const [year, month, day] = date.split("-");
    return `${day}-${month}-${year}`;
}

// ======================================
// ADD TRANSACTION
// ======================================

transactionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Validate description
    if (!description) {
        showError("Please enter a description.");
        return;
    }

    // Validate amount
    if (
        amountInput.value.trim() === "" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        showError("Please enter a valid positive amount.");
        return;
    }

    // Validate category
    if (!category) {
        showError("Please select a category.");
        return;
    }

    // Validate date
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        showError("Please select a valid date.");
        return;
    }

    const [year, month, day] = date.split("-").map(Number);
    const checkDate = new Date(year, month - 1, day);

    if (
        checkDate.getFullYear() !== year ||
        checkDate.getMonth() !== month - 1 ||
        checkDate.getDate() !== day
    ) {
        showError("Please select a valid date.");
        return;
    }

    // Create a new transaction
    const transaction = {
        id: crypto.randomUUID(),
        description,
        amount: Math.round(amount * 100) / 100,
        type,
        category,
        date
    };

    // Add to array
    transactions.push(transaction);

    // Save and update
    saveTransactions();
    updateDashboard();

    // Reset form
    transactionForm.reset();
    dateInput.value = localDate;
    errorMessage.textContent = "";
});

// Display error message
function showError(message) {
    errorMessage.textContent = message;
}

// ======================================
// UPDATE DASHBOARD
// ======================================

function updateDashboard() {

    let income = 0;
    let expenses = 0;

    // Calculate totals
    transactions.forEach(transaction => {

        if (transaction.type === "income") {
            income += transaction.amount;
        } else if (transaction.type === "expense") {
            expenses += transaction.amount;
        }

    });

    // Round to two decimal places
    income = Math.round(income * 100) / 100;
    expenses = Math.round(expenses * 100) / 100;

    const currentBalance =
        Math.round((income - expenses) * 100) / 100;

    // Update summary cards
    totalIncome.textContent = formatCurrency(income);
    totalExpense.textContent = formatCurrency(expenses);
    balance.textContent = formatCurrency(currentBalance);

    // Update other sections
    displayTransactions();
    displayCategorySummary();
}

// ======================================
// DISPLAY TRANSACTIONS
// ======================================

function displayTransactions() {

    transactionList.innerHTML = "";

    // Filter transactions
    const selectedFilter = filterInput.value;

    const filteredTransactions = transactions.filter(transaction => {
        return (
            selectedFilter === "all" ||
            transaction.type === selectedFilter
        );
    });

    // Empty state
    if (filteredTransactions.length === 0) {

        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-message";

        emptyMessage.textContent = transactions.length === 0
            ? "No transactions yet. Add your first transaction!"
            : "No transactions found for this filter.";

        transactionList.appendChild(emptyMessage);
        return;
    }

    // Display each transaction
    filteredTransactions.slice().reverse().forEach(transaction => {

        const item = document.createElement("article");
        item.className = "transaction-item";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("h3");
        title.textContent = transaction.description;

        const details = document.createElement("p");
        details.textContent =
            `${transaction.category} | ${formatDate(transaction.date)}`;

        info.appendChild(title);
        info.appendChild(details);

        const actions = document.createElement("div");
        actions.className = "transaction-actions";

        const amount = document.createElement("span");

        if (transaction.type === "income") {
            amount.className = "income-text";
            amount.textContent = `+ ${formatCurrency(transaction.amount)}`;
        } else {
            amount.className = "expense-text";
            amount.textContent = `- ${formatCurrency(transaction.amount)}`;
        }

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute(
            "aria-label",
            `Delete transaction ${transaction.description}`
        );

        // Delete transaction
        deleteButton.addEventListener("click", function() {

            transactions = transactions.filter(item => {
                return item.id !== transaction.id;
            });

            saveTransactions();
            updateDashboard();

        });

        actions.appendChild(amount);
        actions.appendChild(deleteButton);

        item.appendChild(info);
        item.appendChild(actions);

        transactionList.appendChild(item);

    });
}

// ======================================
// FILTER TRANSACTIONS
// ======================================

filterInput.addEventListener("change", function() {
    displayTransactions();
});

// ======================================
// CATEGORY SUMMARY
// ======================================

function displayCategorySummary() {

    categorySummary.innerHTML = "";

    if (transactions.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No category data available yet.";
        categorySummary.appendChild(message);
        return;
    }

    const categories = {};

    transactions.forEach(transaction => {

        if (!categories[transaction.category]) {
            categories[transaction.category] = {
                income: 0,
                expense: 0
            };
        }

        categories[transaction.category][transaction.type] +=
            transaction.amount;

    });

    Object.entries(categories).forEach(([category, values]) => {

        const item = document.createElement("div");
        item.className = "category-item";

        const name = document.createElement("span");
        name.textContent = category;

        const amounts = document.createElement("span");
        amounts.textContent =
            `Income: ${formatCurrency(values.income)} | ` +
            `Expense: ${formatCurrency(values.expense)}`;

        item.appendChild(name);
        item.appendChild(amounts);

        categorySummary.appendChild(item);

    });
}

// ======================================
// DARK AND LIGHT MODE
// ======================================

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
    document.body.classList.add("dark");
}

function updateThemeButton() {
    themeBtn.textContent = document.body.classList.contains("dark")
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";
}

updateThemeButton();

themeBtn.addEventListener("click", function() {

    document.body.classList.toggle("dark");

    const currentTheme = document.body.classList.contains("dark")
        ? "dark"
        : "light";

    localStorage.setItem("theme", currentTheme);

    updateThemeButton();

});

// ======================================
// EXPORT TRANSACTIONS AS CSV
// ======================================

exportBtn.addEventListener("click", function() {

    if (transactions.length === 0) {
        alert("No transactions available to export.");
        return;
    }

    const headers = [
        "Description",
        "Amount",
        "Type",
        "Category",
        "Date"
    ];

    const rows = transactions.map(transaction => [
        transaction.description,
        transaction.amount,
        transaction.type,
        transaction.category,
        transaction.date
    ]);

    // Escape CSV values safely
    function escapeCSV(value) {
        return `"${String(value).replace(/"/g, '""')}"`;
    }

    const csvContent = [
        headers,
        ...rows
    ]
    .map(row => row.map(escapeCSV).join(","))
    .join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "my-transactions.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

});

// ======================================
// INITIAL DASHBOARD DISPLAY
// ======================================

updateDashboard();
