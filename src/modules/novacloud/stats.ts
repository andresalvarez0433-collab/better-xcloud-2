import { STATES } from "@utils/global";
import { BxEventBus } from "@/utils/bx-event-bus";

type GameStats = { chests: number; eliminations: number; deaths: number; matches: number };
type SavedStats = Record<string, GameStats>;

const STORAGE_KEY = "novacloud.game-stats.v1";
const EMPTY_STATS = (): GameStats => ({ chests: 0, eliminations: 0, deaths: 0, matches: 0 });

export class NovaCloudStats {
    private static panel?: HTMLElement;
    private static currentGame = "Xbox Cloud Gaming";
    private static stats: SavedStats = NovaCloudStats.load();
    private static inputMode = "Sin detectar";
    private static isRunning = false;
    private static lastInputAt = 0;

    private static load(): SavedStats {
        try {
            const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
            return data && typeof data === "object" ? data : {};
        } catch {
            return {};
        }
    }

    private static save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.stats));
        } catch {
            // Storage can be unavailable in private browsing.
        }
    }

    private static getGameName(): string {
        const titleInfo = (STATES.currentStream as any)?.titleInfo;
        return titleInfo?.product?.title || titleInfo?.details?.title || "Xbox Cloud Gaming";
    }

    private static getCurrentStats(): GameStats {
        return this.stats[this.currentGame] ||= EMPTY_STATS();
    }

    private static setInputMode(mode: string) {
        this.inputMode = mode;
        const label = this.panel?.querySelector<HTMLElement>(".nc-input");
        if (label) label.textContent = "Entrada: " + mode;
    }

    private static detectController(): boolean {
        try {
            return Array.from(navigator.getGamepads?.() || []).some(gamepad => !!gamepad?.connected);
        } catch {
            return false;
        }
    }

    private static detectKeyboard() {
        if (this.detectController()) {
            this.setInputMode("Mando conectado");
        } else {
            this.setInputMode("Teclado");
        }
    }

    private static detectMouse() {
        if (this.detectController()) {
            this.setInputMode("Mando conectado");
        } else {
            this.setInputMode("Teclado + ratón");
        }
    }

    private static render() {
        if (this.panel) return;

        const style = document.createElement("style");
        style.id = "novacloud-stats-style";
        style.textContent = `
#novacloud-stats{position:fixed;right:14px;top:90px;z-index:2147483000;width:238px;padding:12px;border:1px solid #ffffff2b;border-radius:12px;background:#10131fee;color:#fff;font:13px/1.4 Arial,sans-serif;box-shadow:0 8px 30px #0009;backdrop-filter:blur(10px)}
#novacloud-stats *{box-sizing:border-box}
#novacloud-stats .nc-hidden{display:none!important}
#novacloud-stats .nc-head{display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:14px;margin-bottom:6px}
#novacloud-stats .nc-game{color:#b8c5d9;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:5px}
#novacloud-stats .nc-input{color:#8ed7ff;font-size:11px;margin-bottom:9px}
#novacloud-stats .nc-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
#novacloud-stats button{border:1px solid #ffffff25;border-radius:7px;background:#242b3a;color:#fff;padding:7px 5px;font-size:11px;cursor:pointer}
#novacloud-stats button:hover{background:#34445f}
#novacloud-stats button b{display:block;font-size:17px;margin-top:2px}
#novacloud-stats .nc-foot{display:flex;gap:7px;margin-top:8px}
#novacloud-stats .nc-foot button{flex:1}
#novacloud-stats .nc-note{font-size:10px;color:#aab4c5;margin-top:8px}
#novacloud-stats .nc-close{border:0;background:transparent;padding:0 3px;font-size:17px}
`;
        document.documentElement.appendChild(style);

        const panel = document.createElement("section");
        panel.id = "novacloud-stats";
        panel.innerHTML = `
<div class="nc-head"><span>☁ NovaCloud Stats</span><button class="nc-close" title="Ocultar">×</button></div>
<div class="nc-game"></div><div class="nc-input">Entrada: Sin detectar</div>
<div class="nc-grid">
<button data-stat="chests">Cofres<b>0</b></button>
<button data-stat="eliminations">Eliminaciones<b>0</b></button>
<button data-stat="deaths">Muertes<b>0</b></button>
<button data-stat="matches">Partidas<b>0</b></button>
</div>
<div class="nc-foot"><button data-action="reset">Reiniciar estadísticas</button><button data-action="show">Mostrar</button></div>
<div class="nc-note">Beta: los contadores se registran manualmente. La detección automática de eventos del juego sigue en desarrollo.</div>
`;
        panel.querySelector(".nc-close")?.addEventListener("click", () => panel.classList.add("nc-hidden"));
        panel.querySelector('[data-action="show"]')?.addEventListener("click", () => panel.classList.remove("nc-hidden"));
        panel.querySelector('[data-action="reset"]')?.addEventListener("click", () => {
            if (confirm("¿Reiniciar las estadísticas de " + this.currentGame + "?")) {
                this.stats[this.currentGame] = EMPTY_STATS();
                this.save();
                this.refresh();
            }
        });
        panel.querySelectorAll<HTMLButtonElement>("[data-stat]").forEach(button => {
            button.addEventListener("click", () => {
                const key = button.dataset.stat as keyof GameStats;
                this.getCurrentStats()[key]++;
                this.save();
                this.refresh();
            });
        });
        document.documentElement.appendChild(panel);
        this.panel = panel;
        this.refresh();
    }

    private static refresh() {
        if (!this.panel) return;
        this.panel.querySelector(".nc-game")!.textContent = "Juego: " + this.currentGame;
        this.setInputMode(this.inputMode);
        const values = this.getCurrentStats();
        this.panel.querySelectorAll<HTMLButtonElement>("[data-stat]").forEach(button => {
            const key = button.dataset.stat as keyof GameStats;
            const value = button.querySelector("b");
            if (value) value.textContent = String(values[key]);
            button.style.display = key === "chests" && !this.currentGame.toLowerCase().includes("fortnite") ? "none" : "";
        });
    }

    private static onKeyDown = (event: KeyboardEvent) => {
        if (!this.isRunning || event.repeat) return;
        if (event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA"].includes(event.target.tagName))) return;
        this.detectKeyboard();
    };

    private static onMouseMove = () => {
        if (!this.isRunning || performance.now() - this.lastInputAt < 1200) return;
        this.lastInputAt = performance.now();
        this.detectMouse();
    };

    private static onGamepadConnected = () => this.isRunning && this.setInputMode("Mando conectado");
    private static onGamepadDisconnected = () => this.isRunning && this.setInputMode(this.inputMode.includes("ratón") ? "Teclado + ratón" : "Teclado");

    private static start() {
        this.currentGame = this.getGameName();
        this.isRunning = true;
        this.render();
        this.panel?.classList.remove("nc-hidden");
        this.refresh();
        if (this.detectController()) this.setInputMode("Mando conectado");
        window.addEventListener("keydown", this.onKeyDown, true);
        window.addEventListener("mousemove", this.onMouseMove, true);
        window.addEventListener("mousedown", this.onMouseMove, true);
        window.addEventListener("gamepadconnected", this.onGamepadConnected);
        window.addEventListener("gamepaddisconnected", this.onGamepadDisconnected);
    }

    private static stop() {
        this.isRunning = false;
        window.removeEventListener("keydown", this.onKeyDown, true);
        window.removeEventListener("mousemove", this.onMouseMove, true);
        window.removeEventListener("mousedown", this.onMouseMove, true);
        window.removeEventListener("gamepadconnected", this.onGamepadConnected);
        window.removeEventListener("gamepaddisconnected", this.onGamepadDisconnected);
        this.panel?.remove();
        this.panel = undefined;
        document.querySelector("#novacloud-stats-style")?.remove();
    }

    static setupEvents() {
        BxEventBus.Stream.on("state.playing", () => this.start());
        BxEventBus.Stream.on("state.stopped", () => this.stop());
    }
}
