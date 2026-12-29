const state = {
  products: [],
  merchants: [],
  activeScenario: "all",
  search: "",
  sort: "featured",
  selectedProduct: null,
  dataSource: "static"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (value, currency = "USD") => value ? new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value) : "询价";
const escapeHtml = (value = "") => String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
const cloudConfig = () => window.SMARTLINK_CONFIG || {};
const cloudReady = () => Boolean(cloudConfig().supabaseUrl && cloudConfig().supabaseAnonKey && window.supabase);
const cloudClient = () => cloudReady() ? window.supabase.createClient(cloudConfig().supabaseUrl, cloudConfig().supabaseAnonKey) : null;

function normalizeCloudProduct(product, merchantsById) {
  const merchant = merchantsById[product.merchant_id] || {};
  const features = Array.isArray(product.specs?.features) ? product.specs.features : [];
  return {
    ...product,
    merchant_name: merchant.name || "合作商家",
    short_tag: product.category === "AI 智能眼镜" ? "AI GLASSES" : product.category.toUpperCase(),
    features,
    use_cases: Array.isArray(product.use_cases) ? product.use_cases : [],
    stock_label: product.stock_status === "in_stock" ? "现货" : "需商家确认",
    is_demo: String(product.source_note || "").includes("演示")
  };
}

function normalizeCloudMerchant(merchant, products) {
  const count = products.filter((product) => product.merchant_id === merchant.merchant_id).length;
  const logo = merchant.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return {
    ...merchant,
    logo_mark: logo,
    specialty: merchant.contact_channel || "智能科技产品供应",
    after_sales_summary: merchant.after_sales_policy || "售后政策以商家确认结果为准",
    product_count: count
  };
}

async function loadData() {
  const [staticProducts, staticMerchants] = await Promise.all([
    fetch("data/products.json").then((response) => response.json()),
    fetch("data/merchants.json").then((response) => response.json())
  ]);
  state.products = staticProducts.filter((item) => item.status === "published");
  state.merchants = staticMerchants.filter((item) => item.qualification_status === "verified" && item.cooperation_status === "active");
  state.dataSource = "static";

  const client = cloudClient();
  if (client) {
    const [{ data: cloudProducts, error: productError }, { data: cloudMerchants, error: merchantError }] = await Promise.all([
      client.from(cloudConfig().productTable || "products").select("*").eq("status", "published").order("created_at", { ascending: false }),
      client.from(cloudConfig().merchantTable || "merchants").select("*").eq("qualification_status", "verified").eq("cooperation_status", "active")
    ]);
    if (!productError && !merchantError) {
      const merchantsById = Object.fromEntries(cloudMerchants.map((merchant) => [merchant.merchant_id, merchant]));
      state.products = cloudProducts.map((product) => normalizeCloudProduct(product, merchantsById));
      state.merchants = cloudMerchants.map((merchant) => normalizeCloudMerchant(merchant, state.products));
      state.dataSource = "cloud";
    } else {
      console.warn("SmartLink cloud catalog unavailable, using bundled catalog", productError || merchantError);
    }
  }
  const dataStatus = $("#data-status");
  const demoCount = state.products.filter((product) => product.is_demo).length;
  if (state.dataSource !== "cloud") {
    dataStatus.textContent = "当前为目录预览：商品和商家资料尚待真实合作信息核验。云端目录读取权限尚未开放，购买需求暂时无法提交到云端。";
    dataStatus.hidden = false;
  } else if (!state.products.length) {
    dataStatus.textContent = "云端目录目前没有已发布商品，创始人需要先完成商品资料录入和审核。";
    dataStatus.hidden = false;
  } else if (demoCount) {
    dataStatus.textContent = `目录中有 ${demoCount} 款演示商品，参数、报价、商家和库存需创始人核实后再用于真实交易。`;
    dataStatus.hidden = false;
  } else {
    dataStatus.hidden = true;
  }
  renderScenarioFilters();
  renderProducts();
  renderMerchants();
}

