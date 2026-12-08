import { parseProposalPacket, parseReviewResponse, researchKey, type ResearchProposal, type ReviewResponse } from "./research";

type PlayerResearch = { proposal: ResearchProposal; response?: ReviewResponse };
type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

export function loadLocalResearch(storage: Storage = localStorage): PlayerResearch[] {
  const entries: unknown = JSON.parse(storage.getItem(researchKey) ?? "[]");
  if (!Array.isArray(entries)) throw new Error("The local research journal could not be read.");
  return entries;
}

export function saveLocalProposal(proposal: ResearchProposal, storage: Storage = localStorage) {
  const entries = loadLocalResearch(storage);
  const previous = entries.find(entry => entry.proposal.id === proposal.id);
  if (previous && (previous.response?.status !== "Revision Requested" || proposal.revision !== previous.proposal.revision + 1))
    throw new Error("This proposal has already been saved, or revision was not requested.");
  const next = [{ proposal }, ...entries.filter(entry => entry.proposal.id !== proposal.id)];
  storage.setItem(researchKey, JSON.stringify(next));
  return next;
}

export function importLocalProposal(packet: unknown, storage: Storage = localStorage) {
  const proposal = parseProposalPacket(packet);
  const entries = loadLocalResearch(storage);
  if (entries.some(entry => entry.proposal.id === proposal.id && JSON.stringify(entry.proposal) === JSON.stringify(proposal))) return entries;
  return saveLocalProposal(proposal, storage);
}

export function importLocalReview(packet: unknown, storage: Storage = localStorage) {
  const response = parseReviewResponse(packet);
  const entries = loadLocalResearch(storage);
  const entry = entries.find(item => item.proposal.id === response.id);
  if (!entry || entry.proposal.revision !== response.proposalRevision) throw new Error("This review does not match a proposal revision in your journal.");
  if (entry.response && entry.response.version >= response.version) {
    if (JSON.stringify(entry.response) === JSON.stringify(response)) return entries;
    throw new Error("Your journal already has this review version or a newer one.");
  }
  const next = entries.map(item => item === entry ? { ...item, response } : item);
  storage.setItem(researchKey, JSON.stringify(next));
  return next;
}
