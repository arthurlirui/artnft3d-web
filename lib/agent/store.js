// 持久化存储：data/agent/ 下的 JSON 文件（keys.json / ledger.json）
// 说明：适用于开发环境和单实例部署；写入失败（如只读文件系统）时自动降级为纯内存模式。
// 生产多实例部署建议替换为 Redis / 数据库（接口不变，仅替换本文件实现）。

import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data", "agent");
const KEYS_FILE = path.join(DATA_DIR, "keys.json");
const LEDGER_FILE = path.join(DATA_DIR, "ledger.json");
const MAX_LEDGER_ENTRIES = 1000;

// 借助 globalThis 单例在 dev 热重载间保持状态
const state = (globalThis.__agentApiStore ||= {
	keys: [],
	ledger: [],
	loaded: false,
	fileBacked: true,
});

function load() {
	if (state.loaded) return;
	state.loaded = true;
	try {
		if (fs.existsSync(KEYS_FILE)) {
			const parsed = JSON.parse(fs.readFileSync(KEYS_FILE, "utf8"));
			state.keys = Array.isArray(parsed.keys) ? parsed.keys : [];
		}
		if (fs.existsSync(LEDGER_FILE)) {
			const parsed = JSON.parse(fs.readFileSync(LEDGER_FILE, "utf8"));
			state.ledger = Array.isArray(parsed.ledger) ? parsed.ledger : [];
		}
	} catch (err) {
		console.warn("[agent-api] store 加载失败，降级为空数据:", err.message);
	}
}

// 原子写入：先写临时文件再 rename，避免写一半损坏数据
function atomicWrite(file, data) {
	const tmp = `${file}.tmp`;
	fs.writeFileSync(tmp, JSON.stringify(data, null, "\t"));
	fs.renameSync(tmp, file);
}

function persistKeys() {
	if (!state.fileBacked) return;
	try {
		if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
		atomicWrite(KEYS_FILE, { keys: state.keys, savedAt: new Date().toISOString() });
	} catch (err) {
		state.fileBacked = false;
		console.warn("[agent-api] keys.json 写入失败，本次会话降级为纯内存模式:", err.message);
	}
}

function persistLedger() {
	if (!state.fileBacked) return;
	try {
		if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
		atomicWrite(LEDGER_FILE, { ledger: state.ledger, savedAt: new Date().toISOString() });
	} catch (err) {
		state.fileBacked = false;
		console.warn("[agent-api] ledger.json 写入失败，本次会话降级为纯内存模式:", err.message);
	}
}

// ---------- API Keys ----------

export function saveKey(record) {
	load();
	const idx = state.keys.findIndex((k) => k.id === record.id);
	if (idx >= 0) state.keys[idx] = record;
	else state.keys.push(record);
	persistKeys();
	return record;
}

export function findKeyByHash(hash) {
	load();
	return state.keys.find((k) => k.keyHash === hash && !k.disabled) || null;
}

export function findKeyById(id) {
	load();
	return state.keys.find((k) => k.id === id && !k.disabled) || null;
}

// ---------- 积分流水 ----------
// 每条：{ ts, keyId, keyName, endpoint, cost, balanceAfter }

export function addLedgerEntry(entry) {
	load();
	state.ledger.push({ ts: new Date().toISOString(), ...entry });
	if (state.ledger.length > MAX_LEDGER_ENTRIES) {
		state.ledger = state.ledger.slice(-MAX_LEDGER_ENTRIES);
	}
	persistLedger();
}

export function getLedger(limit = 50) {
	load();
	return state.ledger.slice(-limit).reverse();
}

export function getStoreStatus() {
	load();
	return {
		fileBacked: state.fileBacked,
		keyCount: state.keys.length,
		ledgerEntries: state.ledger.length,
	};
}
