import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  CalendarDays,
  Camera,
  CloudSun,
  Compass,
  FlaskConical,
  Mic,
  MicOff,
  PhoneCall,
  Radar,
  Send,
  Sprout,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import { AGRI_DOMAIN_COLORS } from '../lib/domainColors';
import {
  getSpeechRecognitionLang,
  matchVoiceCommand,
  VOICE_QUICK_COMMANDS,
  VoiceCommandIntent,
} from '../lib/voiceCommands';
import { AppLanguage } from '../types/agri';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

interface VoiceAssistantModalProps {
  open: boolean;
  lang: AppLanguage;
  onClose: () => void;
  onExecuteIntent: (intent: VoiceCommandIntent, spokenText: string) => void;
}

const QUICK_ICON_MAP: Record<Exclude<VoiceCommandIntent, 'unknown'>, React.ReactNode> = {
  'read-weather': <CloudSun className="h-6 w-6" />,
  'read-fertilizer': <FlaskConical className="h-6 w-6" />,
  'read-crop': <Sprout className="h-6 w-6" />,
  'read-points': <Award className="h-6 w-6" />,
  'open-scanner': <Camera className="h-6 w-6" />,
  'open-tips': <Sprout className="h-6 w-6" />,
  'open-calendar': <CalendarDays className="h-6 w-6" />,
  'open-yield': <Radar className="h-6 w-6" />,
  'open-field-assistant': <PhoneCall className="h-6 w-6" />,
  'open-news': <Compass className="h-6 w-6" />,
  'open-crops': <Sprout className="h-6 w-6" />,
  'open-profile': <Award className="h-6 w-6" />,
  'open-home': <Compass className="h-6 w-6" />,
  'stop-audio': <Square className="h-6 w-6" />,
};

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  open,
  lang,
  onClose,
  onExecuteIntent,
}) => {
  const { currentTrack, isPlaying, stop: stopAudio } = useAudioPlayer();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const voiceTheme = AGRI_DOMAIN_COLORS.voice;

  const getRecognitionCtor = (): SpeechRecognitionCtor | null => {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  };

  const speechSupported = Boolean(getRecognitionCtor());

  useEffect(() => {
    if (!open && recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore cleanup errors
      }
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, []);

  if (!open) return null;

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setIsListening(false);
  };

  const handleDispatchPhrase = (phrase: string) => {
    const trimmed = phrase.trim();
    if (!trimmed) return;
    const intent = matchVoiceCommand(trimmed);
    if (intent === 'unknown') {
      setFeedbackMsg(
        lang === 'bn'
          ? `"${trimmed}" বোঝা যায়নি — নিচের যেকোনো রঙিন বোতামে ট্যাপ করুন বা "আবহাওয়া বলো" বলুন।`
          : lang === 'hi'
          ? `"${trimmed}" समझ नहीं आया — नीचे किसी बटन पर टैप करें या "मौसम बताओ" बोलें।`
          : `Didn't recognize "${trimmed}". Tap any colored action below or say "Tell weather".`
      );
      return;
    }
    setFeedbackMsg(null);
    onExecuteIntent(intent, trimmed);
    onClose();
  };

  const handleStartListening = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setFeedbackMsg(
        lang === 'bn'
          ? 'এই ব্রাউজারে সরাসরি মাইক্রোফোন ভয়েস চালু নেই। নিচে লিখে কমান্ড দিন অথবা রঙিন আইকনে ট্যাপ করুন।'
          : lang === 'hi'
          ? 'इस ब्राउज़र में माइक्रोफोन वॉयस समर्थित नहीं है। नीचे लिखें या रंगीन बटन टैप करें।'
          : 'Live microphone speech input is unavailable in this browser. Type a command or tap any action below.'
      );
      return;
    }

    // Pause spoken TTS before opening mic so audio output does not feed into SpeechRecognition
    stopAudio();
    setFeedbackMsg(null);
    setTranscript('');

    try {
      const rec = new Ctor();
      rec.lang = getSpeechRecognitionLang(lang);
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      recognitionRef.current = rec;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i += 1) {
          combined += event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) hasFinal = true;
        }
        setTranscript(combined.trim());
        if (hasFinal && combined.trim()) {
          rec.stop();
          setIsListening(false);
          handleDispatchPhrase(combined.trim());
        }
      };

      rec.onerror = (evt) => {
        setIsListening(false);
        const errCode = evt?.error || '';
        setFeedbackMsg(
          errCode === 'not-allowed' || errCode === 'service-not-allowed'
            ? lang === 'bn'
              ? 'মাইক্রোফোনের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে মাইক অনুমতি দিন অথবা নিচের রঙিন বোতামে ট্যাপ করুন।'
              : lang === 'hi'
              ? 'माइक्रोफोन की अनुमति नहीं मिली। कृपया अनुमति दें या नीचे दिए बटन टैप करें।'
              : 'Microphone access was denied. Enable mic permission or tap a quick command tile below.'
            : lang === 'bn'
            ? 'কথা স্পষ্ট শোনা যায়নি, আবার চেষ্টা করুন অথবা নিচের বোতামে ট্যাপ করুন।'
            : lang === 'hi'
            ? 'आवाज़ स्पष्ट नहीं मिली, पुनः प्रयास करें या नीचे टैप करें।'
            : 'Could not hear clearly. Try again or tap any quick tile below.'
        );
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setFeedbackMsg(
        lang === 'bn'
          ? 'ভয়েস সেবা শুরু করা যায়নি। নিচের যেকোনো আইকনে ট্যাপ করে অডিও শুনুন।'
          : lang === 'hi'
          ? 'वॉयस सेवा शुरू नहीं हो सकी। नीचे किसी आइकन पर टैप करें।'
          : 'Could not start voice capture. Tap any action tile below.'
      );
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleDispatchPhrase(manualInput);
    setManualInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        lang === 'bn'
          ? 'ভয়েস কমান্ড ও অডিও সহায়ক'
          : lang === 'hi'
          ? 'वॉयस कमांड व ऑडियो सहायक'
          : 'Voice Command & Audio Assistant'
      }
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-zinc-200 bg-white shadow-2xl">
        {/* Bottom-sheet grab handle on mobile */}
        <div className="sm:hidden pt-3 pb-1">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-zinc-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${voiceTheme.iconBgClass} ${voiceTheme.iconTextClass}`}
            >
              <Volume2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900">
                {lang === 'bn'
                  ? 'কথায় কৃষি মিত্র (ভয়েস কমান্ড)'
                  : lang === 'hi'
                  ? 'बोलकर चलाएं (वॉयस कमांड)'
                  : 'Speak to Krishi Mitra (Voice Guide)'}
              </h2>
              <p className="text-xs text-zinc-600">
                {lang === 'bn'
                  ? 'মাইক্রোফোনে বলুন অথবা বড় রঙিন আইকনে ট্যাপ করে শুনুন'
                  : lang === 'hi'
                  ? 'माइक पर बोलें या बड़े रंगीन बटन पर टैप करके सुनें'
                  : 'Speak into microphone or tap any large color-coded tile below'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'bn' ? 'বন্ধ করুন' : lang === 'hi' ? 'बंद करें' : 'Close'}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Mic Trigger Panel */}
          <div
            className={`flex flex-col items-center rounded-2xl border ${voiceTheme.borderTintClass} ${voiceTheme.surfaceTintClass} p-5 text-center`}
          >
            <button
              type="button"
              onClick={handleStartListening}
              className={`flex h-20 w-20 items-center justify-center rounded-full shadow-md transition-transform active:scale-95 ${
                isListening
                  ? 'animate-pulse bg-red-600 text-white ring-4 ring-red-200'
                  : `${voiceTheme.buttonBgClass} ${voiceTheme.buttonHoverClass} text-white`
              }`}
              aria-label={
                isListening
                  ? lang === 'bn'
                    ? 'শোনা বন্ধ করুন'
                    : 'Stop listening'
                  : lang === 'bn'
                  ? 'কথা বলে কমান্ড দিন'
                  : 'Start voice command'
              }
            >
              {isListening ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
            </button>

            <p className="mt-3 text-sm sm:text-base font-bold text-zinc-900">
              {isListening
                ? lang === 'bn'
                  ? 'শুনছি... বাংলা বা ইংরেজিতে বলুন'
                  : lang === 'hi'
                  ? 'सुन रहे हैं... स्पष्ट बोलें'
                  : 'Listening... speak clearly now'
                : speechSupported
                ? lang === 'bn'
                  ? 'মাইক্রোফোনে ট্যাপ করে কথা বলুন'
                  : lang === 'hi'
                  ? 'बोलने के लिए माइक बटन दबाएं'
                  : 'Tap the Mic Button & Speak'
                : lang === 'bn'
                ? 'ট্যাপ বা টাইপ করে ভয়েস সেবা চালান'
                : lang === 'hi'
                ? 'टैप या टाइप करके वॉयस चलाएं'
                : 'Tap a Quick Action or Type Command'}
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              {lang === 'bn'
                ? 'উদাহরণ: "আবহাওয়া বলো", "রোগ স্ক্যান খোলো", "আজকের কাজ বলো", "আমার পয়েন্ট"'
                : lang === 'hi'
                ? 'उदाहरण: "मौसम बताओ", "रोग स्कैन खोलो", "आज का काम बताओ"'
                : 'Try: "Tell weather", "Open disease scanner", "Read today tasks", "My points"'}
            </p>

            {transcript && (
              <div className="mt-3 w-full max-w-md rounded-xl border border-[#0F766E]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#115E59]">
                “{transcript}”
              </div>
            )}

            {feedbackMsg && (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
                {feedbackMsg}
              </p>
            )}

            {currentTrack && isPlaying && (
              <button
                type="button"
                onClick={stopAudio}
                className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100"
              >
                <Square className="h-3.5 w-3.5 text-red-600" />
                <span>
                  {lang === 'bn'
                    ? 'চলমান অডিও থামান'
                    : lang === 'hi'
                    ? 'चलता ऑडियो रोकें'
                    : 'Stop Playing Audio'}
                </span>
              </button>
            )}
          </div>

          {/* Text fallback input */}
          <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'কথা না বললে এখানে লিখুন: যেমন "আবহাওয়া বলো" বা "রোগ স্ক্যান"...'
                  : lang === 'hi'
                  ? 'यहाँ लिखकर भी कमांड दें: जैसे "मौसम बताओ"...'
                  : 'Or type a command here, e.g. "weather" or "scanner"...'
              }
              className="min-h-[46px] flex-1 rounded-xl border border-zinc-300 bg-[#F8F9F7] px-3.5 text-sm text-zinc-900 focus:border-[#0F766E] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className={`inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl ${voiceTheme.buttonBgClass} ${voiceTheme.buttonHoverClass} px-4 text-sm font-semibold text-white`}
              aria-label={lang === 'bn' ? 'পাঠান' : lang === 'hi' ? 'चलाएं' : 'Run'}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {/* 8 Large Color-Coded Quick Action Tiles */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900">
                {lang === 'bn'
                  ? 'এক-ট্যাপ ভয়েস ও অডিও কমান্ড (রঙের কোডসহ)'
                  : lang === 'hi'
                  ? 'वन-टैप वॉयस व ऑडियो कमांड'
                  : 'One-Tap Voice & Audio Shortcuts'}
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {VOICE_QUICK_COMMANDS.map((cmd) => {
                const theme = AGRI_DOMAIN_COLORS[cmd.domain];
                return (
                  <button
                    key={cmd.intent}
                    type="button"
                    onClick={() => {
                      onExecuteIntent(cmd.intent, cmd.spokenExample[lang]);
                      onClose();
                    }}
                    className={`flex min-h-[74px] items-center gap-3.5 rounded-2xl border ${theme.borderTintClass} ${theme.surfaceTintClass} p-3.5 text-left transition-colors hover:bg-white`}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${theme.iconBgClass} ${theme.iconTextClass}`}
                    >
                      {QUICK_ICON_MAP[cmd.intent]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-zinc-900 leading-snug">
                        {cmd.label[lang]}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600 line-clamp-2">
                        {cmd.description[lang]}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
