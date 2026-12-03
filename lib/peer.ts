import type Peer from "peerjs";
import type { DataConnection, MediaConnection } from "peerjs";

export type PhotoEffectId =
  | "natural"
  | "vintage-warm"
  | "bw-classic"
  | "soft-pink"
  | "retro-ccd"
  | "film-fade";

export type PeerSignalMessage =
  | { type: "start" }
  | { type: "photo"; index: number; image: string }
  | { type: "effect"; effect: PhotoEffectId }
  | { type: "retake" }
  | { type: "reset" }
  | { type: "ping" };

export interface PeerCallbacks {
  onOpen?: (peerId: string) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
  onRemoteStream?: (stream: MediaStream) => void;
  onData?: (data: PeerSignalMessage) => void;
  onError?: (errMessage: string) => void;
}

const PEER_CONFIG = {
  host: "0.peerjs.com",
  port: 443,
  secure: true,
  path: "/",
  debug: 1,
};

function setupDataConnection(
  conn: DataConnection,
  callbacks: PeerCallbacks,
  activeConnRef: { current: DataConnection | null }
) {
  activeConnRef.current = conn;

  conn.on("open", () => {
    callbacks.onConnected?.();
  });

  conn.on("data", (raw) => {
    if (raw && typeof raw === "object" && "type" in raw) {
      callbacks.onData?.(raw as PeerSignalMessage);
    }
  });

  conn.on("close", () => {
    activeConnRef.current = null;
    callbacks.onDisconnected?.();
  });

  conn.on("error", (err) => {
    callbacks.onError?.(err?.message || "Connection error");
  });
}

function setupMediaConnection(
  call: MediaConnection,
  callbacks: PeerCallbacks,
  activeCallRef: { current: MediaConnection | null }
) {
  activeCallRef.current = call;

  call.on("stream", (remoteStream) => {
    callbacks.onRemoteStream?.(remoteStream);
  });

  call.on("close", () => {
    activeCallRef.current = null;
  });

  call.on("error", (err) => {
    callbacks.onError?.(err?.message || "Video stream error");
  });
}

export async function createHostPeer(
  code: string,
  localStream: MediaStream,
  callbacks: PeerCallbacks
) {
  const { default: PeerClass } = await import("peerjs");
  const hostId = `otherhalf-${code.toUpperCase()}`;

  const peer = new PeerClass(hostId, PEER_CONFIG);
  const activeConnRef: { current: DataConnection | null } = { current: null };
  const activeCallRef: { current: MediaConnection | null } = { current: null };

  peer.on("open", (id) => {
    callbacks.onOpen?.(id);
  });

  peer.on("connection", (conn) => {
    setupDataConnection(conn, callbacks, activeConnRef);
  });

  peer.on("call", (call) => {
    call.answer(localStream);
    setupMediaConnection(call, callbacks, activeCallRef);
  });

  peer.on("error", (err: { type?: string; message?: string }) => {
    if (err.type === "unavailable-id") {
      callbacks.onError?.("Room ini sudah dipakai host lain. Buat room baru!");
    } else {
      callbacks.onError?.(err.message || "Gagal menghubungkan ke PeerJS server.");
    }
  });

  return {
    peer,
    send: (msg: PeerSignalMessage) => {
      if (activeConnRef.current && activeConnRef.current.open) {
        activeConnRef.current.send(msg);
      }
    },
    destroy: () => {
      activeConnRef.current?.close();
      activeCallRef.current?.close();
      peer.destroy();
    },
  };
}

export async function joinPeer(
  code: string,
  localStream: MediaStream,
  callbacks: PeerCallbacks
) {
  const { default: PeerClass } = await import("peerjs");
  const hostId = `otherhalf-${code.toUpperCase()}`;
  const randomSuffix = Math.random().toString(36).substring(2, 7);
  const guestId = `otherhalf-${code.toUpperCase()}-${randomSuffix}`;

  const peer: Peer = new PeerClass(guestId, PEER_CONFIG);
  const activeConnRef: { current: DataConnection | null } = { current: null };
  const activeCallRef: { current: MediaConnection | null } = { current: null };

  peer.on("open", (id) => {
    callbacks.onOpen?.(id);

    const conn = peer.connect(hostId, { reliable: true });
    setupDataConnection(conn, callbacks, activeConnRef);

    const call = peer.call(hostId, localStream);
    if (call) {
      setupMediaConnection(call, callbacks, activeCallRef);
    }
  });

  peer.on("call", (incomingCall) => {
    incomingCall.answer(localStream);
    setupMediaConnection(incomingCall, callbacks, activeCallRef);
  });

  peer.on("error", (err: { type?: string; message?: string }) => {
    if (err.type === "peer-unavailable") {
      callbacks.onError?.(`Bestie lu belum masuk, suruh dia masukin code ini: ${code}`);
    } else {
      callbacks.onError?.(err.message || "Gagal connect ke room.");
    }
  });

  return {
    peer,
    send: (msg: PeerSignalMessage) => {
      if (activeConnRef.current && activeConnRef.current.open) {
        activeConnRef.current.send(msg);
      }
    },
    destroy: () => {
      activeConnRef.current?.close();
      activeCallRef.current?.close();
      peer.destroy();
    },
  };
}
