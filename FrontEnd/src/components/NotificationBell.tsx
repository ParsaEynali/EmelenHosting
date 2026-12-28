import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import type { AppNotification } from '../types';
import { formatDate } from '../utils/format';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const previousCount = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () =>
      (
        await api.get<{
          notifications: AppNotification[];
          unreadCount: number;
        }>('/account/notifications/mine')
      ).data,
    refetchInterval: 30000,
  });
  const { data: settings } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: async () =>
      (
        await api.get<{ soundEnabled: boolean }>(
          '/account/notification-settings',
        )
      ).data,
  });
  const markAll = useMutation({
    mutationFn: async () => api.post('/account/notifications/read-all'),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const markRead = useMutation({
    mutationFn: async (id: string) =>
      api.patch(`/account/notifications/${id}/read`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    const count = data?.unreadCount ?? 0;
    if (
      previousCount.current !== null &&
      count > previousCount.current &&
      settings?.soundEnabled
    ) {
      const AudioContextClass = window.AudioContext;
      if (AudioContextClass) {
        audioRef.current?.close();
        const context = new AudioContextClass();
        audioRef.current = context;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 660;
        gain.gain.setValueAtTime(0.08, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          context.currentTime + 0.3,
        );
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.3);
        window.setTimeout(() => void context.close(), 400);
      }
    }
    previousCount.current = count;
  }, [data?.unreadCount, settings?.soundEnabled]);

  useEffect(
    () => () => {
      if (audioRef.current) {
        void audioRef.current.close();
      }
    },
    [],
  );

  return (
    <div className="notification-wrap">
      <button
        className="icon-button"
        type="button"
        aria-label="اعلان‌ها"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        🔔
        {(data?.unreadCount ?? 0) > 0 && (
          <span className="badge">{data?.unreadCount}</span>
        )}
      </button>
      {open && (
        <div className="notification-panel">
          <div className="notification-header">
            <strong>اعلان‌ها</strong>
            <button
              type="button"
              className="text-button"
              onClick={() => void markAll.mutateAsync()}
            >
              خواندن همه
            </button>
          </div>
          <div className="notification-list">
            {data?.notifications.length ? (
              data.notifications.slice(0, 8).map((notification) => (
                <button
                  type="button"
                  key={notification.id}
                  className={`notification-item ${notification.isRead ? '' : 'unread'}`}
                  onClick={() => {
                    if (!notification.isRead) {
                      void markRead.mutateAsync(notification.id);
                    }
                  }}
                >
                  <strong>{notification.title}</strong>
                  <span>{notification.message}</span>
                  <small>{formatDate(notification.createdAt)}</small>
                </button>
              ))
            ) : (
              <p className="empty-state">اعلان جدیدی ندارید.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
