import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, Upload, X } from "lucide-react";
import ReactCountryFlag from "react-country-flag";

const CURRENT_YEAR = new Date().getFullYear();
const NOW_FALLBACK = CURRENT_YEAR;
const MIN_YEAR = -4000;
const MAX_YEAR = CURRENT_YEAR + 25;
const BAR_HEIGHT = 28;
const LANE_GAP = 10;
const COUNTRY_PADDING_Y = 20;
const DEFAULT_MANIFEST = "/data/manifest.json";

const UI_TEXT = {
  zh: {
    pageTitle: "世界历史平行时空",
    sectionSub: "在同一条全球时间线上并排查看不同国家、文明圈与帝国体系。点击卡片快速跳转，点击时期打开详情。",
    globalView: "🌍 全球视野",
    parallelView: "🧭 并行比较",
    explorer: "🔍 交互探索",
    loading: "正在加载时间轴数据…",
    loadFail: "数据读取失败",
    loadedFrom: "数据源",
    clickJump: "点击跳转到时间轴",
    noTimeline: "暂未接入时间轴",
    timelineNode: "时间节点",
    country: "国家 / 地区",
    period: "时期",
    start: "起始",
    end: "终止",
    lane: "并行子轨道",
    duration: "存续时间",
    capital: "都城 / 首都",
    notes: "说明",
    ongoing: "持续中",
    yearZero: "公元元年",
    present: "至今",
    searchPlaceholder: "搜索国家、文明圈或帝国…",
    allGroups: "全部分组",
    visibleCount: "当前显示",
    ribbons: "条时间带",
    groupFilter: "分组筛选",
    supportProject: "支持项目",
    scanToSupport: "扫描二维码支持",
    paymentQr: "支付二维码",
    qrPlaceholder: "把你的二维码图片放这里",
    qrHelper: "你可以在这里替换为支付宝、微信、PayPal 或 Stripe 二维码。",
    qrNote: "当前为占位版本，后续可替换为真实二维码或多个支付方式。",
  },
  en: {
    pageTitle: "Global History Parallel Timeline Ribbons",
    sectionSub: "Compare countries, civilizational regions, and imperial systems on one shared global time axis. Use the cards to jump, and click any period for details.",
    globalView: "🌍 Global View",
    parallelView: "🧭 Parallel Comparison",
    explorer: "🔍 Interactive Exploration",
    loading: "Loading timeline data…",
    loadFail: "Failed to load timeline data",
    loadedFrom: "Source",
    clickJump: "Jump to timeline",
    noTimeline: "Timeline not connected yet",
    timelineNode: "Timeline Node",
    country: "Country / Region",
    period: "Period",
    start: "Start",
    end: "End",
    lane: "Lane",
    duration: "Duration",
    capital: "Capital",
    notes: "Notes",
    ongoing: "Ongoing",
    yearZero: "Year 0",
    present: "Present",
    searchPlaceholder: "Search countries, regions, or empires…",
    allGroups: "All groups",
    visibleCount: "Showing",
    ribbons: "ribbons",
    groupFilter: "Group filter",
    supportProject: "Support the Project",
    scanToSupport: "Scan to support",
    paymentQr: "Payment QR Code",
    qrPlaceholder: "Put your QR code image here",
    qrHelper: "Replace this box with an Alipay, WeChat Pay, PayPal, or Stripe QR image.",
    qrNote: "This is a placeholder for now. Later you can replace it with real payment options.",
  },
};

const COUNTRY_FLAGS = {
  cn: ["CN"],
  jp: ["JP"],
  kr: ["KR"],
  in: ["IN"],
  uk: ["GB"],
  fr: ["FR"],
  de: ["DE"],
  it: ["IT"],
  gr: ["GR"],
  at: ["AT"],
  es: ["ES"],
  pt: ["PT"],
  ru: ["RU"],
  us: ["US"],
  ca: ["CA"],
  mx: ["MX"],
  br: ["BR"],
  eg: ["EG"],
  au: ["AU"],
  nz: ["NZ"],
  ir: ["IR"],
  tr: ["TR"],

  central_asia: ["KZ", "UZ", "KG"],
  mesopotamia: ["IQ", "SY"],
  arabia: ["SA", "YE", "OM"],
  mesoamerica: ["MX", "GT"],
  andes: ["PE", "BO", "EC"],
  ottoman: ["TR", "GR"],
  persia: ["IR", "AF"],
};

const FLAG_LABELS = {
  CN: "China",
  JP: "Japan",
  KR: "Korea",
  IN: "India",
  GB: "United Kingdom",
  FR: "France",
  DE: "Germany",
  IT: "Italy",
  GR: "Greece",
  AT: "Austria",
  ES: "Spain",
  PT: "Portugal",
  RU: "Russia",
  US: "United States",
  CA: "Canada",
  MX: "Mexico",
  BR: "Brazil",
  EG: "Egypt",
  AU: "Australia",
  NZ: "New Zealand",
  IR: "Iran",
  TR: "Turkey",
  KZ: "Kazakhstan",
  UZ: "Uzbekistan",
  KG: "Kyrgyzstan",
  IQ: "Iraq",
  SY: "Syria",
  SA: "Saudi Arabia",
  YE: "Yemen",
  OM: "Oman",
  GT: "Guatemala",
  PE: "Peru",
  BO: "Bolivia",
  EC: "Ecuador",
  AF: "Afghanistan",
};

function getCountryFlagCodes(country) {
  return COUNTRY_FLAGS[country.key] || [];
}

function getFlagTitle(code, lang) {
  const en = FLAG_LABELS[code] || code;
  if (lang === "zh") {
    return `现代对应国家：${en}`;
  }
  return `Modern reference: ${en}`;
}

