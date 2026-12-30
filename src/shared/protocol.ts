/** What browsers and the introduction server say to each other. The game itself never goes in here. */

/** Something one browser wants another to have. The server passes it on unread. */
export type Signal =
  | { sdp: { type: 'offer' | 'answer'; sdp: string } }
  | { ice: { candidate: string; sdpMid: string | null; sdpMLineIndex: number | null } }
  /** They couldn't reach each other directly, so messages come this way instead */
  | { relay: string }

export type ToServer =
  /** Opens a lobby, or takes back one this browser had */
  | { t: 'host'; code?: string; secret?: string }
  | { t: 'join'; code: string }
  /** Lists the lobby for people on the same internet connection, or takes it off again if players is -1 */
  | { t: 'near'; name: string; players: number }
  /** `to` is a guest's number. Guests can only write to their host, so theirs is ignored. */
  | { t: 'to'; to: number; data: Signal }

export type FromServer =
  | { t: 'hosting'; code: string; secret: string }
  | { t: 'joined' }
  | { t: 'from'; from: number; data: Signal }
  /** A guest closed their connection to the server. They may still be connected to the host. */
  | { t: 'gone'; from: number }
  | { t: 'error'; text: string }

/** A lobby on the same internet connection. `name` is whoever opened it, or empty. */
export interface Nearby { code: string; name: string; players: number }

export const MAX_MESSAGE = 96 * 1024
