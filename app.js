/* SPORTIVA - JavaScript utama
   Data disimpan di LocalStorage browser, tanpa database/backend. */
"use strict";

const STORAGE_PRODUCTS = "sportiva_products";
const STORAGE_TRANSACTIONS = "sportiva_transactions";
const LOW_STOCK_LIMIT = 5;

const rupiah = (value) => new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0
}).format(Number(value) || 0);

const dateText = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("id-ID", {
        day: "2-digit", month: "short", year: "numeric"
    });
};

const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function readStorage(key, fallback = []) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : fallback;
    } catch (error) {
        return fallback;
    }
}

function getProducts() { return readStorage(STORAGE_PRODUCTS); }
function getTransactions() { return readStorage(STORAGE_TRANSACTIONS); }
function saveProducts(products) { localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products)); }
function saveTransactions(transactions) { localStorage.setItem(STORAGE_TRANSACTIONS, JSON.stringify(transactions)); }

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
}

function seedProducts() {
    if (localStorage.getItem(STORAGE_PRODUCTS) !== null) return;
    const examples = [
        { id: makeId("PRD"), name: "Bola Sepak", category: "Bola", price: 150000, stock: 20 },
        { id: makeId("PRD"), name: "Bola Basket", category: "Bola", price: 185000, stock: 12 },
        { id: makeId("PRD"), name: "Sepatu Futsal", category: "Sepatu", price: 275000, stock: 8 },
        { id: makeId("PRD"), name: "Raket Badminton", category: "Peralatan", price: 175000, stock: 10 },
        { id: makeId("PRD"), name: "Jersey Olahraga", category: "Pakaian", price: 95000, stock: 18 },
        { id: makeId("PRD"), name: "Sepatu Running", category: "Sepatu", price: 350000, stock: 15 }
    ];
    saveProducts(examples);
}

function showToast(message, type = "success") {
    $(".toast").remove();
    const toast = $("<div>").addClass(`toast ${type === "error" ? "error" : ""}`).text(message);
    $("body").append(toast);
    window.setTimeout(() => toast.fadeOut(250, () => toast.remove()), 2600);
}

function stockStatus(stock) {
    if (Number(stock) <= 0) return '<span class="status-badge out">Habis</span>';
    if (Number(stock) <= LOW_STOCK_LIMIT) return '<span class="status-badge low">Menipis</span>';
    return '<span class="status-badge">Tersedia</span>';
}

