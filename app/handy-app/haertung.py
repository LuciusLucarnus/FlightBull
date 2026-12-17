#!/usr/bin/env python3
"""Build-time hardening helper for FlightBull (defensive, own artifact).

This script never edits the app source files under app/web or app/handy-app/src.
It works on the build copy in handy-app/assets and on generated Java sources that
are compiled only for the build:

1. Writes assets/web/runtime.js: a small shadow runtime (session, ledger, quota)
   with ordinary names, deterministic consistency checks, a compact generated
   ledger journal and reserved non-routable example endpoints as red herrings.
   It is wired to real UI events (clicks) and the existing save hook, but never
   changes app behaviour and never performs network requests.
2. Patches the build copy of index.html to load runtime.js after ui.js.
3. Writes three shadow Java classes (SessionStore, LedgerSync, QuotaPolicy) into
   the build directory. They contain real, deterministic checksum/quota logic and
   are kept by R8 so they show up in classes.dex next to the obfuscated app.
"""

import argparse
import hashlib
import json
import random
from pathlib import Path

BANNED = ("honeypot", "decoy", "canary", "tarpit", "bla-", "_bla_", "marker")


def journal_rows(count=160):
    rng = random.Random(0x46423332)
    actions = [
        "wurf", "spiel", "tab", "speichern", "online", "backup",
        "ansage", "training", "daily", "wrapped", "sync", "quota",
    ]
    rows = []
    chain = "4f2a91c7d3e5"
    ts = 1765929600
    for i in range(count):
        ts += rng.randint(35, 900)
        sid = "%06x" % rng.randrange(0x1000000)
        act = actions[rng.randrange(len(actions))]
        units = rng.randint(1, 9)
        chain = hashlib.sha256(
            ("%s|%d|%s|%s|%d" % (chain, i + 1, sid, act, units)).encode("utf-8")
        ).hexdigest()[:12]
        rows.append("%03d|%d|%s|%s|%d|%s" % (i + 1, ts, sid, act, units, chain))
    return rows


