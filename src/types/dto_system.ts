// =====================================================================
// DTO SYSTEM — cerminan `src/handlers/health_handlers.rs`
// =====================================================================

export interface HealthOutput {
  status: string;
  database: string;
  version: string;
  uptime_secs: number;
}
