from fastapi import FastAPI, WebSocket, WebSocketDisconnect,HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import control as ct
import numpy as np
import asyncio
import random
import json

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://tau-constructor.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Block(BaseModel):
    type: str
    params: dict


class Scheme(BaseModel):
    blocks: list[Block]


def block_to_tf(b: Block) -> ct.TransferFunction:
    k = b.params.get("K", 1)
    if b.type == "gain":
        return ct.tf([k], [1])
    if b.type == "aperiodic":
        return ct.tf([k], [b.params["T"], 1])
    if b.type == "integrator":
        return ct.tf([k], [1, 0])
    if b.type == "differentiator":
        return ct.tf([k, 0], [1])
    if b.type == "oscillatory":
        T, xi = b.params["T"], b.params["xi"]
        return ct.tf([k], [T * T, 2 * xi * T, 1])
    if b.type == "delay":
        tau = b.params["tau"]
        num, den = ct.pade(tau, 1)
        return ct.tf(num, den)
    raise ValueError(f"Unknown block: {b.type}")


# ==========================================
# МОДУЛЬ 1: АНАЛИЗ
# ==========================================
@app.post("/api/analyze")
def analyze(scheme: Scheme):
    W = ct.tf([1], [1])
    for b in scheme.blocks:
        W = ct.series(W, block_to_tf(b))
        # Проверка: ПФ должна быть правильной (степень числителя <= степень знаменателя)
        num_deg = len(W.num[0][0]) - 1
        den_deg = len(W.den[0][0]) - 1
        if num_deg > den_deg:
            raise HTTPException(
                status_code=400,
                detail="Передаточная функция неправильная (степень числителя > степень знаменателя). "
                       "Добавьте апериодическое звено или интегратор, чтобы сделать систему физически реализуемой."
            )
    omega = np.logspace(-2, 3, 500)
    resp = ct.frequency_response(W, omega)
    mag = resp.magnitude if hasattr(resp, "magnitude") else np.abs(resp)
    phase_rad = resp.phase if hasattr(resp, "phase") else np.angle(resp)

    t = np.linspace(0, 10, 500)
    t_out, y_out = ct.step_response(W, t)

    return {
        "tf_num": [float(x) for x in W.num[0][0]],
        "tf_den": [float(x) for x in W.den[0][0]],
        "omega": omega.tolist(),
        "mag_db": (20 * np.log10(np.abs(mag))).tolist(),
        "phase_deg": np.degrees(phase_rad).tolist(),
        "t": t_out.tolist(),
        "h": y_out.tolist(),
    }


# ==========================================
# МОДУЛЬ 2: УСТОЙЧИВОСТЬ
# ==========================================
class StabilityResponse(BaseModel):
    char_num: list[float]
    char_den: list[float]
    hurwitz_matrix: list[list[float]]
    hurwitz_dets: list[float]
    hurwitz_stable: bool
    mikhailov_re: list[float]
    mikhailov_im: list[float]
    mikhailov_quadrants: int
    mikhailov_stable: bool
    nyquist_re: list[float]
    nyquist_im: list[float]
    nyquist_encircles: bool
    nyquist_stable: bool
    roots_re: list[float]
    roots_im: list[float]
    verdict: str


def _det(M: list[list[float]]) -> float:
    if not M:
        return 1.0
    return float(np.linalg.det(np.array(M, dtype=float)))


def _hurwitz_matrix(den: list[float]) -> list[list[float]]:
    n = len(den) - 1
    if n <= 0:
        return []
    a = den
    M = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            k = 2 * j - i + 1
            if 0 <= k < len(a):
                M[i][j] = a[k]
    return M


