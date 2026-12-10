'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Send,
  CheckCircle2,
  X,
  MessageSquare,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

interface NotificationItem {
  shopId: string;
  shopName: string;
  ownerPhone: string;
  ownerEmail: string | null;
  reminderType: string;
  daysRemaining: number;
  expiryDate: string;
  message: string;
  whatsAppUrl: string;
  emailSent: boolean;
  alreadyNotified: boolean;
  status: 'sent' | 'pending' | 'skipped';
}

interface ReminderLogEntry {
  id: string;
  shopName: string;
  reminderType: string;
  recipient: string;
  channel: string;
  status: string;
  sentAt: string;
}

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ReminderModal({ isOpen, onClose }: ReminderModalProps) {
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<ReminderLogEntry[]>([]);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setDispatchNotice(null);
    try {
      const res = await fetch('/api/cron/reminders?preview=1');
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setRecentLogs(data.recentLogs || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadPreview();
    }
  }, [isOpen, loadPreview]);

  if (!isOpen) return null;

  const handleDispatchSweep = async () => {
    setDispatching(true);
    setDispatchNotice(null);
    try {
      const res = await fetch('/api/cron/reminders', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setRecentLogs(data.recentLogs || []);
        setDispatchNotice(
          data.dispatchedCount > 0
            ? `Dispatched ${data.dispatchedCount} new alert(s) to owners & admin.`
            : 'All expiring shops were already notified for their current milestone.'
        );
      }
    } catch (e) {
      console.error(e);
      setDispatchNotice('Failed to dispatch reminders.');
    } finally {
      setDispatching(false);
    }
  };

  const handleForceResend = async (shopId: string) => {
    setDispatching(true);
    try {
      const res = await fetch('/api/cron/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId, force: true }),
      });
      const data = await res.json();
      if (data.success) {
        setRecentLogs(data.recentLogs || []);
        setDispatchNotice('Manual alert resent and logged.');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl relative my-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 tracking-tight">
                Automated Expiry Reminders
              </h3>
              <p className="text-xs text-slate-400">
                Daily 7d / 3d / 1d / expired alerts with duplicate protection
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
            Scanning active business subscriptions and reminder logs...
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h4 className="font-bold text-sm text-slate-800">All Subscriptions Healthy!</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              No business plans are expiring in the next 7 days. Daily background sweep is active.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 bg-amber-50/70 border border-amber-200/80 p-3 rounded-2xl text-xs text-amber-900 font-semibold">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>{notifications.length} business(es) expiring within 7 days</span>
              </div>
              <button
                type="button"
                disabled={dispatching}
                onClick={handleDispatchSweep}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold text-[11px] shadow-xs flex items-center gap-1 transition-colors whitespace-nowrap"
              >
                <Send className="w-3 h-3" />
                <span>{dispatching ? 'Dispatching...' : 'Dispatch Alerts'}</span>
              </button>
            </div>

            {dispatchNotice && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold text-center">
                {dispatchNotice}
              </div>
            )}

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {notifications.map((item) => (
                <div
                  key={item.shopId}
                  className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {item.shopName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.daysRemaining <= 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.daysRemaining <= 0 ? 'Expired' : `${item.daysRemaining}d left`}
                      </span>
                      {item.alreadyNotified && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                          Alert Sent
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                      {item.ownerPhone} {item.ownerEmail ? `• ${item.ownerEmail}` : ''} • Exp:{' '}
                      {item.expiryDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      disabled={dispatching}
                      onClick={() => handleForceResend(item.shopId)}
                      title="Manual resend alert"
                      className="p-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={item.whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs whitespace-nowrap transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {recentLogs.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
              Recent Dispatch History
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-[11px] bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100"
                >
                  <span className="font-semibold text-slate-700 truncate">
                    {log.shopName} ({log.reminderType.replace('_', ' ')}) → {log.recipient}
                  </span>
                  <span className="text-slate-400 font-mono ml-2 flex-shrink-0">
                    {log.channel} •{' '}
                    {new Date(log.sentAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
