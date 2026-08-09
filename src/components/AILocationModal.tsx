import React, { useState } from 'react';
import { StoreSettings } from '../types';
import { MapPin, Send, Sparkles, Phone, Copy, Check, X, MessageSquare, ExternalLink } from 'lucide-react';

interface AILocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StoreSettings;
  onLogAction?: (action: string, details: string) => void;
}

export const AILocationModal: React.FC<AILocationModalProps> = ({
  isOpen,
  onClose,
  settings,
  onLogAction,
}) => {
  const [phoneNumber, setPhoneNumber] = useState(settings.managerPhone || '');
  const [recipientName, setRecipientName] = useState('');
  const [note, setNote] = useState('');
  const [address, setAddress] = useState(settings.address || 'Bole Road, Near Central Hospital, Addis Ababa');
  const [googleMapsUrl, setGoogleMapsUrl] = useState(settings.googleMapsUrl || 'https://maps.google.com/?q=Bole+Road+Addis+Ababa+Pharmacy');

  const [loading, setLoading] = useState(false);
  const [generatedText, setGeneratedText] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerateText = async () => {
    setLoading(true);
    setCopied(false);

    try {
      const response = await fetch('/api/gemini/location-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneNumber,
          recipientName,
          note,
          storeName: settings.storeName || 'PharmaPro Pharmacy',
          branch: settings.branch || 'Main Branch',
          address,
          phoneNum: settings.phone || '+251 911 234 567',
          googleMapsUrl
        }),
      });

      const data = await response.json();
      if (data.success && data.textMessage) {
        setGeneratedText(data.textMessage);
        if (onLogAction) {
          onLogAction('AI Location Text', `Generated location text for ${phoneNumber || 'customer'}`);
        }
      } else {
        throw new Error(data.error || 'Failed to generate location message');
      }
    } catch (err: any) {
      console.error('Error calling AI location API:', err);
      // Fallback message creation
      let textMsg = `📍 *${(settings.storeName || 'PHARMAPRO PHARMACY').toUpperCase()} (${settings.branch || 'MAIN BRANCH'}) LOCATION*\n\n`;
      if (recipientName) textMsg += `Hello ${recipientName}! 👋\n`;
      textMsg += `Here is our exact pharmacy location and directions:\n\n`;
      textMsg += `🏢 *Store:* ${settings.storeName || 'PharmaPro Pharmacy'}\n`;
      textMsg += `📍 *Address:* ${address}\n`;
      textMsg += `📞 *Hotline:* ${settings.phone || '+251 911 234 567'}\n`;
      textMsg += `🗺️ *Google Maps:* ${googleMapsUrl}\n`;
      textMsg += `⏰ *Hours:* Mon - Sun (8:00 AM - 10:00 PM)\n`;
      if (note) textMsg += `\n💬 *Note:* ${note}\n`;
      textMsg += `\nWe look forward to serving you!`;

      setGeneratedText(textMsg);
    } finally {
      setLoading(false);
    }
  };

  const getCleanPhone = () => {
    let p = phoneNumber.replace(/[^0-9+]/g, '');
    if (p.startsWith('0')) {
      p = '251' + p.substring(1);
    }
    if (p.startsWith('+')) {
      p = p.substring(1);
    }
    return p;
  };

  const handleSendWhatsApp = () => {
    if (!generatedText) return;
    const phone = getCleanPhone();
    const url = phone
      ? `https://api.whatsapp.com/send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(generatedText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(generatedText)}`;

    window.open(url, '_blank');
    if (onLogAction) {
      onLogAction('Send Location SMS', `Dispatched location text via WhatsApp to ${phone || 'contact'}`);
    }
  };

  const handleSendSMS = () => {
    if (!generatedText) return;
    const phone = getCleanPhone();
    const smsUri = phone
      ? `sms:${phone}?body=${encodeURIComponent(generatedText)}`
      : `sms:?body=${encodeURIComponent(generatedText)}`;

    window.open(smsUri, '_self');
    if (onLogAction) {
      onLogAction('Send Location SMS', `Dispatched location SMS to ${phone || 'contact'}`);
    }
  };

  const handleCopyText = () => {
    if (!generatedText) return;
    navigator.clipboard.writeText(generatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-zinc-100 dark:bg-[#121217] border border-zinc-200 dark:border-white/10 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden text-zinc-900 dark:text-zinc-100 animate-in fade-in zoom-in-95 duration-200">
        {/* HEADER */}
        <div className="bg-gradient-to-r from-indigo-900/80 via-purple-900/60 to-zinc-900 p-4 border-b border-zinc-200 dark:border-white/10 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                <span>Send Pharmacy Location via AI Text</span>
                <span className="text-[10px] bg-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/40 font-semibold">
                  Gemini AI
                </span>
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Dispatch location, maps link & directions via SMS or WhatsApp</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-900 dark:text-white bg-white/5 hover:bg-white/10 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY */}
        <div className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          {/* INPUT FORM */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1 font-semibold flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-indigo-400" /> Recipient Phone Number
              </label>
              <input
                type="text"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+251 911 234 567"
                className="w-full bg-zinc-100 dark:bg-[#0a0a0d] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1 font-semibold">Recipient Name (Optional)</label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. John Doe"
                className="w-full bg-zinc-100 dark:bg-[#0a0a0d] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-500 dark:text-zinc-400 mb-1 font-semibold">Customer Context / Special Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Inquiring for emergency prescription pickup / parking directions"
              className="w-full bg-zinc-100 dark:bg-[#0a0a0d] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-zinc-200 dark:border-white/5">
            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1 font-semibold">Pharmacy Address / Landmark</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-zinc-100 dark:bg-[#0a0a0d] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-zinc-500 dark:text-zinc-400 mb-1 font-semibold">Google Maps Location URL</label>
              <input
                type="text"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                className="w-full bg-zinc-100 dark:bg-[#0a0a0d] border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2 text-zinc-900 dark:text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* GENERATE BUTTON */}
          <button
            onClick={handleGenerateText}
            disabled={loading}
            className="w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-zinc-900 dark:text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-indigo-600/30 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>{loading ? '✨ Generating AI Location Text...' : '✨ Generate AI Location Message'}</span>
          </button>

          {/* AI GENERATED TEXT PREVIEW */}
          {generatedText && (
            <div className="space-y-2 pt-2 animate-in fade-in duration-200">
              <div className="flex justify-between items-center text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-indigo-300 flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5" /> Prepared Location Message:
                </span>
                <button
                  onClick={handleCopyText}
                  className="text-[11px] bg-white/5 hover:bg-white/10 text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-900 dark:text-white px-2 py-1 rounded-md flex items-center gap-1 transition cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-100 dark:bg-[#08080b] border border-indigo-500/30 text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap font-sans text-xs leading-relaxed shadow-inner max-h-52 overflow-y-auto">
                {generatedText}
              </div>

              {/* ACTION DISPATCH BUTTONS */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={handleSendWhatsApp}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-600/20"
                >
                  💬 Send via WhatsApp
                </button>

                <button
                  onClick={handleSendSMS}
                  className="bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md shadow-sky-600/20"
                >
                  📱 Send via SMS Text
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