function normalizeKey(value) {
  return String(value ?? "")
    .trim()
    .replace(/-/g, "_")
    .toLowerCase();
}

function parseNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : null;
}

function parseBool(value) {
  if (typeof value === "boolean") return value;
  const v = String(value ?? "").trim().toLowerCase();
  return ["true", "1", "yes", "y"].includes(v);
}

function yearText(year, lang) {
  if (year === NOW_FALLBACK) return lang === "zh" ? "至今" : "Present";
  if (year === 0) return lang === "zh" ? "公元元年" : "Year 0";
  if (year < 0) return lang === "zh" ? `前${Math.abs(year)}` : `${Math.abs(year)} BCE`;
  return `${year}`;
}

function toX(year) {
  return ((year - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100;
}

function toW(start, end) {
  return ((end - start) / (MAX_YEAR - MIN_YEAR)) * 100;
}

const TICKS = Array.from({ length: Math.floor((MAX_YEAR - MIN_YEAR) / 100) + 1 }, (_, i) => MIN_YEAR + i * 100);

function parseCSV(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) return [];

  const splitCSVLine = (line) => {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      const next = line[i + 1];
      if (char === '"') {
        if (inQuotes && next === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  };

  const headers = splitCSVLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = splitCSVLine(line);
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? "";
    });
    return row;
  });
}

function mapTimelineRow(row) {
  return {
    id: row.id?.trim() || "",
    groupKey: normalizeKey(row.group_key),
    countryKey: normalizeKey(row.country_key),
    countryNameZh: row.country_name_zh?.trim() || "",
    countryNameEn: row.country_name_en?.trim() || "",
    periodNameZh: row.period_name_zh?.trim() || "",
    periodNameEn: row.period_name_en?.trim() || row.period_name_zh?.trim() || "",
    start: parseNumber(row.start_year),
    end: parseNumber(row.end_year) ?? NOW_FALLBACK,
    area: parseNumber(row.area_10k_km2),
    years: parseNumber(row.duration_years),
    type: row.type?.trim() || "main",
    parentId: row.parent_id?.trim() || "",
    notesZh: row.notes_zh?.trim() || "",
    notesEn: row.notes_en?.trim() || "",
    capitalZh: row.capital_zh?.trim() || "",
    capitalEn: row.capital_en?.trim() || "",
    color: row.color?.trim() || "",
    sortOrder: parseNumber(row.sort_order) ?? 9999,
    isOngoing: parseBool(row.is_ongoing),
  };
}

function buildPackedRows(rows) {
  const sorted = [...rows]
    .filter((row) => row.periodNameZh && typeof row.start === "number")
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      if (a.start !== b.start) return a.start - b.start;
      if ((b.end ?? NOW_FALLBACK) !== (a.end ?? NOW_FALLBACK)) return (b.end ?? NOW_FALLBACK) - (a.end ?? NOW_FALLBACK);
      return a.periodNameZh.localeCompare(b.periodNameZh, "zh-Hans-CN");
    });

  const laneEnds = [];
  const packed = sorted.map((row) => {
    const end = row.end ?? NOW_FALLBACK;
    let lane = 0;
    while (lane < laneEnds.length && row.start < laneEnds[lane]) lane += 1;
    laneEnds[lane] = end;
    return { ...row, lane };
  });

  return { rows: packed, laneCount: laneEnds.length || 1 };
}

async function loadTimelineFile(file) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`Failed to load ${file}`);
  if (file.toLowerCase().endsWith(".json")) {
    const json = await response.json();
    if (!Array.isArray(json)) throw new Error(`Expected array JSON from ${file}`);
    return json.map((row) => (row.start !== undefined ? row : mapTimelineRow(row)));
  }
  const text = await response.text();
  return parseCSV(text).map(mapTimelineRow);
}

