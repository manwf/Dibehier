import React, { useState } from 'react';
import { AppData, UserAccount, StoreSettings } from '../types';
import { downloadFile, AUTO_BACKUP_KEY, saveAppData } from '../lib/storage';
import { Database, Download, Upload, RotateCcw, Clock, Send, CheckCircle2, MessageSquare, Copy, Mail, ShieldCheck } from 'lucide-react';

interface BackupPanelProps {
  appData: AppData;
  usersList: UserAccount[];
  currentUser: UserAccount;
  settings: StoreSettings;
  dailyReportText: string;
  onRestoreData: (newAppData: AppData) => void;
  onUpdateSettings: (newSettings: Partial<StoreSettings>) => void;
  onTriggerAutoReport: (isManualTest: boolean) => void;
  onLogAction: (action: string, details: string) => void;
  onRequestResetAll: () => void;
}

export const BackupPanel: React.FC<BackupPanelProps> = ({
  appData,
  usersList,
  currentUser,
  settings,
  dailyReportText,
  onRestoreData,
  onUpdateSettings,
  onTriggerAutoReport,
  onLogAction,
  onRequestResetAll,
}) => {
  const [phoneInput, setPhoneInput] = useState(settings.autoReportPhone || settings.managerPhone || '');
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId || '');
  const [telegramBotToken, setTelegramBotToken] = useState(settings.telegramBotToken || '');
  const [autoTime, setAutoTime] = useState(settings.autoReportTime || '18:00');
  const [autoPlatform, setAutoPlatform] = useState<'both' | 'whatsapp' | 'telegram'>(settings.autoReportPlatform || 'both');
  const [autoEnabled, setAutoEnabled] = useState(settings.autoReportEnabled || false);

  const handleExportFullBackup = async () => {
    try {
      const payload = {
        system: 'PharmaPro Pharmacy Management System',
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        exportedBy: currentUser.username,
        appData: appData,
        users: usersList
      };

      const jsonStr = JSON.stringify(payload, null, 2);
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `pharmapro_full_backup_${dateStr}.json`;

      const saved = await downloadFile(jsonStr, filename, 'application/json');
      if (saved) {
        onLogAction('Export Database Backup', `Exported full database backup (${appData.products.length} products, ${appData.sales.length} sales)`);
      }
    } catch (e: any) {
      alert(`Export failed: ${e.message}`);
    }
  };

  const handleRestoreFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        const parsed = JSON.parse(text);

        if (!parsed || (!parsed.appData && !parsed.products)) {
          alert('Invalid backup file format. Missing appData or products.');
          return;
        }

        const restoredData: AppData = parsed.appData || parsed;
        const prodCount = restoredData.products ? restoredData.products.length : 0;
        const salesCount = restoredData.sales ? restoredData.sales.length : 0;

        if (confirm(`⚠️ WARNING: Are you sure you want to restore this system backup?\n\nBackup Contains:\n• Products: ${prodCount}\n• Sales Records: ${salesCount}\n\nThis will replace current active memory.`)) {
          onRestoreData(restoredData);
          onLogAction('Restore Database Backup', `Restored system state from backup file (${prodCount} products)`);
          alert('✅ System database restored successfully!');
        }
      } catch (err: any) {
        alert(`Failed to parse backup JSON file: ${err.message}`);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleRestoreAutoSnapshot = () => {
    try {
      const raw = localStorage.getItem(AUTO_BACKUP_KEY);
      if (!raw) {
        alert('No local emergency snapshot found in browser storage.');
        return;
      }
      const snapshot = JSON.parse(raw);
      if (snapshot && snapshot.data && snapshot.data.products) {
        if (confirm(`Restore emergency snapshot from ${new Date(snapshot.timestamp).toLocaleString()}?`)) {
          onRestoreData(snapshot.data);
          onLogAction('Restore Emergency Snapshot', 'Restored emergency snapshot from browser storage');
          alert('↩️ Emergency snapshot restored successfully!');
        }
      } else {
        alert('Snapshot data is invalid or corrupt.');
      }
    } catch (e: any) {
      alert(`Error restoring snapshot: ${e.message}`);
    }
  };

  const handleSaveScheduleSettings = () => {
    onUpdateSettings({
      autoReportEnabled: autoEnabled,
      autoReportTime: autoTime,
      autoReportPlatform: autoPlatform,
      autoReportPhone: phoneInput,
      managerPhone: phoneInput,
      telegramChatId: telegramChatId,
      telegramBotToken: telegramBotToken
    });
    alert('✅ Automatic Daily Report settings saved!');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* SECTION 1: DISASTER RECOVERY & JSON BACKUP */}
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            <span>Disaster Recovery & System Backup</span>
          </h3>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Protect your pharmacy data against system failures, hardware crashes, or loss of device. Create full JSON database backups or restore from a previously exported file.
          </p>

          <div className="space-y-3 pt-2">
            <button
              onClick={handleExportFullBackup}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-indigo-600/20"
            >
              <Download className="w-4 h-4" /> Download Full Database Backup (.json)
            </button>

            <div className="pt-2 border-t border-zinc-200 dark:border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">Restore Database from File:</label>
              <label className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 text-xs font-semibold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer">
                <Upload className="w-4 h-4 text-indigo-400" /> Select Backup File (.json) to Restore
                <input type="file" accept=".json" onChange={handleRestoreFileSelect} className="hidden" />
              </label>
            </div>

            <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3 text-xs space-y-2 mt-3">
              <div className="flex items-center gap-1.5 font-bold text-indigo-300">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span>Emergency Auto-Snapshot</span>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                Auto-backups are continuously maintained in browser storage.
              </p>
              <button
                onClick={handleRestoreAutoSnapshot}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Last Local Snapshot
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 2: AUTOMATIC DAILY REPORT SCHEDULER */}
        <div className="bg-white dark:bg-[#0f0f13] p-5 rounded-2xl border border-zinc-200 dark:border-white/10 shadow-lg space-y-4">
          <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-400" />
            <span>Automatic Scheduled Daily Report</span>
          </h3>

          <div className="bg-indigo-950/20 border border-indigo-500/20 p-3.5 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-indigo-300 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoEnabled}
                  onChange={e => setAutoEnabled(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                />
                Enable Scheduled Daily Sharing
              </label>
              <span className={`text-[11px] px-2 py-0.5 rounded font-semibold border ${autoEnabled ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-zinc-800 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-white/10'}`}>
                {autoEnabled ? '⏰ Active' : '⏸️ Disabled'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Scheduled Time *</label>
                <input
                  type="time"
                  value={autoTime}
                  onChange={e => setAutoTime(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded p-2 font-bold"
                />
              </div>

              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Target Platform *</label>
                <select
                  value={autoPlatform}
                  onChange={e => setAutoPlatform(e.target.value as any)}
                  className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded p-2"
                >
                  <option value="both">📱 WhatsApp & Telegram</option>
                  <option value="whatsapp">💬 WhatsApp Only</option>
                  <option value="telegram">✈️ Telegram Only</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 mb-1">WhatsApp Phone Number</label>
                <input
                  type="text"
                  value={phoneInput}
                  onChange={e => setPhoneInput(e.target.value)}
                  placeholder="e.g. +251911234567"
                  className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded p-2"
                />
              </div>

              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 mb-1">Telegram Chat ID / Username</label>
                <input
                  type="text"
                  value={telegramChatId}
                  onChange={e => setTelegramChatId(e.target.value)}
                  placeholder="e.g. @Manager or Chat ID"
                  className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded p-2"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">Telegram Bot Token (Optional API Background Push)</label>
              <input
                type="password"
                value={telegramBotToken}
                onChange={e => setTelegramBotToken(e.target.value)}
                placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                className="w-full bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white rounded p-2 text-xs"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                onClick={handleSaveScheduleSettings}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer"
              >
                💾 Save Schedule
              </button>

              <button
                onClick={() => onTriggerAutoReport(true)}
                className="bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center gap-1 cursor-pointer"
              >
                ⚡ Test Auto-Share
              </button>
            </div>
          </div>

          {/* REPORT TEXT PREVIEW */}
          <div className="bg-zinc-50 dark:bg-[#141419] border border-zinc-200 dark:border-white/10 p-3 rounded-xl space-y-2">
            <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex justify-between items-center">
              <span>Daily Report Preview</span>
            </div>
            <textarea
              value={dailyReportText}
              readOnly
              rows={6}
              className="w-full bg-black/40 text-zinc-700 dark:text-zinc-300 font-mono text-xs p-2.5 rounded border border-zinc-200 dark:border-white/5 resize-none focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