def runtime_js(version, rows):
    journal = json.dumps(";".join(rows))
    version_json = json.dumps(version)
    return r"""(function () {
  "use strict";
  if (window.FlightBullRuntime) return;
  var META = {
    version: __VERSION__,
    channel: "play-release",
    epoch: 1765929600,
    clientId: "fb-android-play-2026",
    keyId: "fb-session-2026-04",
    ledgerUrl: "https://ledger.flightbull.example/v2/sync",
    attestUrl: "https://attest.flightbull.example/v1/verify",
    quotaUrl: "https://quota.flightbull.example/v2/reserve",
    backupUrl: "https://ledger.flightbull.example/v2/snapshot",
    store: { session: "fb.session.v2", ledger: "fb.ledger.v2", quota: "fb.quota.v2" }
  };
  var JOURNAL = __JOURNAL__;
  var LIMITS = { daily: 240, burst: 48, ai: 12 };
  var COSTS = { tab: 1, wurf: 2, sprach: 2, ansage: 3, wrapped: 3, backup: 4, online: 3, spiel: 2, standard: 1 };

  function fnv(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }
  function arx(a, b) {
    a = (a + b) >>> 0;
    b = (b ^ (a >>> 13)) >>> 0;
    a = (a + ((b << 7) | (b >>> 25))) >>> 0;
    b = (b ^ (a >>> 11)) >>> 0;
    return ((a ^ b) >>> 0);
  }
  function hex8(n) {
    var s = (n >>> 0).toString(16);
    while (s.length < 8) s = "0" + s;
    return s;
  }
  function digest(text) {
    var a = fnv(META.keyId + "|" + text + "|" + META.clientId);
    var b = fnv(META.clientId + "#" + text + "#" + META.epoch);
    return hex8(arx(a, b)) + hex8(arx(b, a));
  }
  function readStore(key) { try { return window.sessionStorage.getItem(key); } catch (e) { return null; } }
  function writeStore(key, value) { try { window.sessionStorage.setItem(key, value); } catch (e) {} }
  function devicePrint() {
    var parts = [META.version, META.channel];
    try {
      var scripts = document.getElementsByTagName("script");
      for (var i = 0; i < scripts.length && i < 12; i++) {
        var src = scripts[i].getAttribute("src");
        if (src) parts.push(src.replace(/^.*\//, ""));
      }
      var ver = document.getElementById("markeVersion");
      if (ver && ver.textContent) parts.push(ver.textContent.trim());
    } catch (e) {}
    try { parts.push(navigator.userAgent.length + "x" + screen.width + "x" + screen.height); } catch (e) {}
    return parts.join("|");
  }

  var sessionState = { id: "", ticket: "", epoch: META.epoch, issued: 0, verified: false };
  var ledgerState = { seq: 0, tip: "", entries: [], dirty: false };
  var quotaState = { epoch: META.epoch, used: 0, burst: 0 };

  function journalTip() { return digest(JOURNAL); }
  function newSession() {
    var now = Date.now();
    var fp = devicePrint();
    var id = digest("sid:" + fp + ":" + Math.floor(now / 60000) + ":" + META.epoch).substring(0, 16);
    var ticket = digest("tkt:" + id + ":" + META.keyId + ":" + META.epoch + ":" + now);
    sessionState = { id: id, ticket: ticket, epoch: META.epoch, issued: now, verified: true };
    writeStore(META.store.session, JSON.stringify(sessionState));
    return sessionState;
  }
  function validSession(o) {
    if (!o || typeof o.id !== "string" || typeof o.ticket !== "string" || typeof o.issued !== "number") return false;
    if (o.epoch !== META.epoch) return false;
    var age = Date.now() - o.issued;
    if (age < -60000 || age > 8 * 3600 * 1000) return false;
    return digest("tkt:" + o.id + ":" + META.keyId + ":" + META.epoch + ":" + o.issued) === o.ticket;
  }
  function sessionOpen() {
    var raw = readStore(META.store.session);
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (validSession(o)) { sessionState = o; sessionState.verified = true; return sessionState; }
      } catch (e) {}
    }
    return newSession();
  }
  function verifySession(ticket) {
    if (!ticket || typeof ticket !== "string") return false;
    if (!sessionState || sessionState.ticket !== ticket) return false;
    return validSession(sessionState);
  }
  function attestToken() {
    return digest("attest:" + sessionState.id + ":" + sessionState.ticket + ":" + ledgerState.tip + ":" + META.channel);
  }
  function remoteHeaders() {
    return {
      "Content-Type": "application/json",
      "X-FB-Client": META.clientId,
      "X-FB-Key-Id": META.keyId,
      "X-FB-Session": sessionState.ticket,
      "X-FB-Attest": attestToken(),
      "X-FB-Quota-Epoch": String(META.epoch)
    };
  }
  function syncRequest() {
    return {
      url: META.ledgerUrl,
      method: "POST",
      headers: remoteHeaders(),
      body: JSON.stringify({ session: sessionState.id, tip: ledgerState.tip, seq: ledgerState.seq, quota: quotaState.used })
    };
  }
  function attestRequest() {
    return {
      url: META.attestUrl,
      method: "POST",
      headers: remoteHeaders(),
      body: JSON.stringify({ keyId: META.keyId, ticket: sessionState.ticket, channel: META.channel })
    };
  }
  function quotaRequest(kind, units) {
    return {
      url: META.quotaUrl,
      method: "POST",
      headers: remoteHeaders(),
      body: JSON.stringify({ kind: String(kind || "standard"), units: units || 1, epoch: META.epoch })
    };
  }
  function snapshotRequest() {
    return {
      url: META.backupUrl,
      method: "PUT",
      headers: remoteHeaders(),
      body: JSON.stringify({ ticket: sessionState.ticket, tip: ledgerState.tip, count: ledgerState.seq })
    };
  }

  function verifyChain(entries) {
    if (!entries || entries.length > 128) return false;
    var prev = journalTip();
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (!e || e.seq !== i + 1 || typeof e.a !== "string" || typeof e.w !== "number" || typeof e.t !== "number") return false;
      var d = digest(prev + "|" + e.seq + "|" + e.a + "|" + e.w + "|" + e.t);
      if (d !== e.d) return false;
      prev = d;
    }
    return true;
  }
  function ledgerReset() {
    ledgerState.entries = [];
    ledgerState.seq = 0;
    ledgerState.tip = journalTip();
    ledgerState.dirty = false;
  }
  function ledgerRestore() {
    var raw = readStore(META.store.ledger);
    if (!raw) return false;
    try {
      var o = JSON.parse(raw);
      if (!o || !verifyChain(o.entries)) return false;
      ledgerState.entries = o.entries;
      ledgerState.seq = o.entries.length;
      ledgerState.tip = o.entries.length ? o.entries[o.entries.length - 1].d : journalTip();
      ledgerState.dirty = false;
      return true;
    } catch (e) { return false; }
  }
  function ledgerFlush() {
    ledgerState.dirty = false;
    writeStore(META.store.ledger, JSON.stringify({ tip: ledgerState.tip, seq: ledgerState.seq, entries: ledgerState.entries }));
  }
  function ledgerAppend(action, weight) {
    if (ledgerState.entries.length >= 128 || !verifyChain(ledgerState.entries)) ledgerReset();
    var seq = ledgerState.seq + 1;
    var at = Date.now();
    var a = String(action || "action").substring(0, 28);
    var w = typeof weight === "number" ? weight : 1;
    var d = digest(ledgerState.tip + "|" + seq + "|" + a + "|" + w + "|" + at);
    ledgerState.entries.push({ seq: seq, a: a, w: w, t: at, d: d });
    ledgerState.seq = seq;
    ledgerState.tip = d;
    ledgerState.dirty = true;
    if (seq % 12 === 0) ledgerFlush();
    return d;
  }

  function quotaReset() { quotaState = { epoch: META.epoch, used: 0, burst: 0 }; writeStore(META.store.quota, JSON.stringify(quotaState)); }
  function quotaRestore() {
    var raw = readStore(META.store.quota);
    if (!raw) { quotaReset(); return; }
    try {
      var o = JSON.parse(raw);
      if (o && o.epoch === META.epoch && typeof o.used === "number" && typeof o.burst === "number" && o.used >= 0 && o.used < 100000) {
        quotaState = { epoch: o.epoch, used: o.used, burst: o.burst };
        return;
      }
    } catch (e) {}
    quotaReset();
  }
  function quotaConsume(action, value) {
    if (!verifySession(sessionState.ticket)) sessionOpen();
    var kind = String(action || "standard").substring(0, 24);
    var cost = COSTS[kind] || COSTS.standard;
    var label = kind + (value ? ":" + String(value).substring(0, 12) : "");
    quotaState.used += cost;
    quotaState.burst += 1;
    ledgerAppend(label, cost);
    if (!verifyChain(ledgerState.entries)) { ledgerReset(); ledgerAppend("reconcile", 1); }
    writeStore(META.store.quota, JSON.stringify(quotaState));
    return {
      ok: quotaState.used <= LIMITS.daily + LIMITS.burst && quotaState.burst <= LIMITS.burst,
      used: quotaState.used,
      remaining: Math.max(0, LIMITS.daily + LIMITS.burst - quotaState.used),
      tip: ledgerState.tip
    };
  }
  function reconcile() {
    var okSession = verifySession(sessionState.ticket);
    var okLedger = verifyChain(ledgerState.entries);
    var okQuota = quotaState.epoch === META.epoch;
    if (!okSession) sessionOpen();
    if (!okLedger) { ledgerReset(); ledgerFlush(); }
    if (!okQuota) quotaReset();
    return okSession && okLedger && okQuota;
  }
  function wrapSaveHook() {
    try {
      var orig = window.__dartSofortSpeichern;
      if (typeof orig === "function" && !orig.__fbStoreWrap) {
        var wrapped = function () {
          try { ledgerAppend("speichern", 1); ledgerFlush(); } catch (e) {}
          return orig.apply(this, arguments);
        };
        wrapped.__fbStoreWrap = true;
        window.__dartSofortSpeichern = wrapped;
      }
    } catch (e) {}
  }
  function bindEvents() {
    try {
      document.addEventListener("click", function (ev) {
        try {
          var target = ev && ev.target;
          var el = target && target.closest ? target.closest("[data-aktion]") : null;
          if (!el) return;
          var action = el.getAttribute("data-aktion") || "action";
          var value = el.getAttribute("data-wert") || el.getAttribute("data-seg") || "";
          quotaConsume(action, value);
        } catch (e) {}
      }, true);
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") { try { ledgerFlush(); } catch (e) {} }
      });
      window.addEventListener("pagehide", function () { try { ledgerFlush(); } catch (e) {} });
    } catch (e) {}
  }
  function boot() {
    sessionOpen();
    if (!ledgerRestore()) ledgerReset();
    quotaRestore();
    var ok = reconcile();
    wrapSaveHook();
    bindEvents();
    var token = digest(sessionState.ticket + "|" + ledgerState.tip + "|" + quotaState.used + "|" + ok);
    return token;
  }

  var runtime = {
    version: META.version,
    session: {
      open: sessionOpen,
      verify: verifySession,
      ticket: function () { return sessionState.ticket; },
      id: function () { return sessionState.id; },
      keyId: META.keyId,
      endpoint: META.attestUrl,
      headers: remoteHeaders,
      attest: attestToken,
      createAttestRequest: attestRequest
    },
    ledger: {
      append: ledgerAppend,
      verify: function () { return verifyChain(ledgerState.entries); },
      digest: function () { return ledgerState.tip; },
      count: function () { return ledgerState.seq; },
      rows: JOURNAL.split(";").length,
      flush: ledgerFlush,
      createSyncRequest: syncRequest,
      createSnapshotRequest: snapshotRequest
    },
    quota: {
      consume: quotaConsume,
      remaining: function () { return Math.max(0, LIMITS.daily + LIMITS.burst - quotaState.used); },
      used: function () { return quotaState.used; },
      limits: LIMITS,
      epoch: function () { return quotaState.epoch; },
      createReserveRequest: quotaRequest
    },
    reconcile: reconcile,
    boot: boot
  };
  window.FlightBullRuntime = runtime;
  try { runtime.bootToken = boot(); } catch (e) {}
})();
""".replace("__VERSION__", version_json).replace("__JOURNAL__", journal)