function renderScenarioFilters() {
  const scenarios = ["all", ...new Set(state.products.flatMap((item) => item.use_cases || []))].slice(0, 7);
  $("#scenario-filters").innerHTML = scenarios.map((scenario) => `<button class="filter-chip ${scenario === "all" ? "active" : ""}" data-scenario="${escapeHtml(scenario)}">${scenario === "all" ? "全部商品" : escapeHtml(scenario)}</button>`).join("");
  $$("[data-scenario]").forEach((button) => button.addEventListener("click", () => {
    state.activeScenario = button.dataset.scenario;
    $$(`[data-scenario]`).forEach((item) => item.classList.toggle("active", item === button));
    renderProducts();
  }));
}

function visibleProducts() {
  const query = state.search.trim().toLowerCase();
  const filtered = state.products.filter((product) => {
    const searchable = [product.name, product.short_description, product.category, ...(product.use_cases || []), product.merchant_name].join(" ").toLowerCase();
    const matchesQuery = !query || searchable.includes(query);
    const matchesScenario = state.activeScenario === "all" || (product.use_cases || []).includes(state.activeScenario);
    return matchesQuery && matchesScenario;
  });
  if (state.sort === "price-asc") filtered.sort((a, b) => (a.display_price || 99999) - (b.display_price || 99999));
  if (state.sort === "newest") filtered.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return filtered;
}

function renderProducts() {
  const products = visibleProducts();
  $("#product-count").textContent = `${products.length} 款商品`;
  $("#product-grid").innerHTML = products.length ? products.map(productCard).join("") : `<div class="empty-state">没有匹配的商品。试试更换关键词或清除筛选条件。</div>`;
  $$("[data-product-detail]").forEach((button) => button.addEventListener("click", () => openDetail(button.dataset.productDetail)));
  $$("[data-product-lead]").forEach((button) => button.addEventListener("click", () => openLead(button.dataset.productLead)));
}

function productCard(product) {
  return `<article class="product-card">
    <div class="product-image"><span class="category-badge">${escapeHtml(product.category)}</span><span class="demo-badge">${product.is_demo ? "演示目录" : "精选"}</span><div class="mini-device"><i></i></div></div>
    <div class="product-body"><div class="mini-label">${escapeHtml(product.short_tag || "SMART GLASSES")}</div><h3>${escapeHtml(product.name)}</h3><p>${escapeHtml(product.short_description)}</p><div class="product-meta"><span class="price">${money(product.display_price, product.currency)}</span><span class="merchant-tag">${escapeHtml(product.merchant_name)}</span></div><div class="card-actions"><button data-product-detail="${escapeHtml(product.product_id)}">查看详情</button><button data-product-lead="${escapeHtml(product.product_id)}">提交需求 ↗</button></div></div>
  </article>`;
}

function renderMerchants() {
  $("#merchant-grid").innerHTML = state.merchants.map((merchant) => `<article class="merchant-card"><div class="merchant-logo">${escapeHtml(merchant.logo_mark)}</div><div class="merchant-copy"><h3>${escapeHtml(merchant.name)}</h3><p>${escapeHtml(merchant.region)} · ${escapeHtml(merchant.specialty)}<br />${escapeHtml(merchant.after_sales_summary)}</p></div><div class="merchant-stats"><strong>${merchant.product_count}+</strong>在售资料</div></article>`).join("");
}

function openDetail(productId) {
  const product = state.products.find((item) => item.product_id === productId);
  if (!product) return;
  state.selectedProduct = product;
  $("#detail-content").innerHTML = `<div class="detail-visual"><div class="mini-device" style="transform:scale(1.35) rotate(-8deg)"><i></i></div></div><div class="modal-kicker">${escapeHtml(product.category)} / ${escapeHtml(product.short_tag || "SMART GLASSES")}</div><h2 id="detail-title">${escapeHtml(product.name)}</h2><p>${escapeHtml(product.short_description)}</p><div class="detail-info-grid"><div><span>参考价格</span><strong>${money(product.display_price, product.currency)}</strong></div><div><span>供货商家</span><strong>${escapeHtml(product.merchant_name)}</strong></div><div><span>核心功能</span><strong>${escapeHtml((product.features || []).join(" · "))}</strong></div><div><span>适用场景</span><strong>${escapeHtml((product.use_cases || []).join(" · "))}</strong></div><div><span>售后摘要</span><strong>${escapeHtml(product.warranty_summary)}</strong></div><div><span>库存状态</span><strong>${escapeHtml(product.stock_label || "需商家确认")}</strong></div></div><p class="source-note">最终价格、库存和交付时间以商家确认结果为准。当前商品资料来源：${escapeHtml(product.source_note || "平台整理")}</p><div class="detail-cta"><button class="button button-accent" data-detail-lead>提交购买需求 <span>↗</span></button><button class="button button-ghost" data-close-modal>稍后再看</button></div>`;
  $("#detail-modal").hidden = false;
  $("[data-detail-lead]").addEventListener("click", () => { closeModals(); openLead(productId); });
  bindCloseButtons();
}

