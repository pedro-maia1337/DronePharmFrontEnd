export const SIMULATION_SPEEDS = [1, 5, 10, 20, 50, 100];
export const DEFAULT_SIMULATION_SPEED = 10;

const STORAGE_KEY = "dronepharm.velocidade-simulacao";

/** Última velocidade escolhida neste navegador. */
export function loadSimulationSpeed(): number {
  try {
    const stored = Number(window.localStorage.getItem(STORAGE_KEY));
    return SIMULATION_SPEEDS.includes(stored) ? stored : DEFAULT_SIMULATION_SPEED;
  } catch {
    return DEFAULT_SIMULATION_SPEED;
  }
}

export function saveSimulationSpeed(speed: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(speed));
  } catch {
    // Sem armazenamento local, a escolha vale só para esta visita.
  }
}

function formatDuration(minutes: number): string {
  return minutes < 1
    ? `${Math.max(1, Math.round(minutes * 60))} s`
    : `${Math.round(minutes)} min`;
}

/** Ex.: "10x (cerca de 7 min)". Sem a duração da rota, só a velocidade. */
export function formatSimulationSpeed(speed: number, routeMinutes: number | null): string {
  const label = speed === 1 ? "1x, tempo real" : `${speed}x`;
  return routeMinutes === null
    ? label
    : `${label} (cerca de ${formatDuration(routeMinutes / speed)})`;
}