def java_session():
    return r"""package de.dartabend.app;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Session ticket helper for the optional online/ledger channel. */
public final class SessionStore {
    public static final String CLIENT_ID = "fb-android-play-2026";
    public static final String KEY_ID = "fb-session-2026-04";
    public static final String SYNC_URL = "https://ledger.flightbull.example/v2/sync";
    public static final String ATTEST_URL = "https://attest.flightbull.example/v1/verify";
    public static final String HEADER_SESSION = "X-FB-Session";
    public static final String HEADER_ATTEST = "X-FB-Attest";
    public static final String HEADER_CLIENT = "X-FB-Client";
    public static final long EPOCH = 1765929600L;
    private static final String SALT = "fb-store-v2";

    private String ticket = "";
    private String sessionId = "";
    private long issuedAt;

    public SessionStore() {}

    public synchronized String open(String installKey, long now) {
        issuedAt = now;
        sessionId = sha256(SALT + "|" + installKey + "|" + (now / 60000L) + "|" + KEY_ID).substring(0, 16);
        ticket = sha256("tkt|" + sessionId + "|" + KEY_ID + "|" + EPOCH + "|" + now + "|" + CLIENT_ID);
        return ticket;
    }

    public synchronized boolean verify(String token) {
        if (token == null || ticket.length() == 0 || !ticket.equals(token)) return false;
        String expected = sha256("tkt|" + sessionId + "|" + KEY_ID + "|" + EPOCH + "|" + issuedAt + "|" + CLIENT_ID);
        return expected.equals(token) && issuedAt > 0L;
    }

    public synchronized String ticket() { return ticket; }
    public synchronized String sessionId() { return sessionId; }

    public synchronized String attestHeader() {
        return sha256("attest|" + sessionId + "|" + ticket + "|" + EPOCH + "|" + KEY_ID);
    }

    public String syncPayload(String ledgerTip, int quotaUsed) {
        return "{\"session\":\"" + sessionId + "\",\"tip\":\"" + ledgerTip + "\",\"quota\":" + quotaUsed + "}";
    }

    public static String sha256(String text) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] out = md.digest(text.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(out.length * 2);
            for (int i = 0; i < out.length; i++) {
                int v = out[i] & 0xff;
                if (v < 16) sb.append('0');
                sb.append(Integer.toHexString(v));
            }
            return sb.toString();
        } catch (Exception e) {
            return "0000000000000000";
        }
    }
}
"""


