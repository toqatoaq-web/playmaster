import type {ConsoleUnit, PlayMode} from '../types/lounge';

export interface BridgeControllerEvent {
  type: 'CONTROLLER_EVENT';
  consoleId: string;
  controllersCount: number;
  mode: PlayMode;
  source?: string;
}

export type BridgeCommandPayload =
  | {
      type: 'SESSION_START';
      consoleId: string;
      consoleName: string;
      mode: PlayMode;
      durationLimitMinutes: number | null;
      loungeName: string;
    }
  | {
      type: 'SESSION_EXPIRE';
      consoleId: string;
      consoleName: string;
    }
  | {
      type: 'SESSION_END';
      consoleId: string;
      consoleName: string;
    }
  | {
      type: 'MODE_CHANGE';
      consoleId: string;
      mode: PlayMode;
      controllersCount: number;
    }
  | {
      type: 'SEND_GOLDHEN_PING';
      consoleId: string;
      ipAddress: string;
      port: number;
    }
  | {
      type: 'TEST_TV_WEBHOOK';
      consoleId: string;
      url: string;
    };

export class LanBridgeClient {
  private ws: WebSocket | null = null;
  private url = '';
  private shouldRun = false;
  private reconnectTimer: number | null = null;
  private onStatusChange: (status: 'disconnected' | 'connecting' | 'connected') => void;
  private onControllerEvent: (ev: BridgeControllerEvent) => void;

  constructor(
    onStatusChange: (status: 'disconnected' | 'connecting' | 'connected') => void,
    onControllerEvent: (ev: BridgeControllerEvent) => void,
  ) {
    this.onStatusChange = onStatusChange;
    this.onControllerEvent = onControllerEvent;
  }

  connect(url: string): void {
    const clean = url.trim();
    if (!clean) {
      this.disconnect();
      return;
    }
    if (this.url === clean && this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.disconnect();
    this.url = clean;
    this.shouldRun = true;
    this.openSocket();
  }

  private openSocket(): void {
    if (!this.shouldRun || !this.url) return;
    try {
      this.onStatusChange('connecting');
      const socket = new WebSocket(this.url);
      this.ws = socket;

      socket.onopen = () => {
        this.onStatusChange('connected');
      };

      socket.onmessage = (msg) => {
        try {
          const parsed = JSON.parse(String(msg.data)) as BridgeControllerEvent;
          if (parsed && parsed.type === 'CONTROLLER_EVENT' && parsed.consoleId) {
            this.onControllerEvent(parsed);
          }
        } catch {
          // Ignore non-JSON frames
        }
      };

      socket.onerror = () => {
        this.onStatusChange('disconnected');
      };

      socket.onclose = () => {
        this.ws = null;
        this.onStatusChange('disconnected');
        if (this.shouldRun) {
          this.reconnectTimer = window.setTimeout(() => this.openSocket(), 5000);
        }
      };
    } catch {
      this.onStatusChange('disconnected');
    }
  }

  send(payload: BridgeCommandPayload): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }

  disconnect(): void {
    this.shouldRun = false;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.onStatusChange('disconnected');
  }
}