/* DASHBOARD */
function renderDashboard() {
    const products = getProducts();
    const transactions = getTransactions();
    const totalStock = products.reduce((sum, product) => sum + Number(product.stock || 0), 0);
    const totalSales = transactions.reduce((sum, transaction) => sum + Number(transaction.total || 0), 0);

    $("#todayDate").text(new Date().toLocaleDateString("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    }));
    $("#statProducts").text(products.length);
    $("#statStock").text(totalStock.toLocaleString("id-ID"));
    $("#statTransactions").text(transactions.length);
    $("#statSales").text(rupiah(totalSales));

    const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    if (!recent.length) {
        $("#recentTransactions").html('<tr><td colspan="4" class="empty-cell">Belum ada transaksi.</td></tr>');
    } else {
        $("#recentTransactions").html(recent.map(item => `
            <tr>
                <td><strong>${escapeHTML(item.customer)}</strong></td>
                <td>${dateText(item.date)}</td>
                <td>${item.items.reduce((sum, row) => sum + Number(row.qty), 0)} item</td>
                <td><strong>${rupiah(item.total)}</strong></td>
            </tr>`).join(""));
    }

    const lowStock = products.filter(product => Number(product.stock) <= LOW_STOCK_LIMIT);
    $("#lowStockCount").text(lowStock.length);
    if (!lowStock.length) {
        $("#lowStockList").html('<div class="empty-state">Semua stok masih aman.</div>');
    } else {
        $("#lowStockList").html(lowStock.slice(0, 5).map(product => `
            <div class="low-stock-item">
                <div><span class="low-stock-name">${escapeHTML(product.name)}</span><span class="low-stock-category">${escapeHTML(product.category)}</span></div>
                <span class="stock-warning">${Number(product.stock)} unit</span>
            </div>`).join(""));
    }
}

/* PRODUK DAN STOK */
function renderProducts() {
    const products = getProducts();
    const search = ($("#productSearch").val() || "").toLowerCase().trim();
    const category = $("#categoryFilter").val() || "";
    const filtered = products.filter(product =>
        product.name.toLowerCase().includes(search) &&
        (!category || product.category === category)
    );

    $("#productCount").text(`${products.length} Produk`);
    $("#productTotalLabel").text(products.reduce((sum, product) => sum + Number(product.stock || 0), 0).toLocaleString("id-ID"));
    $("#productKinds").text(products.length);

    if (!filtered.length) {
        $("#productTableBody").html('<tr><td colspan="7" class="empty-cell">Produk tidak ditemukan.</td></tr>');
        return;
    }

    $("#productTableBody").html(filtered.map((product, index) => `
        <tr>
            <td>${index + 1}</td>
            <td><strong>${escapeHTML(product.name)}</strong></td>
            <td>${escapeHTML(product.category)}</td>
            <td>${rupiah(product.price)}</td>
            <td>${Number(product.stock)}</td>
            <td>${stockStatus(product.stock)}</td>
            <td><div class="action-group">
                <button type="button" class="action-btn edit-product" data-id="${escapeHTML(product.id)}">Edit</button>
                <button type="button" class="action-btn delete delete-product" data-id="${escapeHTML(product.id)}">Hapus</button>
            </div></td>
        </tr>`).join(""));
}

function resetProductForm() {
    $("#productForm")[0]?.reset();
    $("#editProductId").val("");
    $("#productFormTitle").text("Tambah Produk Baru");
    $("#productSubmit").text("＋ Tambah Produk");
    $("#cancelEdit").prop("hidden", true);
}

function handleProductSubmit(event) {
    event.preventDefault();
    const id = $("#editProductId").val();
    const name = $("#productName").val().trim();
    const category = $("#productCategory").val();
    const price = Number($("#productPrice").val());
    const stock = Number($("#productStock").val());

    if (!name || !category || !Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
        showToast("Periksa kembali data produk. Harga harus lebih dari 0 dan stok tidak boleh negatif.", "error");
        return;
    }

    const products = getProducts();
    if (id) {
        const index = products.findIndex(product => product.id === id);
        if (index === -1) {
            showToast("Produk tidak ditemukan.", "error");
            return;
        }
        products[index] = { ...products[index], name, category, price, stock };
        showToast("Data produk berhasil diperbarui.");
    } else {
        products.push({ id: makeId("PRD"), name, category, price, stock });
        showToast("Produk baru berhasil ditambahkan.");
    }

    saveProducts(products);
    resetProductForm();
    renderProducts();
    renderDashboard();
    updateSaleOptions();
}

function startProductEdit(id) {
    const product = getProducts().find(item => item.id === id);
    if (!product) return;
    $("#editProductId").val(product.id);
    $("#productName").val(product.name);
    $("#productCategory").val(product.category);
    $("#productPrice").val(product.price);
    $("#productStock").val(product.stock);
    $("#productFormTitle").text("Edit Data Produk");
    $("#productSubmit").text("Simpan Perubahan");
    $("#cancelEdit").prop("hidden", false);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteProduct(id) {
    const products = getProducts();
    const product = products.find(item => item.id === id);
    if (!product) return;
    if (!window.confirm(`Hapus produk "${product.name}"?`)) return;
    saveProducts(products.filter(item => item.id !== id));
    renderProducts();
    renderDashboard();
    updateSaleOptions();
    showToast("Produk berhasil dihapus.");
}

/* TRANSAKSI */
let cart = [];

function updateSaleOptions() {
    const products = getProducts();
    const selected = $("#saleProduct").val();
    const available = products.filter(product => Number(product.stock) > 0);
    const options = ['<option value="">Pilih produk</option>'].concat(
        available.map(product => `<option value="${escapeHTML(product.id)}">${escapeHTML(product.name)} — ${rupiah(product.price)} (Stok: ${product.stock})</option>`)
    );
    $("#saleProduct").html(options.join(""));
    if (available.some(product => product.id === selected)) $("#saleProduct").val(selected);
    if (!available.length) $("#saleProduct").html('<option value="">Tidak ada stok tersedia</option>');
}

function renderCart() {
    $("#cartItemCount").text(`${cart.reduce((sum, item) => sum + item.qty, 0)} item`);
    if (!cart.length) {
        $("#cartBody").html('<tr><td colspan="4" class="empty-cell">Belum ada produk di keranjang.</td></tr>');
    } else {
        $("#cartBody").html(cart.map(item => `
            <tr>
                <td><strong>${escapeHTML(item.name)}</strong><br><small>${rupiah(item.price)} / unit</small></td>
                <td>${item.qty}</td>
                <td>${rupiah(item.price * item.qty)}</td>
                <td><button type="button" class="remove-item" data-id="${escapeHTML(item.productId)}" aria-label="Hapus item">×</button></td>
            </tr>`).join(""));
    }
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    $("#cartTotal").text(rupiah(total));
}

function addCartItem() {
    const productId = $("#saleProduct").val();
    const qty = Number($("#saleQty").val());
    const product = getProducts().find(item => item.id === productId);

    if (!product) {
        showToast("Silakan pilih produk terlebih dahulu.", "error");
        return;
    }
    if (!Number.isInteger(qty) || qty < 1) {
        showToast("Jumlah pembelian minimal 1.", "error");
        return;
    }
    const alreadyInCart = cart.find(item => item.productId === productId);
    const requested = qty + (alreadyInCart ? alreadyInCart.qty : 0);
    if (requested > Number(product.stock)) {
        showToast(`Stok ${product.name} hanya ${product.stock} unit.`, "error");
        return;
    }

    if (alreadyInCart) alreadyInCart.qty += qty;
    else cart.push({ productId: product.id, name: product.name, price: Number(product.price), qty });
    $("#saleQty").val(1);
    renderCart();
    showToast("Produk ditambahkan ke keranjang.");
}

function saveTransaction(event) {
    event.preventDefault();
    const customer = $("#customerName").val().trim();
    if (!customer) {
        showToast("Nama pembeli harus diisi.", "error");
        return;
    }
    if (!cart.length) {
        showToast("Tambahkan minimal satu produk ke keranjang.", "error");
        return;
    }

    const products = getProducts();
    for (const item of cart) {
        const product = products.find(row => row.id === item.productId);
        if (!product || Number(product.stock) < item.qty) {
            showToast(`Stok ${item.name} tidak mencukupi. Periksa kembali keranjang.`, "error");
            updateSaleOptions();
            return;
        }
    }

    cart.forEach(item => {
        const product = products.find(row => row.id === item.productId);
        product.stock = Number(product.stock) - item.qty;
    });

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const transaction = {
        id: makeId("TRX").toUpperCase(),
        customer,
        date: new Date().toISOString(),
        items: cart.map(item => ({ ...item })),
        total
    };

    const transactions = getTransactions();
    transactions.push(transaction);
    saveProducts(products);
    saveTransactions(transactions);

    cart = [];
    $("#transactionForm")[0].reset();
    $("#saleQty").val(1);
    renderCart();
    updateSaleOptions();
    renderDashboard();
    showToast("Transaksi berhasil disimpan dan stok telah diperbarui.");
}

/* LAPORAN */
function renderReports() {
    const transactions = [...getTransactions()].sort((a, b) => new Date(b.date) - new Date(a.date));
    const totalRevenue = transactions.reduce((sum, item) => sum + Number(item.total || 0), 0);
    const totalItems = transactions.reduce((sum, transaction) =>
        sum + transaction.items.reduce((itemSum, item) => itemSum + Number(item.qty || 0), 0), 0);

    $("#reportRevenue").text(rupiah(totalRevenue));
    $("#reportCount").text(transactions.length);
    $("#reportItems").text(totalItems);
    $("#reportTransactionCount").text(`${transactions.length} Transaksi`);

    const query = ($("#reportSearch").val() || "").toLowerCase().trim();
    const filtered = transactions.filter(transaction => {
        const productNames = transaction.items.map(item => item.name).join(" ");
        return transaction.customer.toLowerCase().includes(query) ||
            transaction.id.toLowerCase().includes(query) ||
            productNames.toLowerCase().includes(query);
    });

    if (!filtered.length) {
        $("#reportTableBody").html('<tr><td colspan="7" class="empty-cell">Belum ada transaksi atau data tidak ditemukan.</td></tr>');
        return;
    }

    $("#reportTableBody").html(filtered.map((transaction, index) => {
        const itemCount = transaction.items.reduce((sum, item) => sum + Number(item.qty), 0);
        return `<tr>
            <td>${index + 1}</td>
            <td><strong>${escapeHTML(transaction.id)}</strong></td>
            <td>${escapeHTML(transaction.customer)}</td>
            <td>${dateText(transaction.date)}</td>
            <td>${itemCount} item</td>
            <td><strong>${rupiah(transaction.total)}</strong></td>
            <td><button type="button" class="action-btn detail-transaction" data-id="${escapeHTML(transaction.id)}">Detail</button></td>
        </tr>`;
    }).join(""));
}

function showTransactionDetail(id) {
    const transaction = getTransactions().find(item => item.id === id);
    if (!transaction) return;
    const lines = transaction.items.map(item => `${item.name} x${item.qty} = ${rupiah(item.price * item.qty)}`).join("\n");
    window.alert(`ID: ${transaction.id}\nPembeli: ${transaction.customer}\nTanggal: ${dateText(transaction.date)}\n\n${lines}\n\nTotal: ${rupiah(transaction.total)}`);
}

function exportCSV() {
    const transactions = getTransactions();
    if (!transactions.length) {
        showToast("Belum ada data transaksi untuk diekspor.", "error");
        return;
    }
    const rows = [["ID Transaksi", "Nama Pembeli", "Tanggal", "Produk", "Jumlah", "Harga Satuan", "Subtotal", "Total Transaksi"]];
    transactions.forEach(transaction => {
        transaction.items.forEach(item => rows.push([
            transaction.id, transaction.customer, dateText(transaction.date),
            item.name, item.qty, item.price, item.price * item.qty, transaction.total
        ]));
    });
    const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan-penjualan-sportiva.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Laporan CSV berhasil diunduh.");
}

function resetApplicationData() {
    const approved = window.confirm("Apakah Anda yakin ingin menghapus seluruh data produk dan transaksi? Data tidak dapat dikembalikan.");
    if (!approved) return;
    localStorage.removeItem(STORAGE_PRODUCTS);
    localStorage.removeItem(STORAGE_TRANSACTIONS);
    seedProducts();
    cart = [];
    renderReports();
    renderDashboard();
    renderProducts();
    updateSaleOptions();
    renderCart();
    showToast("Data aplikasi berhasil diatur ulang.");
}

/* Inisialisasi semua fitur setelah halaman siap */
$(document).ready(function () {
    seedProducts();

    const page = $("body").data("page");

    if (page === "dashboard") renderDashboard();

    if (page === "products") {
        renderProducts();
        $("#productForm").on("submit", handleProductSubmit);
        $("#productSearch, #categoryFilter").on("input change", renderProducts);
        $("#productTableBody").on("click", ".edit-product", function () {
            startProductEdit($(this).data("id"));
        });
        $("#productTableBody").on("click", ".delete-product", function () {
            deleteProduct($(this).data("id"));
        });
        $("#cancelEdit").on("click", resetProductForm);
    }

    if (page === "transactions") {
        updateSaleOptions();
        renderCart();
        $("#addSaleItem").on("click", addCartItem);
        $("#cartBody").on("click", ".remove-item", function () {
            cart = cart.filter(item => item.productId !== $(this).data("id"));
            renderCart();
        });
        $("#transactionForm").on("submit", saveTransaction);
    }

    if (page === "reports") {
        renderReports();
        $("#reportSearch").on("input", renderReports);
        $("#reportTableBody").on("click", ".detail-transaction", function () {
            showTransactionDetail($(this).data("id"));
        });
        $("#exportCsv").on("click", exportCSV);
        $("#resetData").on("click", resetApplicationData);
    }
});