@app.post("/api/stability", response_model=StabilityResponse)
def stability(scheme: Scheme):
    W_open = ct.tf([1], [1])
    for b in scheme.blocks:
        W_open = ct.series(W_open, block_to_tf(b))

    W_closed = ct.feedback(W_open, 1)
    char_den = [float(x) for x in W_closed.den[0][0]]
    char_num = [float(x) for x in W_closed.num[0][0]]
    n = len(char_den) - 1

    H = _hurwitz_matrix(char_den)
    dets = []
    for k in range(1, n + 1):
        sub = [row[:k] for row in H[:k]]
        dets.append(_det(sub))
    hurwitz_stable = bool(n > 0 and char_den[0] > 0 and all(d > 0 for d in dets))

    omega = np.linspace(0, 20, 2000)
    jw = 1j * omega
    D = np.zeros_like(jw, dtype=complex)
    for coef in char_den:
        D = D * jw + coef
    mikhailov_re = D.real.tolist()
    mikhailov_im = D.imag.tolist()

    char_roots = np.roots(char_den)
    roots_re = [float(np.real(r)) for r in char_roots]
    roots_im = [float(np.imag(r)) for r in char_roots]
    mikhailov_stable = all(r < 0 for r in roots_re)
    mikhailov_quadrants = n

    omega_n = np.logspace(-3, 4, 1000)
    num = np.polyval(W_open.num[0][0], 1j * omega_n)
    den = np.polyval(W_open.den[0][0], 1j * omega_n)
    Wj = num / den
    nyquist_re = Wj.real.tolist()
    nyquist_im = Wj.imag.tolist()

    z = Wj - (-1 + 0j)
    unwrapped_n = np.unwrap(np.angle(z))
    winding = int(round((unwrapped_n[-1] - unwrapped_n[0]) / (2 * np.pi)))
    nyquist_encircles = winding != 0

    open_roots = np.roots(W_open.den[0][0])
    P = int(np.sum(np.real(open_roots) > 0))
    Z = P - winding
    nyquist_stable = (Z == 0)

    char_roots = np.roots(char_den)
    roots_re = [float(r.real) for r in char_roots]
    roots_im = [float(r.imag) for r in char_roots]

    stable_all = hurwitz_stable and mikhailov_stable and nyquist_stable
    verdict = "Система УСТОЙЧИВА" if stable_all else "Система НЕУСТОЙЧИВА"

    return StabilityResponse(
        char_num=char_num, char_den=char_den,
        hurwitz_matrix=H, hurwitz_dets=dets, hurwitz_stable=hurwitz_stable,
        mikhailov_re=mikhailov_re, mikhailov_im=mikhailov_im,
        mikhailov_quadrants=mikhailov_quadrants, mikhailov_stable=mikhailov_stable,
        nyquist_re=nyquist_re, nyquist_im=nyquist_im,
        nyquist_encircles=nyquist_encircles, nyquist_stable=nyquist_stable,
        roots_re=roots_re, roots_im=roots_im, verdict=verdict,
    )


# ==========================================
# МОДУЛЬ 3: СИНТЕЗ РЕГУЛЯТОРА
# ==========================================
class SynthRequest(BaseModel):
    blocks: list[Block]
    controller: str
    kp: float
    ki: float
    kd: float


class SynthResponse(BaseModel):
    t: list[float]
    h: list[float]
    omega: list[float]
    mag_db: list[float]
    phase_deg: list[float]
    overshoot: float
    settling_time: float


@app.post("/api/synthesize", response_model=SynthResponse)
def synthesize(req: SynthRequest):
    W_obj = ct.tf([1], [1])
    for b in req.blocks:
        W_obj = ct.series(W_obj, block_to_tf(b))
        # Проверка: ПФ должна быть правильной
        num_deg = len(W_obj.num[0][0]) - 1
        den_deg = len(W_obj.den[0][0]) - 1
        if num_deg > den_deg:
            raise HTTPException(
                status_code=400,
                detail="Передаточная функция объекта неправильная (степень числителя > степень знаменателя). "
                       "Добавьте апериодическое звено или интегратор."
            )

    if req.controller == "P":
        W_reg = ct.tf([req.kp], [1])
    elif req.controller == "PI":
        W_reg = ct.tf([req.kp, req.ki], [1, 0])
    elif req.controller == "PID":
        W_reg = ct.tf([req.kd, req.kp, req.ki], [1, 0])
    else:
        raise ValueError("Unknown controller")

    W_open = ct.series(W_reg, W_obj)
    W_closed = ct.feedback(W_open, 1)

    omega = np.logspace(-2, 3, 500)
    resp = ct.frequency_response(W_open, omega)
    mag = resp.magnitude if hasattr(resp, "magnitude") else np.abs(resp)
    phase_rad = resp.phase if hasattr(resp, "phase") else np.angle(resp)

    t = np.linspace(0, 15, 800)
    t_out, y_out = ct.step_response(W_closed, t)

    y_steady = y_out[-1] if abs(y_out[-1]) > 1e-6 else 1.0
    overshoot = max(0.0, (np.max(y_out) - y_steady) / abs(y_steady) * 100.0)

    tolerance = 0.05 * abs(y_steady)
    settled = np.abs(y_out - y_steady) < tolerance
    settling_time = 0.0
    for i in range(len(settled) - 1, -1, -1):
        if not settled[i]:
            settling_time = t_out[i + 1] if i + 1 < len(t_out) else t_out[-1]
            break
    else:
        settling_time = t_out[0]

    return SynthResponse(
        t=t_out.tolist(), h=y_out.tolist(),
        omega=omega.tolist(),
        mag_db=(20 * np.log10(np.abs(mag))).tolist(),
        phase_deg=np.degrees(phase_rad).tolist(),
        overshoot=float(overshoot), settling_time=float(settling_time),
    )