export function generateBridgeNodeScript(consoles: ConsoleUnit[], loungeName: string, wsPort = 8765, httpPort = 8766): string {
  const consoleMap = consoles.reduce<Record<string, unknown>>((acc, c) => {
    acc[c.id] = {
      id: c.id,
      name: c.name,
      type: c.type,
      ipAddress: c.hardware.ipAddress,
      binLoaderPort: c.hardware.binLoaderPort,
      ftpPort: c.hardware.ftpPort,
      tvWebhookStartUrl: c.hardware.tvWebhookStartUrl,
      tvWebhookStopUrl: c.hardware.tvWebhookStopUrl,
      autoControllerSwitch: c.hardware.autoControllerSwitch,
    };
    return acc;
  }, {});

  return `/**
 * inPlay Lounge — Real Local LAN Hardware Bridge
 * Lounge: ${loungeName}
 * Generated: ${new Date().toISOString()}
 *
 * Requirements: Node.js 18+ and 'ws' package (npm install ws)
 * Run: node inplay-bridge.js
 */

const http = require('http');
const net = require('net');
const { WebSocketServer } = require('ws');

const WS_PORT = ${wsPort};
const HTTP_PORT = ${httpPort};

const CONSOLES = ${JSON.stringify(consoleMap, null, 2)};

const wss = new WebSocketServer({ port: WS_PORT });
const clients = new Set();

function broadcast(data) {
  const msg = JSON.stringify(data);
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(msg);
    }
  }
}

async function triggerWebhook(url, label) {
  if (!url) return;
  try {
    const res = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(4000) });
    console.log(\`[Webhook] \${label} -> \${url} (\${res.status})\`);
  } catch (err) {
    console.error(\`[Webhook Error] \${label}:\`, err.message);
  }
}

function checkTcpPort(ip, port) {
  return new Promise((resolve) => {
    if (!ip || !port) return resolve(false);
    const socket = new net.Socket();
    socket.setTimeout(2500);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, ip);
  });
}

wss.on('connection', (ws) => {
  clients.add(ws);
  console.log(\`[WS] Client connected. Active clients: \${clients.size}\`);

  ws.on('message', async (raw) => {
    try {
      const cmd = JSON.parse(raw.toString());
      const cfg = CONSOLES[cmd.consoleId];

      if (cmd.type === 'SESSION_START' && cfg) {
        console.log(\`[SESSION_START] \${cfg.name} (\${cmd.mode})\`);
        if (cfg.tvWebhookStartUrl) {
          await triggerWebhook(cfg.tvWebhookStartUrl, \`TV ON \${cfg.name}\`);
        }
        broadcast(cmd);
      } else if (cmd.type === 'SESSION_EXPIRE' && cfg) {
        console.log(\`[SESSION_EXPIRE] \${cfg.name}\`);
        if (cfg.tvWebhookStopUrl) {
          await triggerWebhook(cfg.tvWebhookStopUrl, \`TV OFF \${cfg.name}\`);
        }
        broadcast(cmd);
      } else if (cmd.type === 'SESSION_END' && cfg) {
        console.log(\`[SESSION_END] \${cfg.name}\`);
        if (cfg.tvWebhookStopUrl) {
          await triggerWebhook(cfg.tvWebhookStopUrl, \`TV OFF \${cfg.name}\`);
        }
        broadcast(cmd);
      } else if (cmd.type === 'MODE_CHANGE') {
        broadcast(cmd);
      } else if (cmd.type === 'SEND_GOLDHEN_PING') {
        const reachable = await checkTcpPort(cmd.ipAddress, Number(cmd.port || 9090));
        ws.send(JSON.stringify({ type: 'GOLDHEN_STATUS', consoleId: cmd.consoleId, reachable }));
      } else if (cmd.type === 'TEST_TV_WEBHOOK' && cmd.url) {
        await triggerWebhook(cmd.url, \`TEST \${cmd.consoleId}\`);
      }
    } catch (err) {
      console.error('[WS Message Error]', err.message);
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    console.log(\`[WS] Client disconnected. Active clients: \${clients.size}\`);
  });
});

// HTTP Server for ESP32 Smart Charging Docks / GoldHEN Controller Plugins
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, wsPort: WS_PORT, clients: clients.size }));
    return;
  }

  if (req.method === 'POST' && req.url === '/api/controller-event') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        const count = Number(payload.controllersCount || 0);
        const consoleId = String(payload.consoleId || '');
        if (!consoleId || count < 1 || count > 4) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid consoleId or controllersCount (1-4)' }));
          return;
        }
        const mode = count >= 3 ? 'multi' : 'single';
        broadcast({
          type: 'CONTROLLER_EVENT',
          consoleId,
          controllersCount: count,
          mode,
          source: payload.source || 'lan-sensor',
        });
        console.log(\`[CONTROLLER_EVENT] \${consoleId}: \${count} controllers -> \${mode}\`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, consoleId, controllersCount: count, mode }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(HTTP_PORT, '0.0.0.0', () => {
  console.log(\`================================================\`);
  console.log(\`inPlay Lounge Local Bridge running!\`);
  console.log(\`WebSocket URL : ws://localhost:\${WS_PORT}\`);
  console.log(\`HTTP Endpoint : http://0.0.0.0:\${HTTP_PORT}/api/controller-event\`);
  console.log(\`================================================\`);
});
`;
}

export function generateBridgeSetupMarkdown(wsPort = 8765, httpPort = 8766): string {
  return `# دليل تشغيل الجسر المحلي للشبكة (inPlay Local Bridge)

يعمل هذا الجسر على كمبيوتر الكاشير داخل نفس شبكة الراوتر لربط المتصفح بأجهزة البلايستيشن والشاشات الذكية وقواعد شحن الأذرع.

## تنبيه سلامة مهم جداً
**لا تفصل كهرباء جهاز البلايستيشن (PS4 / PS5) عبر فيشة ذكية مباشرة أبداً!**
استخدم المفاتيح الذكية (Tasmota / Shelly / Sonoff / ESP32) للتحكم في **كهرباء شاشة التلفزيون فقط** لحماية نظام التشغيل والهارديسك الخاص بالبلايستيشن.

## خطوات التشغيل
1. تأكد من تثبيت **Node.js 18+** على جهاز الكاشير.
2. أنشئ مجلداً جديداً وضع بداخله ملف \`inplay-bridge.js\` الذي قمت بتحميله من التطبيق.
3. افتح موجه الأوامر (Terminal / CMD) داخل المجلد ونفّذ:
   \`\`\`bash
   npm init -y
   npm install ws
   node inplay-bridge.js
   \`\`\`
4. داخل تطبيق **inPlay Lounge** ← **الإعدادات**، تأكد من أن عنوان الجسر مضبوط على:
   \`ws://localhost:${wsPort}\` (أو عنوان IP كمبيوتر الكاشير عند الاتصال من أجهزة أخرى على نفس الشبكة).

## ربط حساسات الأذرع الذكية (ESP32 / GoldHEN)
أرسل طلب \`POST\` إلى:
\`http://<CASHIER_LAN_IP>:${httpPort}/api/controller-event\`

بجسم JSON:
\`\`\`json
{
  "consoleId": "ps5-1",
  "controllersCount": 4,
  "source": "esp32-dock"
}
\`\`\`
عندما يكون العدد **1 أو 2** يتحول الجهاز تلقائياً إلى **فردي**، وعندما يكون **3 أو 4** يتحول تلقائياً إلى **مالتي**.
`;
}