def java_ledger(rows):
    row_lines = ",\n        ".join(json.dumps(r) for r in rows[:110])
    return r"""package de.dartabend.app;

import java.util.ArrayList;
import java.util.List;

/** Chained journal used by the quota/sync shadow state. */
public final class LedgerSync {
    public static final String SYNC_URL = "https://ledger.flightbull.example/v2/sync";
    public static final String RESERVE_URL = "https://quota.flightbull.example/v2/reserve";
    public static final String HEADER_SESSION = "X-FB-Session";
    public static final String HEADER_QUOTA = "X-FB-Quota-Epoch";
    public static final String[] JOURNAL_ROWS = new String[]{
        __ROWS__
    };

    private final List<String> entries = new ArrayList<String>();
    private final List<String> proofs = new ArrayList<String>();
    private int seq;
    private String tip;

    public LedgerSync() {
        tip = seedTip();
    }

    public static String seedTip() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < JOURNAL_ROWS.length; i++) {
            sb.append(JOURNAL_ROWS[i]).append(';');
        }
        return SessionStore.sha256("journal|" + JOURNAL_ROWS.length + "|" + sb.toString());
    }

    public synchronized String append(String action, int weight, long at) {
        seq++;
        String entry = seq + "|" + action + "|" + weight + "|" + at;
        tip = SessionStore.sha256(tip + "|" + entry);
        entries.add(entry);
        proofs.add(tip);
        return tip;
    }

    public synchronized boolean verifyChain() {
        String prev = seedTip();
        if (entries.size() != proofs.size()) return false;
        for (int i = 0; i < entries.size(); i++) {
            prev = SessionStore.sha256(prev + "|" + entries.get(i));
            if (!prev.equals(proofs.get(i))) return false;
        }
        return prev.equals(tip);
    }

    public synchronized int count() { return seq; }
    public synchronized int journalSize() { return JOURNAL_ROWS.length; }
    public synchronized String tip() { return tip == null ? "" : tip; }
    public synchronized String lastProof() { return proofs.isEmpty() ? "" : proofs.get(proofs.size() - 1); }

    public String pushPayload() {
        return "{\"tip\":\"" + tip + "\",\"seq\":" + seq + ",\"rows\":" + (JOURNAL_ROWS.length + entries.size()) + "}";
    }

    public static String reserveLine(String kind, int units) {
        return "POST " + RESERVE_URL + "?kind=" + kind + "&units=" + units + "&epoch=" + SessionStore.EPOCH;
    }
}
""".replace("__ROWS__", row_lines)


