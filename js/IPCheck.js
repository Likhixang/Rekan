// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Native Reka panel; source and IP identity semantics retained from Egerny.
// Reka native transport. Millisecond deadlines are enforced locally because
// the public reka.fetch reference does not specify its timeout unit.
async function nativeHTTP(method, url, options = {}, policy = "") {
  const headers = options.headers?.toObject
    ? options.headers.toObject() : { ...(options.headers || {}) };
  if (options.credentials === "omit") headers.Cookie = "";
  const request = { method: method.toUpperCase(), headers };
  if (policy) request.policy = policy;
  if (options.redirect) request.redirect = options.redirect;
  if (options.insecureTls !== undefined) request.insecure = options.insecureTls;
  if (options.body !== undefined) {
    const body = options.body;
    if (Array.isArray(body) || Object.prototype.toString.call(body) === "[object Object]") {
      request.json = body;
    } else request.body = body;
  }
  const task = (async () => {
    const response = await reka.fetch(url, request);
    const body = await response.text();
    return {
      status: response.status, headers: response.headers,
      text: async () => body, json: async () => JSON.parse(body),
    };
  })();
  const timeout = Number(options.timeout);
  if (!(timeout > 0)) return task;
  let timer;
  try {
    return await Promise.race([
      task,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Request timeout after ${timeout} ms`)), timeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}


const SOURCE_IDS = ["ipbot", "ipok"];
const SOURCE_NAMES = { ipbot: "ipbot.net", ipok: "ipok.io" };
const REPORT_TIMEOUT = 9000;

function selectSources(settings = {}) {
  const keys = { ipbot: "SHOW_IPBOT", ipok: "SHOW_IPOK" };
  // 两个独立开关默认开启，仅 false 关闭对应来源。
  return SOURCE_IDS.filter(id => String(settings[keys[id]] ?? "").trim().toLowerCase() !== "false");
}
function numScore(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
}
// Canonical identity accepts equivalent IPv6 spellings, not malformed / missing IPs.
function ipKey(raw) {
  const ip = String(raw || "").toLowerCase();
  function v4(s) {
    const p = s.split(".");
    return p.length === 4 && p.every(v => /^\d{1,3}$/.test(v) && Number(v) <= 255) ? p.map(Number) : null;
  }
  if (!ip.includes(":")) { const p = v4(ip); return p ? p.join(".") : ""; }
  let value = ip;
  if (value.includes(".")) {
    const last = value.lastIndexOf(":");
    const tail = v4(value.slice(last + 1));
    if (!tail) return "";
    value = value.slice(0, last + 1) + ((tail[0] << 8) | tail[1]).toString(16) + ":" + ((tail[2] << 8) | tail[3]).toString(16);
  }
  if (!/^[0-9a-f:]+$/.test(value) || value.split("::").length > 2) return "";
  const halves = value.split("::");
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length > 1 && halves[1] ? halves[1].split(":") : [];
  if (![...left, ...right].every(v => /^[0-9a-f]{1,4}$/.test(v))) return "";
  const missing = 8 - left.length - right.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return "";
  return [...left, ...Array(missing).fill("0"), ...right].map(v => parseInt(v, 16).toString(16)).join(":");
}
function maskIP(ip) {
  if (!ip) return "";
  if (ip.includes(":")) return ipKey(ip).split(":").slice(0, 2).join(":") + ":*:*:*:*:*:*";
  return ip.split(".").slice(0, 2).join(".") + ".*.*";
}
function flagEmoji(cc) {
  if (!/^[a-z]{2}$/i.test(cc || "")) return "";
  const code = cc.toUpperCase() === "TW" ? "CN" : cc.toUpperCase();
  return String.fromCodePoint(...code.split("").map(c => 127397 + c.charCodeAt(0)));
}
function tri(value) { return value === true ? "命中" : value === false ? "未命中" : "未知"; }
function networkType(kind) {
  return ({ hosting: "机房 IP", datacenter: "机房 IP", residential: "住宅 IP", mobile: "移动网络", business: "企业网络", isp: "ISP 网络" })[kind] || kind || "类型未知";
}
function normalize(id, d) {
  const result = { id, name: SOURCE_NAMES[id], ok: true, ip: d.ip, score: null, countryCode: "", country: "", city: "", asn: "", org: "", rows: [] };
  const add = (label, value) => result.rows.push({ label, value: String(value == null || value === "" ? "未知" : value) });
  if (id === "ipok") {
    const geo = d.geo || {};
    result.ip = geo.ip;
    // IPOK 返回风险分；仅在明确可用时转换为越高越好的纯净度。
    const risk = (typeof d.risk === "number" || typeof d.risk === "string" && d.risk.trim()) ? Number(d.risk) : NaN;
    result.score = d.riskAssessment && d.riskAssessment.scoreAvailable === true && Number.isFinite(risk) && risk >= 0 && risk <= 100 ? numScore(100 - risk) : null;
    result.countryCode = geo.countryCode || ""; result.country = geo.country || "";
    result.city = geo.city || geo.region || ""; result.asn = geo.asn; result.org = geo.asName || geo.isp || "";
    add("网络类型", networkType(d.ipType || d.usageType));
    add("原生性", ({ native: "原生", broadcast: "广播", unknown: "未知" })[d.nativeType] || "未知");
    add("风险参考", d.purityBand && d.purityBand.label);
    add("评估状态", ({ current: "当前", limited: "有限", insufficient: "证据不足" })[d.riskAssessment && d.riskAssessment.status] || "未知");
    add("风险信号", Array.isArray(d.signals) && d.signals.length ? d.signals.join(" / ") : "未知");
    const lists = d.blocklist;
    add("DNSBL", lists && Array.isArray(lists.listed) && lists.checked > 0 ? lists.listed.length + "/" + lists.checked + " 命中" : "未知");
  } else {
    result.score = numScore(d.score);
    // API country is a name, never an ISO2 flag code.
    result.country = d.country || ""; result.city = d.city || d.region || ""; result.asn = d.asn; result.org = d.isp || "";
    const f = d.flags || {};
    add("网络类型", f.residential === true ? "住宅 IP" : f.mobile === true ? "移动网络" : f.datacenter === true ? "机房 IP" : "类型未知");
    add("健康状态", ({ good: "良好", moderate: "一般", poor: "较差", unknown: "未知" })[d.status] || "未知");
    for (const [key, label] of [["proxy", "代理"], ["vpn", "VPN"], ["tor", "Tor"], ["abuser", "滥用"], ["crawler", "爬虫"]]) add(label, tri(f[key]));
  }
  result.asn = result.asn ? "AS" + String(result.asn).replace(/^AS/i, "") : "AS --";
  return result;
}
function reportURL(id, ip) {
  if (id === "ipok") return "https://ipok.io/api/ip" + (ip ? "?ip=" + encodeURIComponent(ip) : "");
  return "https://api.ipbot.net/api/ip/health" + (ip ? "?ip=" + encodeURIComponent(ip) : "");
}
async function readReport(get, id, ip) {
  const headers = { accept: "application/json" };
  const r = await get(reportURL(id, ip), REPORT_TIMEOUT, headers);
  let d;
  try { d = JSON.parse(r.body); } catch (e) { throw new Error("JSON 响应无效"); }
  if (!d || typeof d !== "object") throw new Error("JSON 响应无效");
  const reportedIP = id === "ipok" ? d.geo && d.geo.ip : d.ip;
  if (!ipKey(reportedIP)) throw new Error("响应缺少有效 IP");
  if (ip && ipKey(reportedIP) !== ipKey(ip)) throw new Error("返回 IP 不一致");
  return normalize(id, d);
}
async function collect(get, selected, markIP) {
  let ip = "";
  const seeded = {};
  // Only selected sites are contacted. First successful self report sets the common target.
  // Failed seed is kept as a visible failure; no retries (max 2 x 9s).
  for (const id of selected) {
    try { seeded[id] = await readReport(get, id, ""); ip = seeded[id].ip; break; }
    catch (e) { seeded[id] = failed(id, e); }
  }
  const sources = await Promise.all(selected.map(async id => {
    if (seeded[id]) return seeded[id];
    if (!ip) return failed(id, new Error("出口 IP 不可用"));
    try { return await readReport(get, id, ip); }
    catch (e) { return failed(id, e); }
  }));
  const usable = sources.filter(s => s.ok);
  const scores = usable.map(s => s.score).filter(s => s !== null);
  const overall = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const geo = usable.find(s => s.countryCode || s.country || s.city);
  const net = usable.find(s => s.org || s.asn !== "AS --");
  return { sources, overall, scoreCount: scores.length, displayIP: ip ? markIP ? maskIP(ip) : ip : "未知 IP",
    ipv6: ip.includes(":"), location: geo ? [flagEmoji(geo.countryCode), geo.city, geo.country || geo.countryCode].filter(Boolean).join(" ") : "未知位置",
    network: net ? [net.asn, net.org].filter(Boolean).join(" · ") : "未知网络",
    state: !sources.length ? "未启用数据源" : !usable.length ? "所有数据源不可用" : usable.length !== sources.length ? "部分数据源不可用" : "响应正常",
    note: "口径不同，仅供参考" };
}
function failed(id, e) { return { id, name: SOURCE_NAMES[id], ok: false, score: null, error: e.message || "请求失败", rows: [] }; }

function panelText(value, style = "body", color = "primary") {
  return { type: "text", text: String(value ?? ""), style, color, lines: 3 };
}
function panelRow(label, value, color = "primary") {
  return { type: "hstack", spacing: 8, children: [
    panelText(label, "caption", "secondary"), { type: "spacer" },
    { ...panelText(value, "body", color), monospacedDigits: true },
  ] };
}
function readableTime(value) {
  return value ? new Date(value).toLocaleString() : "尚无成功更新";
}

function ipReport(data, selected) {
  const lines = [data.displayIP, data.location, data.network, data.state, data.note];
  if (data.overall !== null) lines.push(`参考均分 ${data.overall}（${data.scoreCount} 个来源）`);
  for (const source of data.sources) {
    lines.push("", source.name);
    if (!source.ok) { lines.push(source.error); continue; }
    lines.push(source.score === null ? "无评分" : `评分：${source.score}`);
    source.rows.forEach(row => lines.push(`${row.label}：${row.value}`));
  }
  const children = [{ type: "hstack", spacing: 10, children: [
    { type: "icon", symbol: "checkmark.shield.fill", color: "tide", size: 24 },
    { type: "vstack", spacing: 3, children: [panelText(data.displayIP, "headline"), panelText(data.location, "caption", "secondary")] },
  ] }, panelText(data.network, "caption", "secondary")];
  if (data.overall !== null) children.push({ type: "hstack", spacing: 14, children: [
    { type: "gauge", style: "ring", value: data.overall / 100, label: String(data.overall), subtitle: "参考均分", tone: data.overall >= 80 ? "good" : data.overall >= 50 ? "warn" : "bad", size: 64 },
    { type: "vstack", spacing: 4, children: [panelText(data.state, "body"), panelText(`${data.scoreCount} 个有评分来源 · ${data.note}`, "caption", "secondary")] },
  ] });
  else children.push(panelText(data.state + " · 无可用评分", "body", "secondary"));
  for (const source of data.sources) {
    const rows = [{ type: "hstack", spacing: 8, children: [
      panelText(source.name, "headline"), { type: "spacer" },
      { type: "badge", text: source.ok ? source.score === null ? "无评分" : String(source.score) : "不可用", tone: source.ok ? "tide" : "warn" },
    ] }];
    if (!source.ok) rows.push(panelText(source.error, "caption", "warn"));
    else source.rows.slice(0, 5).forEach(row => rows.push(panelRow(row.label, row.value)));
    if (source.rows.length > 5) rows.push(panelText("更多检测项见详情", "caption", "secondary"));
    children.push({ type: "vstack", spacing: 6, padding: 10, cornerRadius: 12, background: "well", children: rows });
  }
  children.push(panelText(data.note, "caption", "secondary"));
  return { title: "IPCheck", icon: "checkmark.shield.fill", tone: data.sources.some(source => !source.ok) ? "warn" : "neutral",
    content: lines.join("\n"), view: { type: "vstack", spacing: 10, children },
    url: selected.includes("ipok") ? "https://ipok.io" : "https://ipbot.net" };
}
export default async function (ctx) {
  const selected = selectSources(ctx.args || {});
  const mark = String(ctx.args?.MarkIP ?? "false").toLowerCase() === "true";
  try {
    const data = await collect(async (url, timeout, headers) => {
      const response = await nativeHTTP("get", url, { timeout, headers }, ctx.args?.Proxy || "direct");
      if (response.status !== 200) throw new Error("HTTP " + response.status);
      return { body: await response.text() };
    }, selected, mark);
    return ipReport(data, selected);
  } catch (error) {
    return { title: "IPCheck", icon: "checkmark.shield.fill", tone: "error",
      content: String(error?.message || error),
      view: { type: "vstack", spacing: 8, children: [panelText("检测暂不可用", "headline"), panelText(error?.message || error, "body", "bad")] } };
  }
}
