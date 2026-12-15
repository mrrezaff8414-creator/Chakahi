import { useState, useEffect, useRef, useCallback } from 'react';
import type {
  OnlineGameType,
  OnlineRoomState,
  OnlineVariant,
  ServerWsMessage,
} from '../types/online';

const CLIENT_ID_KEY = 'mench_online_client_id_v1';

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function useOnlineRoom() {
  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [wsStatus, setWsStatus] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [room, setRoom] = useState<OnlineRoomState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const activeCodeRef = useRef<string | null>(null);
  const pendingPayloadsRef = useRef<Record<string, unknown>[]>([]);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    setWsStatus('connecting');

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (unmountedRef.current) {
        ws.close();
        return;
      }
      setWsStatus('open');

      if (activeCodeRef.current) {
        ws.send(
          JSON.stringify({
            type: 'room_reconnect',
            clientId,
            code: activeCodeRef.current,
          })
        );
      }

      while (pendingPayloadsRef.current.length > 0) {
        const next = pendingPayloadsRef.current.shift();
        if (next) {
          ws.send(JSON.stringify(next));
        }
      }
    };

    ws.onmessage = (evt) => {
      let data: ServerWsMessage;
      try {
        data = JSON.parse(evt.data as string) as ServerWsMessage;
      } catch {
        return;
      }

      if (data.type === 'room_state') {
        activeCodeRef.current = data.room.code;
        setRoom(data.room);
        setError(null);
      } else if (data.type === 'room_error') {
        setError(data.message);
      } else if (data.type === 'room_left') {
        activeCodeRef.current = null;
        setRoom(null);
      }
    };

    ws.onclose = () => {
      if (unmountedRef.current) return;
      setWsStatus('closed');
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = setTimeout(() => {
        connect();
      }, 1500);
    };

    ws.onerror = () => {
      // handled by onclose reconnect
    };
  }, [clientId]);

  useEffect(() => {
    unmountedRef.current = false;
    connect();

    const pingInterval = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    return () => {
      unmountedRef.current = true;
      clearInterval(pingInterval);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const sendMessage = useCallback(
    (payload: Record<string, unknown>) => {
      const fullPayload = { ...payload, clientId };
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(fullPayload));
      } else {
        pendingPayloadsRef.current.push(fullPayload);
        connect();
      }
    },
    [clientId, connect]
  );

  const createRoom = useCallback(
    (opts: {
      playerName: string;
      gameType: OnlineGameType;
      variant: OnlineVariant;
      isQuick?: boolean;
    }) => {
      setError(null);
      sendMessage({
        type: 'room_create',
        playerName: opts.playerName,
        gameType: opts.gameType,
        variant: opts.variant,
        isQuick: Boolean(opts.isQuick),
      });
    },
    [sendMessage]
  );

  const joinRoom = useCallback(
    (opts: { playerName: string; code: string }) => {
      setError(null);
      sendMessage({
        type: 'room_join',
        playerName: opts.playerName,
        code: opts.code.trim(),
      });
    },
    [sendMessage]
  );

  const startRoom = useCallback(
    (code: string, fillWithBots: boolean) => {
      setError(null);
      sendMessage({
        type: 'room_start',
        code,
        fillWithBots,
      });
    },
    [sendMessage]
  );

  const leaveRoom = useCallback(() => {
    const code = activeCodeRef.current;
    activeCodeRef.current = null;
    setRoom(null);
    setError(null);
    if (code) {
      sendMessage({ type: 'room_leave', code });
    }
  }, [sendMessage]);

  const rollDice = useCallback(
    (code: string) => {
      sendMessage({ type: 'game_roll', code });
    },
    [sendMessage]
  );

  const selectPiece = useCallback(
    (code: string, pieceId: number) => {
      sendMessage({ type: 'game_select_piece', code, pieceId });
    },
    [sendMessage]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    clientId,
    wsStatus,
    room,
    error,
    clearError,
    createRoom,
    joinRoom,
    startRoom,
    leaveRoom,
    rollDice,
    selectPiece,
  };
}
