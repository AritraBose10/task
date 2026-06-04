export interface Invite {
  id: string;
  tokenHash: string;         // SHA-256 of raw token
  createdBy: string;         // boss uid
  usedBy: string | null;
  usedAt: number | null;
  expiresAt: number;         // Unix timestamp ms
  consumed: boolean;
}
