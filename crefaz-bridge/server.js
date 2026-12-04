require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { spawn } = require("child_process");

const PORT = Number(process.env.PORT || 8787);
const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "";
const ALLOWED_ROLES = new Set(["admin", "agente", "financeiro", "supervisao"]);
const AUDIT = path.join(__dirname, "audit.jsonl");
const CREDENTIALS_FILE = path.join(__dirname, "crefaz.credentials.dpapi");
const PROFILE_DIR = path.join(__dirname, "crefaz-browser-profile");

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error("Configure SUPABASE_URL e SUPABASE_ANON_KEY no arquivo .env.");
  process.exit(1);
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  const origin = req.headers.origin || "";
  if (origin === "https://bahiacred-emprestimos.github.io") {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  next();
});

let browser, context, page, actionQueue = Promise.resolve();
const audit = (entry) => {
  try { fs.appendFileSync(AUDIT, JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n"); } catch (_) {}
};

function protectWithWindowsDPAPI(action, input) {
  return new Promise((resolve, reject) => {
    const encryptScript = "$ErrorActionPreference='Stop'; $plain=[Console]::In.ReadToEnd(); $secure=ConvertTo-SecureString -String $plain -AsPlainText -Force; [Console]::Out.Write((ConvertFrom-SecureString -SecureString $secure))";
    const decryptScript = "$ErrorActionPreference='Stop'; $blob=[Console]::In.ReadToEnd(); $secure=ConvertTo-SecureString -String $blob; $ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure); try { [Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }";
    const ps = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", action === "encrypt" ? encryptScript : decryptScript], { windowsHide: true });
    let stdout = "", stderr = "";
    ps.stdout.setEncoding("utf8");
    ps.stderr.setEncoding("utf8");
    ps.stdout.on("data", chunk => { stdout += chunk; });
    ps.stderr.on("data", chunk => { stderr += chunk; });
    ps.on("error", reject);
    ps.on("close", code => {
      if (code !== 0 || !stdout.trim()) return reject(new Error("A proteção de credenciais do Windows falhou. " + stderr.trim()));
      resolve(stdout.trim());
    });
    ps.stdin.end(input, "utf8");
  });
}

async function saveCrefazCredentials(username, password) {
  const encrypted = await protectWithWindowsDPAPI("encrypt", JSON.stringify({ username, password }));
  fs.writeFileSync(CREDENTIALS_FILE, encrypted, { encoding: "utf8", mode: 0o600 });
}

async function loadCrefazCredentials() {
  if (!fs.existsSync(CREDENTIALS_FILE)) return null;
  const encrypted = fs.readFileSync(CREDENTIALS_FILE, "utf8").trim();
  if (!encrypted) return null;
  const plain = await protectWithWindowsDPAPI("decrypt", encrypted);
  const data = JSON.parse(plain);
  if (!data.username || !data.password) return null;
  return { username: String(data.username), password: String(data.password) };
}


async function auth(req, res, next) {
  try {
    const h = req.headers.authorization || "";
    if (!h.startsWith("Bearer ")) return res.status(401).json({ error: "Entre novamente na BahiaCred." });
    const token = h.slice(7);
    const u = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
    });
    if (!u.ok) return res.status(401).json({ error: "Sessão BahiaCred inválida ou expirada." });
    const user = await u.json();
    const p = await fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) + "&select=nome,funcao,ativo", {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
    });
    if (!p.ok) return res.status(403).json({ error: "Não foi possível validar o perfil." });
    const rows = await p.json();
    const profile = rows && rows[0];
    if (!profile || profile.ativo !== true || !ALLOWED_ROLES.has(profile.funcao)) {
      return res.status(403).json({ error: "Seu perfil não está autorizado a usar o módulo Crefaz." });
    }
    req.operator = { id: user.id, name: String(profile.nome || user.email || "Usuário BahiaCred"), role: profile.funcao };
    next();
  } catch (e) {
    res.status(503).json({ error: "Falha ao validar acesso BahiaCred." });
  }
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "BahiaCred Crefaz Bridge" }));
app.use("/api", auth);
app.post("/api/credentials", async (req, res) => {
  if (req.operator.role !== "admin") return res.status(403).json({ error: "Somente o administrador pode salvar o acesso Crefaz." });
  const username = String((req.body || {}).username || "").trim();
  const password = String((req.body || {}).password || "");
  if (!username || !password || username.length > 250 || password.length > 500) return res.status(400).json({ error: "Informe usuário e senha Crefaz válidos." });
  try {
    await saveCrefazCredentials(username, password);
    audit({ operator: req.operator.id, operatorName: req.operator.name, role: req.operator.role, action: "credentials_saved" });
    return res.json({ ok: true, message: "Acesso Crefaz salvo com proteção do Windows neste computador. Agora você pode entrar na sessão." });
  } catch (e) {
    return res.status(500).json({ error: "Não foi possível salvar o acesso protegido. " + e.message });
  }
});
app.post("/api/login", async (req, res) => {
  if (req.operator.role !== "admin") return res.status(403).json({ error: "Somente o administrador pode configurar o acesso Crefaz." });
  const username = String((req.body || {}).username || "").trim();
  const password = String((req.body || {}).password || "");
  if (!username || !password || username.length > 250 || password.length > 500) return res.status(400).json({ error: "Informe usuário e senha válidos." });
  if (!page || page.isClosed()) return res.status(503).json({ error: "Navegador central indisponível." });
  try { await saveCrefazCredentials(username, password); }
  catch (e) { return res.status(500).json({ error: "Não foi possível salvar o acesso protegido neste computador. " + e.message }); }
  const task = actionQueue.then(async () => {
    const userField = page.locator('input:not([type="password"]):visible').first();
    const passField = page.locator('input[type="password"]:visible').first();
    if (!(await userField.count()) || !(await passField.count())) {
      throw new Error("Não identifiquei os campos de login do Crefaz. Use a tela compartilhada para concluir manualmente.");
    }
    await userField.fill(username);
    await passField.fill(password);
    const submit = page.locator('button[type="submit"]:visible, input[type="submit"]:visible').first();
    if (await submit.count()) await submit.click();
    else await passField.press("Enter");
    await page.waitForTimeout(1800);
    const stillPassword = await page.locator('input[type="password"]:visible').count();
    audit({ operator: req.operator.id, operatorName: req.operator.name, role: req.operator.role, action: "login_attempt" });
    return stillPassword
      ? { status: 202, body: { ok: true, message: "Dados enviados. Confira a tela; pode haver CAPTCHA, validação ou etapa adicional." } }
      : { status: 200, body: { ok: true, message: "Etapa de login enviada. Confira a tela compartilhada antes de operar." } };
  });
  actionQueue = task.then(() => {}, () => {});
  try {
    const result = await task;
    return res.status(result.status).json(result.body);
  } catch (e) {
    return res.status(422).json({ error: e.message || "Não foi possível preencher o formulário Crefaz. Conclua o login pela tela compartilhada." });
  }
});


