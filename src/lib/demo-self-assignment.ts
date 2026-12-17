import { tr } from "./i18n";
import { deploymentMode } from "./deployment";
import type { AssignmentPerson, ProfessionalCrew } from "./professional-assignments";
import type { State } from "./store";

const demoContractorId = "715dc720-b2dc-4d4c-9419-ddc98b25ddaa";

export function isDemoContractor(role: State["role"]) {
  return deploymentMode(import.meta.env["VITE_ROBIN_MODE"]) === "demo" && role === "contractor";
}

export function demoContractor(
  state: Pick<State, "role" | "business" | "lang">,
): AssignmentPerson | undefined {
  if (!isDemoContractor(state.role)) return undefined;

  return {
    id: demoContractorId,
    name: state.business.owner?.trim() || tr(state.lang, "Contractor"),
    contractor: true,
    self: true,
    trades: [],
  };
}

export function demoSelfAssignment(crew: ProfessionalCrew | undefined) {
  return crew?.find(({ recipient }) => recipient === demoContractorId);
}