async function loadManifest(path = DEFAULT_MANIFEST) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Manifest not found: ${path}`);
  return response.json();
}

function normalizeGroup(group, index) {
  return {
    key: normalizeKey(group.key),
    labelZh: group.labelZh || group.name_zh || group.nameZh || group.title_zh || group.continentZh || "",
    labelEn: group.labelEn || group.name_en || group.nameEn || group.title_en || group.continentEn || "",
    sortOrder: parseNumber(group.sort_order ?? group.sortOrder) ?? index + 1,
  };
}

function normalizeCountry(country, index) {
  return {
    key: normalizeKey(country.key),
    labelZh: country.labelZh || country.name_zh || country.nameZh || country.country_name_zh || country.countryNameZh || country.short_name_zh || "",
    labelEn: country.labelEn || country.name_en || country.nameEn || country.country_name_en || country.countryNameEn || country.short_name_en || "",
    symbol: country.symbol || "🏛️",
    motifZh: country.motifZh || country.motif_zh || country.motif || "",
    motifEn: country.motifEn || country.motif_en || country.motif || "",
    color: country.color || "#64748b",
    groupKey: normalizeKey(country.groupKey || country.group_key),
    sortOrder: parseNumber(country.sort_order ?? country.sortOrder) ?? index + 1,
    file: country.file || country.path || "",
    visible: country.visible !== false,
    featured: country.featured !== false,
  };
}

function normalizeCardItem(item, itemIndex, countriesByKey) {
  if (typeof item === "string") {
    const key = normalizeKey(item);
    const linked = countriesByKey.get(key);
    return {
      key,
      labelZh: linked?.labelZh || key,
      labelEn: linked?.labelEn || key,
      motifZh: linked?.motifZh || "",
      motifEn: linked?.motifEn || "",
      symbol: linked?.symbol || "🏛️",
      sortOrder: itemIndex + 1,
    };
  }

  const key = normalizeKey(item.key || item.countryKey || item.country_key);
  const linked = countriesByKey.get(key);
  return {
    key,
    labelZh: item.labelZh || item.name_zh || item.title_zh || linked?.labelZh || key,
    labelEn: item.labelEn || item.name_en || item.title_en || linked?.labelEn || key,
    motifZh: item.motifZh || item.motif_zh || item.motif || linked?.motifZh || "",
    motifEn: item.motifEn || item.motif_en || item.motif || linked?.motifEn || "",
    symbol: item.symbol || linked?.symbol || "🏛️",
    sortOrder: parseNumber(item.sort_order ?? item.sortOrder) ?? itemIndex + 1,
  };
}

function normalizeManifest(raw) {
  const groupsRaw = Array.isArray(raw.groups) ? raw.groups : [];
  const countriesRaw = Array.isArray(raw.countries) ? raw.countries : [];
  const cardGroupsRaw = Array.isArray(raw.cardGroups)
    ? raw.cardGroups
    : Array.isArray(raw.card_groups)
      ? raw.card_groups
      : [];

  const groups = groupsRaw.map(normalizeGroup);
  const countries = countriesRaw.map(normalizeCountry);
  const countriesByKey = new Map(countries.map((c) => [c.key, c]));

  const cardGroups = cardGroupsRaw.map((group, index) => ({
    key: normalizeKey(group.key || group.groupKey || group.group_key),
    labelZh: group.labelZh || group.title_zh || group.name_zh || group.continentZh || "",
    labelEn: group.labelEn || group.title_en || group.name_en || group.continentEn || "",
    groupKey: normalizeKey(group.groupKey || group.group_key || group.key),
    sortOrder: parseNumber(group.sort_order ?? group.sortOrder) ?? index + 1,
    items: Array.isArray(group.items)
      ? group.items.map((item, itemIndex) => normalizeCardItem(item, itemIndex, countriesByKey))
      : [],
  }));

  const ui = {
    showCardGroups:
      raw.ui?.showCardGroups ??
      raw.ui?.show_cardGroups ??
      raw.ui?.show_card_groups ??
      true,
  };

  return { groups, countries, cardGroups, ui };
}

function FancyCard({ title, motif, sub, color, symbol, onClick, clickable }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...styles.fancyCard,
        cursor: clickable ? "pointer" : "default",
        opacity: clickable ? 1 : 0.72,
        border: clickable ? "1px solid rgba(255,255,255,0.08)" : "1px dashed rgba(255,255,255,0.14)",
      }}
    >
      <div style={styles.fancyCardInner}>
        <div style={styles.fancyTextBlock}>
          <div style={styles.fancyTitle}>{title}</div>
          {motif ? <div style={styles.fancyMotif}>{motif}</div> : null}
          <div style={styles.fancySub}>{sub}</div>
        </div>
        <div
          style={{
            ...styles.symbolOrb,
            background: `radial-gradient(circle at 30% 30%, ${color}, rgba(255,255,255,0.08))`,
            boxShadow: `0 0 28px ${color}55`,
          }}
        >
          <span style={styles.symbolText}>{symbol}</span>
        </div>
      </div>
    </button>
  );
}

export default function App() {
  const [active, setActive] = useState(null);
  const [countries, setCountries] = useState([]);
  const [manifest, setManifest] = useState({ groups: [], countries: [], cardGroups: [], ui: { showCardGroups: true } });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lang, setLang] = useState("zh");
  const [donateOpen, setDonateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const sectionRefs = useRef({});
  const t = UI_TEXT[lang];

  useEffect(() => {
    let cancelled = false;

    async function loadAll() {
      try {
        setLoading(true);
        setError("");
        const remoteManifest = await loadManifest(DEFAULT_MANIFEST);
        const normalizedManifest = normalizeManifest(remoteManifest);

        const visibleCountries = normalizedManifest.countries.filter((country) => country.visible !== false && country.file);
        const loadedCountries = await Promise.all(
          visibleCountries.map(async (country) => {
            const parsed = await loadTimelineFile(country.file);
            const packed = buildPackedRows(parsed);
            return {
              ...country,
              rows: packed.rows,
              laneCount: packed.laneCount,
            };
          })
        );

        loadedCountries.sort((a, b) => {
          if (a.groupKey !== b.groupKey) return a.groupKey.localeCompare(b.groupKey);
          return a.sortOrder - b.sortOrder;
        });

        if (!cancelled) {
          setManifest(normalizedManifest);
          setCountries(loadedCountries);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load timeline data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  const countriesByKey = useMemo(() => new Map(countries.map((country) => [country.key, country])), [countries]);

  const groupOptions = useMemo(
    () => [...manifest.groups].sort((a, b) => a.sortOrder - b.sortOrder),
    [manifest.groups]
  );

  const filteredCountries = useMemo(() => {
    const term = search.trim().toLowerCase();
    return countries.filter((country) => {
      const matchesGroup = groupFilter === "all" || country.groupKey === groupFilter;
      const haystack = [country.labelZh, country.labelEn, country.key, country.motifZh, country.motifEn].join(" ").toLowerCase();
      return matchesGroup && (!term || haystack.includes(term));
    });
  }, [countries, groupFilter, search]);

  const visibleCountryKeys = useMemo(() => new Set(filteredCountries.map((country) => country.key)), [filteredCountries]);

  const cardGroups = useMemo(() => {
    const configured = manifest.cardGroups.length
      ? manifest.cardGroups
      : groupOptions.map((group) => ({
          key: group.key,
          labelZh: group.labelZh,
          labelEn: group.labelEn,
          groupKey: group.key,
          sortOrder: group.sortOrder,
          items: manifest.countries.filter((country) => country.groupKey === group.key).map((country) => ({
            key: country.key,
            labelZh: country.labelZh,
            labelEn: country.labelEn,
            motifZh: country.motifZh,
            motifEn: country.motifEn,
            symbol: country.symbol,
            sortOrder: country.sortOrder,
          })),
        }));

    const term = search.trim().toLowerCase();

    return configured
      .filter((group) => groupFilter === "all" || group.groupKey === groupFilter || group.key === groupFilter)
      .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999))
      .map((group) => ({
        ...group,
        items: [...(group.items || [])]
          .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999))
          .filter((item) => {
            const linkedCountry = countriesByKey.get(normalizeKey(item.key));
            if (!term) return true;
            const haystack = [item.labelZh, item.labelEn, item.motifZh, item.motifEn, item.key, linkedCountry?.labelZh, linkedCountry?.labelEn]
              .join(" ")
              .toLowerCase();
            return haystack.includes(term) || visibleCountryKeys.has(normalizeKey(item.key));
          }),
      }))
      .filter((group) => group.items.length > 0);
  }, [countriesByKey, groupFilter, groupOptions, manifest.cardGroups, manifest.countries, search, visibleCountryKeys]);

  function scrollToCountry(targetKey) {
    const el = sectionRefs.current[normalizeKey(targetKey)];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const buildGoogleSearchUrl = (active, lang) => {
    if (!active) return "#";

    const period =
      lang === "zh"
        ? active.periodNameZh || active.periodNameEn || ""
        : active.periodNameEn || active.periodNameZh || "";

    const country =
      lang === "zh"
        ? active.countryZh || active.countryEn || ""
        : active.countryEn || active.countryZh || "";

    // const years = [active.start, active.end].filter(Boolean).join(" ");
    const query = [period, country].filter(Boolean).join(" ");

    return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  };

  const donationMethods = [
    {
      key: "paypal",
      label: "PayPal",
      image: "/donate/paypal.png",
      noteZh: "支持 PayPal 扫码或跳转支付。",
      noteEn: "Support via PayPal QR or linked payment flow.",
    },
    {
      key: "alipay",
      label: "Alipay",
      image: "/donate/alipay.png",
      noteZh: "请使用支付宝扫码支持。",
      noteEn: "Scan with Alipay to support the project.",
    },
    {
      key: "wechatpay",
      label: "WeChat Pay",
      image: "/donate/wechatpay.png",
      noteZh: "请使用微信扫码支持。",
      noteEn: "Scan with WeChat Pay to support the project.",
    },
    {
      key: "more",
      label: lang === "zh" ? "更多方式（预留）" : "More Options (Placeholder)",
      image: "",
      noteZh: "这里预留给未来新增的赞助方式，例如 Stripe、银行卡或其他渠道。",
      noteEn: "Reserved for future support methods such as Stripe, card payment, or other channels.",
    },
  ];

  const [hoveredBar, setHoveredBar] = useState(null);

  function getBarTooltipText(item, lang) {
    const displayName = lang === "zh" ? item.periodNameZh : item.periodNameEn;
    const endValue =
      item.end === NOW_FALLBACK && item.isOngoing ? NOW_FALLBACK : item.end;

    return `${displayName} · ${yearText(item.start, lang)} - ${yearText(endValue, lang)}`;
  }

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <div style={styles.topNav}>
          <div style={styles.topTitle}>{t.pageTitle}</div>
          <div style={styles.topActions}>
            <button onClick={() => setLang("zh")} style={{ ...styles.langBtn, ...(lang === "zh" ? styles.langBtnActive : {}) }}>中文</button>
            <button onClick={() => setLang("en")} style={{ ...styles.langBtn, ...(lang === "en" ? styles.langBtnActive : {}) }}>English</button>
            <button onClick={() => setDonateOpen(true)} style={styles.donateBtn}>Donate</button>
          </div>
        </div>
      </div>

      <main style={styles.container}>
        <div style={styles.card}>
          <div style={styles.cardHeader}>
            <div style={styles.subtext}>{t.sectionSub}</div>
            <div style={styles.badgeRow}>
              <span style={styles.badge}>{t.globalView}</span>
              <span style={styles.badge}>{t.parallelView}</span>
              <span style={styles.badge}>{t.explorer}</span>
            </div>
          </div>

          <div style={styles.toolbar}>
            <div style={styles.searchBox}>
              <Search size={16} color="#94a3b8" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                style={styles.searchInput}
              />
            </div>

            <div style={styles.toolbarRight}>
              <div style={styles.filterLabel}>{t.groupFilter}</div>
              <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} style={styles.select}>
                <option value="all">{t.allGroups}</option>
                {groupOptions.map((group) => (
                  <option key={group.key} value={group.key}>
                    {lang === "zh" ? group.labelZh : group.labelEn}
                  </option>
                ))}
              </select>
              <div style={styles.statPill}>{t.visibleCount} {filteredCountries.length} {t.ribbons}</div>
            </div>
          </div>

          {loading ? (
            <div style={styles.centerBox}>
              <Loader2 size={40} className="spin" />
              <div style={{ fontSize: 18, fontWeight: 700 }}>{t.loading}</div>
            </div>
          ) : error ? (
            <div style={styles.centerBox}>
              <Upload size={40} />
              <div style={{ fontSize: 18, fontWeight: 700 }}>{t.loadFail}</div>
              <div style={styles.centerSub}>{error}</div>
            </div>
          ) : (
            <>
              {manifest.ui.showCardGroups !== false && (
                <div style={styles.cardsWrap}>
                  {cardGroups.map((group) => (
                    <div key={group.key} style={styles.continentSection}>
                      <div style={styles.continentTitle}>{lang === "zh" ? group.labelZh : group.labelEn}</div>
                      <div style={styles.countryCardGrid}>
                        {group.items.map((item) => {
                          const country = countriesByKey.get(normalizeKey(item.key));
                          const clickable = !!country && visibleCountryKeys.has(country.key);
                          return (
                            <FancyCard
                              key={item.key}
                              title={lang === "zh" ? item.labelZh : item.labelEn}
                              motif={lang === "zh" ? item.motifZh : item.motifEn}
                              sub={clickable ? t.clickJump : t.noTimeline}
                              color={country?.color || "rgba(255,255,255,0.2)"}
                              symbol={item.symbol || country?.symbol || "🏛️"}
                              clickable={clickable}
                              onClick={() => clickable && scrollToCountry(item.key)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={styles.globalStickyAxis}>
                <div style={styles.globalStickyAxisInner}>
                  {TICKS.map((tick, idx) => (
                    <div key={tick} style={{ ...styles.globalTickItem, left: `${toX(tick)}%` }}>
                      <div
                        style={{
                          width: 1,
                          height: idx % 5 === 0 ? 24 : 14,
                          background: tick === 0 ? "#fb7185" : "rgba(103,232,249,0.75)",
                          margin: "0 auto",
                        }}
                      />
                      {idx % 5 === 0 && (
                        <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700, color: tick === 0 ? "#fda4af" : "#cbd5e1", whiteSpace: "nowrap" }}>
                          {yearText(tick, lang)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={styles.chartInner}>
                <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
                  {filteredCountries.map((country) => {
                    const ribbonHeight = COUNTRY_PADDING_Y * 2 + country.laneCount * BAR_HEIGHT + Math.max(0, country.laneCount - 1) * LANE_GAP;

                    return (
                      <div
                        key={country.key}
                        ref={(el) => {
                          sectionRefs.current[country.key] = el;
                        }}
                        style={styles.countryCard}
                      >
                        <div style={styles.countryHeader}>
                          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                            <div style={{ width: 14, height: 14, borderRadius: 999, background: country.color }} />
                            <div style={{ fontSize: 20, fontWeight: 900 }}>{lang === "zh" ? country.labelZh : country.labelEn}</div>
                          </div>
                          {/* <div style={{ fontSize: 12, color: "#94a3b8" }}>{t.loadedFrom} {country.file}</div> */}
                          <div style={styles.countryFlagGroup}>
                            {getCountryFlagCodes(country).map((code, idx) => (
                              <div
                                key={idx}
                                style={styles.countryFlagItem}
                                title={getFlagTitle(code, lang)}
                              >
                                <ReactCountryFlag
                                  countryCode={code}
                                  svg
                                  style={styles.countryFlagSvg}
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div style={{ ...styles.ribbonArea, height: ribbonHeight }}>
                          {country.rows.map((item, idx) => {
                            const top = COUNTRY_PADDING_Y + item.lane * (BAR_HEIGHT + LANE_GAP);
                            const displayName = lang === "zh" ? item.periodNameZh : item.periodNameEn;
                            const nodeColor = item.color || country.color;
                            const widthPct = Math.max(toW(item.start, item.end), 0.35);
                            // 宽/中条显示完整名称，窄条/极窄条不显示
                            const showLabel = widthPct >= 3.2;
                            const tiny = widthPct < 1.8;
                            const hoverKey = `${country.key}-${item.id || item.periodNameZh}-${idx}`;
                            const isHovered = hoveredBar === hoverKey;

                            return (
                              <motion.button
                                whileHover={{ y: -2 }}
                                key={hoverKey}
                                onMouseEnter={() => setHoveredBar(hoverKey)}
                                onMouseLeave={() => setHoveredBar(null)}
                                onClick={() =>
                                  setActive({
                                    ...item,
                                    countryZh: item.countryNameZh || country.labelZh,
                                    countryEn: item.countryNameEn || country.labelEn,
                                    color: nodeColor,
                                  })
                                }
                                
                                style={{
                                  ...styles.mainBlock,
                                  left: `${toX(item.start)}%`,
                                  width: `${widthPct}%`,
                                  top,
                                  height: BAR_HEIGHT,
                                  minWidth: tiny ? 10 : 12,
                                  background: `linear-gradient(180deg, ${nodeColor}EE, ${nodeColor}A0)`,
                                  position: "absolute",
                                  zIndex: isHovered ? 30 : 2,
                                }}
                              >
                                {showLabel && (
                                  <>
                                    <div style={styles.blockShade} />
                                    <div style={styles.inlineBlockContent}>
                                      <div style={styles.blockTitle}>{displayName}</div>
                                    </div>
                                  </>
                                )}
                                {hoveredBar === `${country.key}-${item.id || item.periodNameZh}-${idx}` && (
                                  <div style={styles.barTooltip}>
                                    <div style={styles.barTooltipText}>
                                      {getBarTooltipText(item, lang)}
                                    </div>
                                    <div style={styles.barTooltipArrow} />
                                  </div>
                                )}
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <AnimatePresence>
        {active && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActive(null)} style={styles.overlay} />
            <motion.aside
              initial={{ x: 420, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 420, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              style={styles.sidePanel}
            >
              <div style={styles.sideHeader}>
                <div>
                  <div style={styles.sideKicker}>{t.timelineNode}</div>
                  <h2 style={{ margin: "6px 0 0", fontSize: 34, fontWeight: 900 }}>{lang === "zh" ? active.periodNameZh : active.periodNameEn}</h2>
                  <div style={styles.badgeRow}>
                    <span style={styles.badge}>{lang === "zh" ? active.countryZh : active.countryEn}</span>
                    <span style={styles.badge}>{yearText(active.start, lang)} - {yearText(active.end === NOW_FALLBACK && active.isOngoing ? NOW_FALLBACK : active.end, lang)}</span>
                    {/* <span style={styles.badge}>{t.lane} {active.lane + 1}</span> */}
                  </div>
                </div>
                <button style={styles.closeBtn} onClick={() => setActive(null)}><X size={18} /></button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={styles.panelCard}>
                  <p><strong>{t.country}：</strong>{lang === "zh" ? active.countryZh : active.countryEn}</p>
                  <p><strong>{t.period}：</strong>{lang === "zh" ? active.periodNameZh : active.periodNameEn}</p>
                  <p><strong>{t.start}：</strong>{yearText(active.start, lang)}</p>
                  <p><strong>{t.end}：</strong>{active.isOngoing ? t.ongoing : yearText(active.end, lang)}</p>
                  {/* <p><strong>{t.lane}：</strong>{active.lane + 1}</p> */}
                  <p><strong>{t.duration}：</strong>{active.years ?? (lang === "zh" ? "至今" : "N/A")}</p>
                  {(active.capitalZh || active.capitalEn) && (
                    <p>
                      <strong>{t.capital}：</strong>
                      {lang === "zh" ? active.capitalZh : active.capitalEn}
                    </p>
                  )}
                  {(active.notesZh || active.notesEn) && (
                    <p>
                      <strong>{t.notes}：</strong>
                      {lang === "zh" ? active.notesZh : active.notesEn}
                    </p>
                  )}

                  <div style={styles.detailLinkRow}>
                    <a
                      href={buildGoogleSearchUrl(active, lang)}
                      target="_blank"
                      rel="noreferrer"
                      style={styles.detailSearchLink}
                    >
                      {lang === "zh" ? "在 Google 中搜索这个时期" : "Search this period on Google"}
                    </a>
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {donateOpen && (
          <>
            <div style={styles.drawerBackdrop} onClick={() => setDonateOpen(false)} />

            <aside style={styles.donateDrawer}>
              <div style={styles.donateDrawerHeader}>
                <div>
                  <div style={styles.donateEyebrow}>
                    {lang === "zh" ? "支持这个项目" : "SUPPORT THE PROJECT"}
                  </div>
                  <div style={styles.donateTitle}>
                    {lang === "zh" ? "赞助 / Donate" : "Donate"}
                  </div>
                </div>

                <button
                  onClick={() => setDonateOpen(false)}
                  style={styles.donateCloseBtn}
                  aria-label="Close donate panel"
                >
                  ×
                </button>
              </div>

              <div style={styles.donateIntro}>
                {lang === "zh"
                  ? "你可以选择下面任一方式支持这个项目。二维码图片放入 public/donate/ 目录后会自动显示。"
                  : "You can support this project using any of the methods below. QR images will display automatically once placed in the public/donate/ directory."}
              </div>

              <div style={styles.donateMethodList}>
                {donationMethods.map((method) => {
                  const hasImage = !!method.image;

                  return (
                    <div key={method.key} style={styles.donateMethodCard}>
                      <div style={styles.donateMethodHeader}>
                        <div style={styles.donateMethodName}>{method.label}</div>
                      </div>

                      <div style={styles.donateQrOuter}>
                        {hasImage ? (
                          <img
                            src={method.image}
                            alt={`${method.label} QR Code`}
                            style={styles.donateQrImage}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              const fallback = e.currentTarget.nextSibling;
                              if (fallback) fallback.style.display = "flex";
                            }}
                          />
                        ) : null}

                        <div
                          style={{
                            ...styles.donateQrPlaceholder,
                            display: hasImage ? "none" : "flex",
                          }}
                        >
                          <div style={styles.donateQrPlaceholderText}>
                            {lang === "zh"
                              ? "在这里放置二维码图片"
                              : "Put QR code image here"}
                          </div>
                          <div style={styles.donateQrPlaceholderSubtext}>
                            {hasImage
                              ? ""
                              : method.key === "more"
                              ? lang === "zh"
                                ? "未来新增更多赞助方式"
                                : "Reserved for future support methods"
                              : method.label}
                          </div>
                        </div>
                      </div>

                      <div style={styles.donateMethodNote}>
                        {lang === "zh" ? method.noteZh : method.noteEn}
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </>
        )}
      </AnimatePresence>

      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }
        body { margin: 0; font-family: Inter, Arial, sans-serif; background: #020617; color: #f8fafc; }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#020617",
    color: "#f8fafc",
  },
  topBar: {
    position: "sticky",
    top: 0,
    zIndex: 120,
    borderBottom: "1px solid rgba(255,255,255,0.08)",
    background: "linear-gradient(180deg, rgba(2,6,23,0.98) 0%, rgba(3,21,45,0.96) 100%)",
    backdropFilter: "blur(12px)",
  },
  topNav: {
    width: "100%",
    maxWidth: 1800,
    margin: "0 auto",
    padding: "16px 18px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  topTitle: {
    fontSize: 26,
    lineHeight: 1.15,
    fontWeight: 900,
    color: "#ffffff",
    textAlign: "left",
    margin: 0,
    whiteSpace: "nowrap",
  },
  topActions: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexShrink: 0,
  },
  langBtn: {
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(15,23,42,0.72)",
    color: "#cbd5e1",
    padding: "10px 14px",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 700,
  },
  langBtnActive: {
    background: "linear-gradient(180deg, #184d88 0%, #103b68 100%)",
    color: "#fff",
    border: "1px solid rgba(120,180,255,0.45)",
  },
  donateBtn: {
    borderRadius: 999,
    border: "1px solid rgba(255, 196, 92, 0.35)",
    background: "linear-gradient(180deg, #463018 0%, #2d1e0f 100%)",
    color: "#ffd27a",
    padding: "10px 16px",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 800,
  },
  container: {
    maxWidth: 1800,
    margin: "0 auto",
    padding: "0 18px 28px",
  },
  card: {
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    borderRadius: 24,
    overflow: "visible",
    marginTop: 0,
  },
  cardHeader: {
    padding: "8px 18px 16px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 14,
    flexWrap: "wrap",
  },
  subtext: {
    color: "#dbe7ff",
    fontSize: 16,
    lineHeight: 1.6,
  },
  badgeRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    padding: "7px 12px",
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.04)",
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: 700,
  },
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 14,
    padding: "0 18px 18px",
    flexWrap: "wrap",
  },
  searchBox: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    minWidth: 280,
    flex: 1,
    height: 48,
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(2,6,23,0.7)",
    padding: "0 14px",
  },
  searchInput: {
    flex: 1,
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#f8fafc",
    fontSize: 15,
  },
  toolbarRight: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  filterLabel: {
    color: "#93c5fd",
    fontSize: 14,
    fontWeight: 700,
  },
  select: {
    height: 42,
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(15,23,42,0.82)",
    color: "#fff",
    padding: "0 14px",
    fontSize: 14,
    fontWeight: 700,
  },
  statPill: {
    height: 42,
    display: "inline-flex",
    alignItems: "center",
    padding: "0 14px",
    borderRadius: 999,
    background: "rgba(14, 116, 214, 0.18)",
    border: "1px solid rgba(59,130,246,0.25)",
    color: "#dbeafe",
    fontSize: 14,
    fontWeight: 800,
  },
  centerBox: {
    minHeight: 320,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    gap: 14,
  },
  centerSub: {
    color: "#94a3b8",
    fontSize: 14,
  },
  cardsWrap: {
    display: "flex",
    flexDirection: "column",
    gap: 20,
    padding: "0 18px 24px",
  },
  continentSection: {
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  continentTitle: {
    fontSize: 14,
    fontWeight: 900,
    color: "#93c5fd",
    letterSpacing: "0.04em",
  },
  countryCardGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 14,
  },
  fancyCard: {
    appearance: "none",
    borderRadius: 20,
    background: "linear-gradient(90deg, rgba(11,26,53,0.85) 0%, rgba(21,41,76,0.65) 100%)",
    padding: "18px 16px",
    textAlign: "left",
    color: "#f8fafc",
    minHeight: 92,
  },
  fancyCardInner: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  fancyTextBlock: {
    minWidth: 0,
    flex: 1,
  },
  fancyTitle: {
    fontSize: 18,
    fontWeight: 900,
    marginBottom: 6,
  },
  fancyMotif: {
    fontSize: 13,
    color: "#cbd5e1",
    marginBottom: 6,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  fancySub: {
    fontSize: 12,
    color: "#94a3b8",
  },
  symbolOrb: {
    width: 46,
    height: 46,
    borderRadius: 16,
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
  },
  symbolText: {
    fontSize: 22,
  },
  globalStickyAxis: {
    position: "sticky",
    top: 72,
    zIndex: 95,
    padding: "0 18px 20px",
    background: "linear-gradient(180deg, rgba(2,6,23,0.97) 0%, rgba(2,6,23,0.84) 100%)",
    backdropFilter: "blur(10px)",
  },
  globalStickyAxisInner: {
    position: "relative",
    height: 82,
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(2,6,23,0.84)",
    overflow: "hidden",
    paddingTop: 12,
  },
  globalTickItem: {
    position: "absolute",
    transform: "translateX(-50%)",
    top: 12,
    textAlign: "center",
  },
  chartInner: {
    padding: "0 18px 28px",
  },
  countryCard: {
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 22,
    background: "linear-gradient(180deg, rgba(8,21,45,0.96) 0%, rgba(5,16,34,0.96) 100%)",
    padding: 18,
    scrollMarginTop: 174,
  },
  countryHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  ribbonArea: {
    position: "relative",
    width: "100%",
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(2,6,23,0.34)",
    overflow: "visible",
  },
  mainBlock: {
    position: "absolute",
    border: "none",
    borderRadius: 7,
    overflow: "visible",
    textAlign: "left",
    color: "#fff",
    padding: 0,
    cursor: "pointer",
    boxShadow: "0 10px 28px rgba(0,0,0,0.18)",
  },
  blockShade: {
    position: "absolute",
    inset: 0,
    background: "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 100%)",
    pointerEvents: "none",
  },
  inlineBlockContent: {
    position: "relative",
    zIndex: 1,
    height: "100%",
    padding: "5px 10px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 2,
  },
  // inlineBlockContent: {
  //   position: "relative",
  //   zIndex: 2,
  //   width: "100%",
  //   height: "100%",
  //   display: "flex",
  //   alignItems: "center",
  //   justifyContent: "flex-start",
  //   padding: "0 8px",
  //   overflow: "hidden",
  // },
  blockTitle: {
    fontSize: 12,
    fontWeight: 900,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    textAlign: "left",
  },
  blockYears: {
    fontSize: 10,
    color: "rgba(255,255,255,0.88)",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(2,6,23,0.6)",
    backdropFilter: "blur(4px)",
    zIndex: 150,
  },
  sidePanel: {
    position: "fixed",
    right: 0,
    top: 0,
    width: "min(640px, 92vw)",
    height: "100vh",
    background: "linear-gradient(180deg, #08142b 0%, #020617 100%)",
    borderLeft: "1px solid rgba(255,255,255,0.08)",
    padding: 24,
    overflowY: "auto",
    zIndex: 160,
  },
  sideHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    marginBottom: 24,
  },
  sideKicker: {
    color: "#67e8f9",
    fontSize: 12,
    fontWeight: 800,
    textTransform: "uppercase",
    letterSpacing: "0.18em",
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "rgba(255,255,255,0.04)",
    color: "#fff",
    display: "grid",
    placeItems: "center",
    cursor: "pointer",
  },
  panelCard: {
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
    padding: 18,
    color: "#e2e8f0",
    lineHeight: 1.7,
  },
  infoTitle: {
    margin: "0 0 12px",
    fontSize: 18,
    fontWeight: 900,
  },
  qrPlaceholder: {
    marginTop: 10,
    borderRadius: 18,
    border: "1px dashed rgba(255,255,255,0.16)",
    background: "rgba(255,255,255,0.03)",
    padding: 18,
  },
  qrInner: {
    aspectRatio: "1 / 1",
    borderRadius: 14,
    display: "grid",
    placeItems: "center",
    background: "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",
    color: "#cbd5e1",
    fontWeight: 700,
    textAlign: "center",
    padding: 18,
  },

  drawerBackdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(2, 6, 23, 0.45)",
    backdropFilter: "blur(4px)",
    zIndex: 300,
  },

  donateDrawer: {
    position: "fixed",
    top: 0,
    right: 0,
    width: "25vw",
    minWidth: 420,
    maxWidth: 520,
    height: "100vh",
    overflowY: "auto",
    zIndex: 301,
    background: "linear-gradient(180deg, #03152d 0%, #021126 100%)",
    borderLeft: "1px solid rgba(120,180,255,0.12)",
    boxShadow: "-24px 0 64px rgba(0,0,0,0.35)",
    padding: "28px 20px 24px",
  },

  donateDrawerHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
  },

  donateEyebrow: {
    fontSize: 12,
    fontWeight: 900,
    letterSpacing: "0.18em",
    color: "#67e8f9",
    textTransform: "uppercase",
    marginBottom: 10,
  },

  donateTitle: {
    fontSize: 28,
    lineHeight: 1.1,
    fontWeight: 900,
    color: "#f8fafc",
  },

  donateCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.04)",
    color: "#e2e8f0",
    cursor: "pointer",
    fontSize: 28,
    lineHeight: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  donateIntro: {
    marginTop: 18,
    marginBottom: 20,
    fontSize: 14,
    lineHeight: 1.7,
    color: "#cbd5e1",
  },

  donateMethodList: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },

  donateMethodCard: {
    borderRadius: 22,
    border: "1px solid rgba(255,255,255,0.08)",
    background:
      "linear-gradient(180deg, rgba(20,32,58,0.95) 0%, rgba(8,18,40,0.98) 100%)",
    padding: 18,
  },

  donateMethodHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },

  donateMethodName: {
    fontSize: 18,
    fontWeight: 800,
    color: "#f8fafc",
  },

  donateQrOuter: {
    borderRadius: 18,
    border: "1px dashed rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.03)",
    padding: 14,
    minHeight: 280,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  donateQrImage: {
    width: "100%",
    maxWidth: 280,
    borderRadius: 16,
    display: "block",
  },

  donateQrPlaceholder: {
    width: "100%",
    minHeight: 250,
    borderRadius: 16,
    background: "linear-gradient(180deg, rgba(148,163,184,0.16) 0%, rgba(51,65,85,0.16) 100%)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    textAlign: "center",
    padding: 20,
  },

  donateQrPlaceholderText: {
    fontSize: 18,
    fontWeight: 800,
    color: "#cbd5e1",
  },

  donateQrPlaceholderSubtext: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 1.6,
    color: "#94a3b8",
  },

  donateMethodNote: {
    marginTop: 14,
    fontSize: 14,
    lineHeight: 1.7,
    color: "#cbd5e1",
  },
  
  detailLinkRow: {
    marginTop: 12,
  },

  detailSearchLink: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    fontWeight: 700,
    color: "#7dd3fc",
    textDecoration: "none",
    padding: "10px 14px",
    borderRadius: 999,
    border: "1px solid rgba(125, 211, 252, 0.22)",
    background: "rgba(125, 211, 252, 0.08)",
  },

  countryFlagGroup: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
    flexShrink: 0,
  },

  countryFlagItem: {
    width: 18,
    height: 18,
    borderRadius: "50%",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 0 0 1px rgba(255,255,255,0.08) inset",
    flexShrink: 0,
  },

  countryFlagSvg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },

  barTooltip: {
    position: "absolute",
    left: "50%",
    bottom: "calc(100% + 10px)",
    transform: "translateX(-50%)",
    maxWidth: 220,
    padding: "8px 12px",
    borderRadius: 12,
    background: "rgba(7, 16, 32, 0.96)",
    border: "1px solid rgba(125, 211, 252, 0.16)",
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: 700,
    lineHeight: 1.4,
    whiteSpace: "nowrap",
    boxShadow: "0 10px 28px rgba(0,0,0,0.35)",
    backdropFilter: "blur(10px)",
    pointerEvents: "none",
    zIndex: 50,
  },
  barTooltipText: {
    position: "relative",
    zIndex: 2,
  },
  barTooltipArrow: {
    position: "absolute",
    left: "50%",
    bottom: -6,
    width: 12,
    height: 12,
    transform: "translateX(-50%) rotate(45deg)",
    background: "rgba(7, 16, 32, 0.96)",
    borderRight: "1px solid rgba(125, 211, 252, 0.16)",
    borderBottom: "1px solid rgba(125, 211, 252, 0.16)",
    zIndex: 1,
  },
};