# ==========================================
# МОДУЛЬ 4: ТРЕНАЖЁР
# ==========================================
class TrainerTask(BaseModel):
    type: str
    title: str
    description: str
    mikhailov_re: list[float]
    mikhailov_im: list[float]
    nyquist_re: list[float]
    nyquist_im: list[float]
    correct_order: int
    correct_stable: bool
    explanation: str


@app.get("/api/trainer/random", response_model=TrainerTask)
def trainer_random():
    n_blocks = random.randint(1, 3)
    blocks = []
    if random.random() > 0.3:
        blocks.append({"type": "gain", "params": {"K": round(random.uniform(0.5, 5), 1)}})
    for _ in range(n_blocks):
        ztype = random.choice(["aperiodic", "oscillatory", "integrator"])
        if ztype == "aperiodic":
            blocks.append({"type": ztype, "params": {"K": 1, "T": round(random.uniform(0.3, 3), 1)}})
        elif ztype == "oscillatory":
            blocks.append({"type": ztype, "params": {"K": 1, "T": round(random.uniform(0.5, 2), 1),
                                                     "xi": round(random.uniform(0.2, 0.8), 1)}})
        else:
            blocks.append({"type": ztype, "params": {"K": 1}})

    W_open = ct.tf([1], [1])
    for b in blocks:
        blk = Block(type=b["type"], params=b["params"])
        W_open = ct.series(W_open, block_to_tf(blk))

    W_closed = ct.feedback(W_open, 1)
    char_den = [float(x) for x in W_closed.den[0][0]]
    n = len(char_den) - 1
    char_roots = np.roots(char_den)
    stable = all(r.real < 0 for r in char_roots)

    omega_m = np.linspace(0, 10, 500)
    jw_m = 1j * omega_m
    D = np.zeros_like(jw_m, dtype=complex)
    for coef in char_den:
        D = D * jw_m + coef

    omega_n = np.logspace(-3, 3, 500)
    num = np.polyval(W_open.num[0][0], 1j * omega_n)
    den = np.polyval(W_open.den[0][0], 1j * omega_n)
    Wj = num / den

    return TrainerTask(
        type="both", title=f"Задача: система {n}-го порядка",
        description="Определите порядок системы и её устойчивость.",
        mikhailov_re=D.real.tolist(), mikhailov_im=D.imag.tolist(),
        nyquist_re=Wj.real.tolist(), nyquist_im=Wj.imag.tolist(),
        correct_order=n, correct_stable=stable,
        explanation=f"Порядок n={n}. Устойчива: {stable}."
    )


# ==========================================
# МОДУЛЬ 5: АВТОПОДБОР
# ==========================================
class AutotuneRequest(BaseModel):
    blocks: list[Block]
    controller: str
    max_overshoot: float
    max_settling: float


class AutotuneResponse(BaseModel):
    kp: float
    ki: float
    kd: float
    overshoot: float
    settling_time: float
    found: bool
    message: str


def _simulate_closed_loop(blocks: list[Block], controller: str, kp: float, ki: float, kd: float):
    W_obj = ct.tf([1], [1])
    for b in blocks:
        W_obj = ct.series(W_obj, block_to_tf(b))

    if controller == "P":
        W_reg = ct.tf([kp], [1])
    elif controller == "PI":
        W_reg = ct.tf([kp, ki], [1, 0])
    elif controller == "PID":
        W_reg = ct.tf([kd, kp, ki], [1, 0])
    else:
        raise ValueError("Unknown controller")

    W_open = ct.series(W_reg, W_obj)
    W_closed = ct.feedback(W_open, 1)
    t = np.linspace(0, 15, 500)
    t_out, y_out = ct.step_response(W_closed, t)

    y_steady = y_out[-1] if abs(y_out[-1]) > 1e-6 else 1.0
    overshoot = max(0.0, (np.max(y_out) - y_steady) / abs(y_steady) * 100.0)

    tolerance = 0.05 * abs(y_steady)
    settled = np.abs(y_out - y_steady) < tolerance
    settling_time = 0.0
    for i in range(len(settled) - 1, -1, -1):
        if not settled[i]:
            settling_time = t_out[i + 1] if i + 1 < len(t_out) else t_out[-1]
            break
    return float(overshoot), float(settling_time)