app.get("/api/status", async (req, res) => {
  if (!page || page.isClosed()) return res.status(503).json({ error: "Navegador central ainda está iniciando." });
  let title = "", url = "";
  try { title = await page.title(); url = page.url(); } catch (_) {}
  res.json({ ok: true, title, url, operator: req.operator.role, operatorName: req.operator.name, sharedSession: true });
});

app.get("/api/screen", async (_req, res) => {
  try {
    if (!page || page.isClosed()) return res.status(503).end();
    const png = await page.screenshot({ type: "png", animations: "disabled", timeout: 10000 });
    res.type("png").send(png);
  } catch (_) { res.status(503).end(); }
});

app.post("/api/action", async (req, res) => {
  const { type } = req.body || {};
  const allowed = new Set(["click", "type", "press", "scroll"]);
  if (!allowed.has(type)) return res.status(400).json({ error: "Ação não permitida." });
  if (!page || page.isClosed()) return res.status(503).json({ error: "Navegador central indisponível." });

  const task = actionQueue.then(async () => {
    if (type === "click") {
      const x = Number(req.body.x), y = Number(req.body.y);
      if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || y < 0 || x > 1 || y > 1) throw new Error("Clique inválido.");
      const vp = page.viewportSize();
      await page.mouse.click(Math.round(x * vp.width), Math.round(y * vp.height));
    } else if (type === "type") {
      const value = String(req.body.value || "");
      if (!value || value.length > 2000) throw new Error("Texto vazio ou muito longo.");
      await page.keyboard.insertText(value);
    } else if (type === "press") {
      const key = String(req.body.key || "");
      const keys = new Set(["Enter", "Tab", "Escape", "Backspace", "Delete", "ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Control+A", "Home", "End"]);
      if (!keys.has(key)) throw new Error("Tecla não permitida.");
      await page.keyboard.press(key);
    } else if (type === "scroll") {
      const dy = Math.max(-700, Math.min(700, Number(req.body.dy) || 0));
      await page.mouse.wheel(0, dy);
    }
    audit({ operator: req.operator.id, operatorName: req.operator.name, role: req.operator.role, action: type });
    await page.waitForTimeout(180);
    res.json({ ok: true, operatorName: req.operator.name });
  });
  actionQueue = task.catch(() => {});
  try { await task; } catch (e) { res.status(400).json({ error: e.message || "Não foi possível executar a ação." }); }
});

