/**
 * Lightweight zero-dependency Supabase REST/Auth/RPC client with latency
 * telemetry, error tracking, and optional chaos fault injection.
 */

export class TelemetryCollector {
  constructor() {
    this.requests = [];
    this.errors = [];
    this.retries = 0;
    this.chaosFaultsInjected = 0;
  }

  record({ group, method, path, status, ms, ok, faultInjected = false }) {
    this.requests.push({ group, method, path, status, ms, ok });
    if (faultInjected) this.chaosFaultsInjected++;
    if (!ok) {
      this.errors.push({ group, method, path, status, ms, faultInjected });
    }
  }

  summarize() {
    const total = this.requests.length;
    const latencies = this.requests.map((r) => r.ms).sort((a, b) => a - b);
    const pct = (p) => {
      if (latencies.length === 0) return 0;
      const idx = Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length));
      return Number(latencies[idx].toFixed(2));
    };
    const avg =
      total === 0
        ? 0
        : Number((latencies.reduce((a, b) => a + b, 0) / total).toFixed(2));

    const nonChaosErrors = this.errors.filter((e) => !e.faultInjected);
    const byGroup = {};
    for (const r of this.requests) {
      if (!byGroup[r.group]) {
        byGroup[r.group] = { count: 0, errors: 0, totalMs: 0 };
      }
      byGroup[r.group].count++;
      byGroup[r.group].totalMs += r.ms;
      if (!r.ok) byGroup[r.group].errors++;
    }
    for (const g of Object.values(byGroup)) {
      g.avgMs = Number((g.totalMs / g.count).toFixed(2));
      delete g.totalMs;
    }

    return {
      totalRequests: total,
      nonChaosErrors: nonChaosErrors.length,
      chaosFaultsInjected: this.chaosFaultsInjected,
      retries: this.retries,
      latencyMs: {
        avg,
        p50: pct(50),
        p95: pct(95),
        max: latencies.length ? Number(latencies[latencies.length - 1].toFixed(2)) : 0,
      },
      byGroup,
    };
  }
}

export class SimSupabaseClient {
  constructor({ baseUrl, apiKey = 'sim-anon-key', telemetry, chaos = false, rng = Math.random }) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.telemetry = telemetry;
    this.chaos = chaos;
    this.rng = rng;
    this.accessToken = null;
  }

  withToken(token) {
    const clone = new SimSupabaseClient({
      baseUrl: this.baseUrl,
      apiKey: this.apiKey,
      telemetry: this.telemetry,
      chaos: this.chaos,
      rng: this.rng,
    });
    clone.accessToken = token;
    return clone;
  }

  async request(method, path, { group = 'rest', body, headers = {}, allowFault = false } = {}) {
    const injectFault = allowFault && this.chaos && this.rng() < 0.12;
    const reqHeaders = {
      apikey: this.apiKey,
      'Content-Type': 'application/json',
      ...headers,
    };
    if (this.accessToken) {
      reqHeaders.Authorization = `Bearer ${this.accessToken}`;
    }
    if (injectFault) {
      reqHeaders['x-sim-fault'] = '503';
    }

    const t0 = performance.now();
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const ms = performance.now() - t0;

    let data = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    this.telemetry.record({
      group,
      method,
      path: path.split('?')[0],
      status: res.status,
      ms,
      ok: res.ok,
      faultInjected: injectFault && res.status === 503,
    });

    if (!res.ok) {
      const err = new Error(`HTTP ${res.status} on ${method} ${path}: ${JSON.stringify(data)}`);
      err.status = res.status;
      err.data = data;
      err.transient = res.status === 503 || res.status === 429 || res.status >= 500;
      throw err;
    }

    return data;
  }

  async signUpAnonymous() {
    const session = await this.request('POST', '/auth/v1/signup', {
      group: 'auth',
      body: {},
    });
    return session;
  }

  async signInResearcher(email = 'researcher@example.com', password = 'demo-password') {
    const session = await this.request('POST', '/auth/v1/token?grant_type=password', {
      group: 'auth',
      body: { email, password },
    });
    return session;
  }

  async rpc(name, payload = {}, { allowFault = false } = {}) {
    return this.request('POST', `/rest/v1/rpc/${name}`, {
      group: `rpc:${name}`,
      body: payload,
      allowFault,
    });
  }

  async select(table, params = {}, { group = `select:${table}` } = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request('GET', `/rest/v1/${table}${qs ? `?${qs}` : ''}`, { group });
  }

  async insert(table, rows, { allowFault = true, group = `insert:${table}` } = {}) {
    return this.request('POST', `/rest/v1/${table}`, {
      group,
      body: rows,
      allowFault,
    });
  }

  async upsert(table, rows, { onConflict, allowFault = true, group = `upsert:${table}` } = {}) {
    const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
    return this.request('POST', `/rest/v1/${table}${qs}`, {
      group,
      body: rows,
      headers: {
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      allowFault,
    });
  }

  async update(table, filters, patch, { allowFault = true, group = `update:${table}` } = {}) {
    const qs = new URLSearchParams(filters).toString();
    return this.request('PATCH', `/rest/v1/${table}${qs ? `?${qs}` : ''}`, {
      group,
      body: patch,
      allowFault,
    });
  }
}

/**
 * Retries transient errors (e.g. chaos 503) to mirror mobile-app offlineQueue sync.
 */
export async function withTransientRetry(fn, telemetry, maxAttempts = 6) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!err.transient || attempt === maxAttempts) throw err;
      telemetry.retries++;
    }
  }
  throw lastErr;
}