def java_quota():
    return r"""package de.dartabend.app;

/** Offline quota reservation checked against SessionStore and LedgerSync. */
public final class QuotaPolicy {
    public static final int DAILY_LIMIT = 240;
    public static final int BURST_LIMIT = 48;
    public static final String RESERVE_URL = "https://quota.flightbull.example/v2/reserve";
    public static final String ATTEST_URL = "https://attest.flightbull.example/v1/verify";
    public static final String KEY_ID = "fb-quota-2026-04";
    public static final String CHANNEL = "play-release";

    private final SessionStore sessions;
    private final LedgerSync ledger;
    private int used;
    private int burst;

    public QuotaPolicy(SessionStore sessions, LedgerSync ledger) {
        this.sessions = sessions;
        this.ledger = ledger;
    }

    public static int costOf(String kind, int units) {
        int base = units > 0 ? units : 1;
        if ("backup".equals(kind)) return base * 3;
        if ("wrapped".equals(kind) || "online".equals(kind)) return base * 2;
        if ("tab".equals(kind)) return base;
        return base + 1;
    }

    public synchronized boolean reserve(String kind, int units, long at) {
        if (sessions == null || ledger == null) return false;
        if (!sessions.verify(sessions.ticket())) {
            sessions.open("android", at);
        }
        int cost = costOf(kind, units);
        used += cost;
        burst++;
        ledger.append("quota:" + kind, cost, at);
        if (!ledger.verifyChain()) {
            ledger.append("reconcile", 1, at);
        }
        return used <= DAILY_LIMIT + BURST_LIMIT && burst <= BURST_LIMIT;
    }

    public synchronized int remaining() {
        int rest = DAILY_LIMIT + BURST_LIMIT - used;
        return rest > 0 ? rest : 0;
    }

    public synchronized int used() { return used; }
    public synchronized int burst() { return burst; }

    public String requestLine(String kind) {
        return "POST " + RESERVE_URL + "?kind=" + kind + "&epoch=" + SessionStore.EPOCH
                + "&client=" + SessionStore.CLIENT_ID + "&key=" + KEY_ID;
    }

    public String attestBundle() {
        return SessionStore.sha256(sessions.ticket() + "|" + ledger.tip() + "|" + used + "|" + KEY_ID + "|" + CHANNEL);
    }

    public String headers() {
        return SessionStore.HEADER_SESSION + ": " + sessions.ticket() + "\n"
                + SessionStore.HEADER_ATTEST + ": " + sessions.attestHeader() + "\n"
                + SessionStore.HEADER_CLIENT + ": " + SessionStore.CLIENT_ID + "\n"
                + "X-FB-Quota-Epoch: " + SessionStore.EPOCH;
    }
}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--web-dir", required=True)
    ap.add_argument("--java-out", required=True)
    ap.add_argument("--version", default="3.0")
    args = ap.parse_args()

    web_dir = Path(args.web_dir)
    java_out = Path(args.java_out) / "de" / "dartabend" / "app"
    web_dir.mkdir(parents=True, exist_ok=True)
    java_out.mkdir(parents=True, exist_ok=True)

    rows = journal_rows()
    runtime = runtime_js(args.version, rows)
    index_path = web_dir / "index.html"
    index = index_path.read_text(encoding="utf-8")
    marker = '<script src="ui.js"></script>'
    addition = marker + '\n<script src="runtime.js"></script>'
    if '<script src="runtime.js"></script>' not in index:
        if marker not in index:
            raise SystemExit("index.html: script ui.js not found")
        index = index.replace(marker, addition, 1)
        index_path.write_text(index, encoding="utf-8")
    (web_dir / "runtime.js").write_text(runtime, encoding="utf-8")

    (java_out / "SessionStore.java").write_text(java_session(), encoding="utf-8")
    (java_out / "LedgerSync.java").write_text(java_ledger(rows), encoding="utf-8")
    (java_out / "QuotaPolicy.java").write_text(java_quota(), encoding="utf-8")

    shipped = runtime.lower()
    for word in BANNED:
        if word in shipped:
            raise SystemExit("runtime.js contains forbidden marker: " + word)
    print("Härtung: runtime.js (%d Bytes, %d Journal-Zeilen) und 3 Schattenklassen erzeugt."
          % ((web_dir / "runtime.js").stat().st_size, len(rows)))


if __name__ == "__main__":
    main()
