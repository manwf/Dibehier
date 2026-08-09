import React from 'react';
import { ActivityLog } from '../types';
import { Activity } from 'lucide-react';

interface ActivityPanelProps {
  logs: ActivityLog[];
}

export const ActivityPanel: React.FC<ActivityPanelProps> = ({ logs }) => {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
        <Activity className="w-5 h-5 text-indigo-400" />
        <span>System Activity & Audit Log</span>
      </h2>

      <div className="bg-white dark:bg-[#0f0f13] border border-zinc-200 dark:border-white/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 dark:bg-[#141419] border-b border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-400 uppercase font-semibold text-[11px]">
            <tr>
              <th className="p-3">Time & Date</th>
              <th className="p-3">User</th>
              <th className="p-3">Role</th>
              <th className="p-3">Action</th>
              <th className="p-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-zinc-700 dark:text-zinc-300">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-zinc-500 italic">
                  No system activity recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((log, idx) => (
                <tr key={idx} className="hover:bg-white/[0.02]">
                  <td className="p-3 font-mono text-zinc-500 dark:text-zinc-400">
                    {log.time} <span className="text-zinc-500 text-[11px]">({log.date})</span>
                  </td>
                  <td className="p-3 font-semibold text-zinc-900 dark:text-white">{log.user}</td>
                  <td className="p-3">
                    <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded text-[11px] font-semibold border border-indigo-500/30">
                      {log.role}
                    </span>
                  </td>
                  <td className="p-3 font-bold text-indigo-300">{log.action}</td>
                  <td className="p-3 text-zinc-700 dark:text-zinc-300">{log.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