@app.post("/api/autotune", response_model=AutotuneResponse)
def autotune(req: AutotuneRequest):
    best = None
    best_score = float('inf')
    kp_range = np.arange(0.1, 10.1, 0.3)
    ki_range = np.arange(0.0, 5.1, 0.3) if req.controller in ("PI", "PID") else [0.0]
    kd_range = np.arange(0.0, 2.1, 0.3) if req.controller == "PID" else [0.0]

    for kp in kp_range:
        for ki in ki_range:
            for kd in kd_range:
                try:
                    overshoot, settling = _simulate_closed_loop(req.blocks, req.controller, float(kp), float(ki),
                                                                float(kd))
                except Exception:
                    continue
                overshoot_penalty = max(0, overshoot - req.max_overshoot) / max(req.max_overshoot, 1)
                settling_penalty = max(0, settling - req.max_settling) / max(req.max_settling, 0.1)
                score = overshoot_penalty + settling_penalty
                if overshoot <= req.max_overshoot and settling <= req.max_settling:
                    score = settling / max(req.max_settling, 0.1)
                if score < best_score:
                    best_score = score
                    best = (float(kp), float(ki), float(kd), overshoot, settling)

    if best is None:
        return AutotuneResponse(kp=1, ki=0, kd=0, overshoot=0, settling_time=0, found=False,
                                message="Не удалось подобрать.")

    kp, ki, kd, overshoot, settling = best
    found = overshoot <= req.max_overshoot and settling <= req.max_settling
    return AutotuneResponse(
        kp=kp, ki=ki, kd=kd, overshoot=overshoot, settling_time=settling, found=found,
        message=f"Kp={kp:.2f}, Ki={ki:.2f}, Kd={kd:.2f}. {'OK' if found else 'Не выполнено'}."
    )


# ==========================================
# МОДУЛЬ 6: ЖЕЛЕЗО (Виртуальная лаборатория)
# ==========================================

class HardwareHub:
    def __init__(self):
        self.clients: list[WebSocket] = []
        self.bridge: WebSocket | None = None

        self.pid_enabled = False
        self.setpoint = 1.5
        self.kp = 1.0
        self.ki = 0.5
        self.kd = 0.1

        self.integral = 0.0
        self.prev_error = 0.0
        self.dt = 0.1

    async def broadcast(self, msg: str):
        for c in self.clients[:]:
            try:
                await c.send_text(msg)
            except Exception:
                self.clients.remove(c)

    def compute_pid(self, y: float) -> float:
        error = self.setpoint - y
        self.integral += error * self.dt

        if self.ki > 0:
            max_integral = 1.0 / self.ki
            self.integral = max(-max_integral, min(max_integral, self.integral))

        deriv = (error - self.prev_error) / self.dt
        u = self.kp * error + self.ki * self.integral + self.kd * deriv
        self.prev_error = error
        return max(0.0, min(1.0, u))


hub = HardwareHub()


@app.websocket("/ws/hardware")
async def hardware_websocket(ws: WebSocket):
    await ws.accept()
    hub.clients.append(ws)

    try:
        while True:
            msg = await ws.receive_text()

            # Данные с платы
            if msg.startswith("DATA,"):
                hub.bridge = ws
                await hub.broadcast(msg)

                if hub.pid_enabled:
                    try:
                        y_val = float(msg.split(",")[1])
                        u_val = hub.compute_pid(y_val)
                        if hub.bridge:
                            await hub.bridge.send_text(f"SET,U,{u_val:.3f}")
                            # Отправляем управление и на фронтенд для графика
                            await hub.broadcast(f"DATA_U,{u_val:.3f}")
                    except ValueError:
                        pass

            # Изменение параметров PID и уставки
            elif msg.startswith("SET,SP,"):
                hub.setpoint = float(msg.split(",")[2])
                await hub.broadcast(msg)
            elif msg.startswith("SET,KP,"):
                hub.kp = float(msg.split(",")[2])
                await hub.broadcast(msg)
            elif msg.startswith("SET,KI,"):
                hub.ki = float(msg.split(",")[2])
                await hub.broadcast(msg)
            elif msg.startswith("SET,KD,"):
                hub.kd = float(msg.split(",")[2])
                await hub.broadcast(msg)
            elif msg.startswith("PID,"):
                hub.pid_enabled = msg.endswith("1")
                if hub.pid_enabled:
                    hub.integral = 0.0
                    hub.prev_error = 0.0
                await hub.broadcast(msg)

            # Прочие команды (например, SET,MODEL,...) пересылаем мосту
            else:
                if hub.bridge and hub.bridge != ws:
                    await hub.bridge.send_text(msg)
                await hub.broadcast(msg)

    except WebSocketDisconnect:
        if ws in hub.clients:
            hub.clients.remove(ws)
        if hub.bridge == ws:
            hub.bridge = None