function openLead(productId = "") {
  $("#lead-product-id").value = productId;
  const product = state.products.find((item) => item.product_id === productId);
  const title = product ? `告诉我们你对「${product.name}」的需求` : "告诉我们你的购买需求";
  $("#lead-title").textContent = title;
  const submitButton = $("#lead-form button[type=submit]");
  submitButton.disabled = state.dataSource !== "cloud";
  $("#form-status").textContent = state.dataSource === "cloud" ? "" : "云端尚未开放目录与线索权限。现在提交不会保存任何数据。";
  $("#lead-modal").hidden = false;
}

function closeModals() { $$(".modal-backdrop").forEach((modal) => { modal.hidden = true; }); }
function bindCloseButtons() { $$("[data-close-modal]").forEach((button) => button.onclick = closeModals); }

function openEntry() {
  document.querySelector("#entry-modal").hidden = false;
}

async function submitLead(form) {
  const values = Object.fromEntries(new FormData(form).entries());
  values.quantity = Number(values.quantity || 1);
  values.created_at = new Date().toISOString();
  values.status = "new";
  const config = cloudConfig();
  const client = cloudClient();
  if (client) {
    const { error } = await client.from(config.leadTable || "leads").insert({
      product_id: values.product_id || null,
      name: values.name,
      contact_value: values.contact_value,
      quantity: values.quantity,
      use_case: values.use_case,
      budget_range: values.budget_range || null,
      region: values.region,
      notes: values.notes || null,
      consent_status: "granted",
      status: "new",
      created_at: values.created_at
    });
    if (error) throw error;
    return "已收到你的需求，线索已经写入云端。平台会在 1 个工作日内完成初步匹配。";
  }
  const leads = JSON.parse(localStorage.getItem("smartlink_leads") || "[]");
  leads.push({ lead_id: `L-${Date.now()}`, ...values, storage: "local_demo" });
  localStorage.setItem("smartlink_leads", JSON.stringify(leads));
  return "需求已记录在当前演示环境。配置云端数据库后，线索会直接写入云端。";
}

function init() {
  $("#search-input").addEventListener("input", (event) => { state.search = event.target.value; renderProducts(); });
  $("#sort-select").addEventListener("change", (event) => { state.sort = event.target.value; renderProducts(); });
  $$(`[data-open-lead]`).forEach((button) => button.addEventListener("click", () => openLead()));
  $$(`[data-open-entry]`).forEach((button) => button.addEventListener("click", openEntry));
  $("[data-entry-catalog]").addEventListener("click", () => { closeModals(); $("#catalog").scrollIntoView({ behavior: "smooth" }); });
  bindCloseButtons();
  $$(".modal-backdrop").forEach((modal) => modal.addEventListener("click", (event) => { if (event.target === modal) closeModals(); }));
  $("#lead-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = event.currentTarget.querySelector("button[type=submit]");
    submitButton.disabled = true;
    $("#form-status").textContent = "正在提交…";
    try {
      $("#form-status").textContent = await submitLead(event.currentTarget);
      event.currentTarget.reset();
    } catch (error) {
      $("#form-status").textContent = "提交没有完成，请稍后重试或直接联系我们。";
      console.error(error);
    } finally { submitButton.disabled = false; }
  });
  loadData().catch((error) => { console.error(error); $("#product-grid").innerHTML = `<div class="empty-state">商品目录加载失败，请刷新页面重试。</div>`; });
}

init();