app.get("/", (_req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.use("/static", express.static(path.join(__dirname, "static"), { etag: false, maxAge: 0 }));

(async () => {
  try {
    context = await chromium.launchPersistentContext(PROFILE_DIR, { headless: true, args: ["--disable-dev-shm-usage"], viewport: { width: 1365, height: 900 }, acceptDownloads: false });
    browser = context.browser();
    page = context.pages()[0] || await context.newPage();
    await page.goto("https://crefazon.com.br/login", { waitUntil: "domcontentloaded", timeout: 60000 });
    app.listen(PORT, "127.0.0.1", () => console.log("BahiaCred Crefaz Bridge em http://127.0.0.1:" + PORT));
    setTimeout(async () => {
      try {
        const saved = await loadCrefazCredentials();
        if (!saved) {
          audit({ action: "automatic_login_attempt", result: "no_saved_credentials" });
          return;
        }
        // O portal pode montar o formulário depois do DOMContentLoaded.
        // Aguarda até 45 segundos pelos campos, sem registrar usuário ou senha.
        const deadline = Date.now() + 45000;
        let userField, passField;
        while (Date.now() < deadline && page && !page.isClosed()) {
          userField = page.locator('input:not([type="password"]):visible').first();
          passField = page.locator('input[type="password"]:visible').first();
          if (await userField.count() && await passField.count()) break;
          await page.waitForTimeout(1000);
        }
        if (!page || page.isClosed() || !(await userField.count()) || !(await passField.count())) {
          audit({ action: "automatic_login_attempt", result: "login_fields_not_found" });
          console.warn("Credenciais protegidas encontradas, mas os campos de login Crefaz não apareceram em 45 segundos.");
          return;
        }
        await userField.fill(saved.username);
        await passField.fill(saved.password);
        const submit = page.locator('button[type="submit"]:visible, input[type="submit"]:visible').first();
        if (await submit.count()) await submit.click(); else await passField.press("Enter");
        await page.waitForTimeout(1800);
        audit({ action: "automatic_login_attempt", result: "submitted" });
        console.log("Credenciais Crefaz recuperadas e enviadas. Se houver CAPTCHA ou validação adicional, conclua na tela compartilhada.");
      } catch (e) {
        audit({ action: "automatic_login_attempt", result: "error", detail: String(e.message || e).slice(0, 180) });
        console.error("Não foi possível recuperar automaticamente o login Crefaz:", e.message);
      }
    }, 1500);
  } catch (e) {
    console.error("Não foi possível iniciar o navegador central:", e.message);
    process.exit(1);
  }
})();

async function shutdown() {
  try { if (context) await context.close(); else if (browser) await browser.close(); } catch (_) {}
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
