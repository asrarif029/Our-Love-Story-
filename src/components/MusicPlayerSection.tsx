import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { SongItem } from '../types/story.ts';
import { SecureImage, useSecureMediaUrl } from './SecureMedia.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatDigits, pickText } from '../i18n/translations.ts';

interface MusicPlayerSectionProps {
  songs: SongItem[];
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MusicPlayerSection({ songs }: MusicPlayerSectionProps) {
  const { lang, t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(180);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [audioError, setAudioError] = useState('');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthIntervalRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const currentTrack = songs[currentIndex] ?? null;
  const hasRealAudio = Boolean(currentTrack?.audioUrl?.trim());
  const { resolvedUrl: resolvedAudioUrl } = useSecureMediaUrl(
    hasRealAudio ? currentTrack?.audioUrl : undefined,
  );

  const stopAmbientSynth = useCallback(() => {
    if (synthIntervalRef.current !== null) {
      window.clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
  }, []);

  const startAmbientSynth = useCallback(() => {
    stopAmbientSynth();
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextCtor();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (!masterGainRef.current) {
      masterGainRef.current = ctx.createGain();
      masterGainRef.current.connect(ctx.destination);
    }
    masterGainRef.current.gain.setTargetAtTime(muted ? 0 : volume * 0.16, ctx.currentTime, 0.05);

    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ];
    let step = 0;

    const playChord = () => {
      if (!audioCtxRef.current || !masterGainRef.current) return;
      const now = audioCtxRef.current.currentTime;
      const chord = chords[step % chords.length];
      step += 1;

      chord.forEach((freq, idx) => {
        if (!audioCtxRef.current || !masterGainRef.current) return;
        const osc = audioCtxRef.current.createOscillator();
        const noteGain = audioCtxRef.current.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        noteGain.gain.setValueAtTime(0.0001, now + idx * 0.12);
        noteGain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.12 + 0.14);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 2.4);
        osc.connect(noteGain);
        noteGain.connect(masterGainRef.current);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 2.5);
      });
    };

    playChord();
    synthIntervalRef.current = window.setInterval(playChord, 2600);
  }, [muted, volume, stopAmbientSynth]);

  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        muted ? 0 : volume * 0.16,
        audioCtxRef.current.currentTime,
        0.05,
      );
    }
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  useEffect(() => {
    setCurrentTime(0);
    setAudioError('');
    if (currentTrack) {
      setDuration(currentTrack.durationSeconds || 180);
    }
    stopAmbientSynth();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
  }, [currentIndex, currentTrack?.id, stopAmbientSynth]);

  useEffect(() => {
    if (!isPlaying || hasRealAudio) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= duration) {
          if (songs.length > 1) {
            setCurrentIndex((i) => (i + 1) % songs.length);
          } else {
            setIsPlaying(false);
            stopAmbientSynth();
          }
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, hasRealAudio, duration, songs.length, stopAmbientSynth]);

  useEffect(() => {
    return () => {
      stopAmbientSynth();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [stopAmbientSynth]);

  async function togglePlay() {
    if (!currentTrack) return;
    setAudioError('');

    if (isPlaying) {
      setIsPlaying(false);
      stopAmbientSynth();
      audioRef.current?.pause();
      return;
    }

    if (hasRealAudio) {
      if (!audioRef.current || !resolvedAudioUrl) {
        setAudioError(t.music.audioPreparing);
        return;
      }
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        setAudioError(t.music.audioError);
      }
    } else {
      startAmbientSynth();
      setIsPlaying(true);
    }
  }

  function handleSeek(nextVal: number) {
    setCurrentTime(nextVal);
    if (hasRealAudio && audioRef.current) {
      audioRef.current.currentTime = nextVal;
    }
  }

  if (songs.length === 0) {
    return (
      <section id="music" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
        <div className="max-w-6xl mx-auto">
          <div className="mb-10">
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
              {t.music.kicker}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
              {t.music.title}
            </h2>
          </div>

          <div className="glass-wine rounded-2xl p-10 sm:p-12 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#24151D]/85 border border-[#D4AF70]/35 flex items-center justify-center mb-4">
              <Music className="w-5 h-5 text-[#D4AF70]" strokeWidth={1.6} />
            </div>
            <h3 className="font-serif text-2xl text-[#F4E9E9]">{t.music.emptyTitle}</h3>
            <p className="mt-2 text-sm text-[#F4E9E9]/70 max-w-md leading-relaxed">
              {t.music.emptyBody}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const trackTitle = pickText(currentTrack?.title, currentTrack?.titleBn, lang);
  const trackArtist = pickText(currentTrack?.artist, currentTrack?.artistBn, lang);

  return (
    <section id="music" className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-[#D4AF70]/15">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF70] mb-2">
            {t.music.kicker}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium text-[#F4E9E9]">
            {t.music.title}
          </h2>
        </div>

        <div className="glass-wine rounded-2xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-56 h-56 sm:w-64 sm:h-64">
              <div
                className={`w-full h-full rounded-full overflow-hidden border-4 border-[#D4AF70]/35 shadow-2xl relative ${
                  isPlaying ? 'vinyl-spinning' : ''
                }`}
              >
                <SecureImage
                  src={currentTrack?.coverUrl || ''}
                  alt={trackTitle || 'Album Artwork'}
                  fallbackTitle={trackTitle || t.music.title}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 m-auto w-10 h-10 rounded-full bg-[#24151D] border-2 border-[#D4AF70]/70"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col">
            <p className="text-xs uppercase tracking-[0.18em] text-[#E7A6B9]">
              {isPlaying ? t.music.nowPlaying : t.music.paused}
            </p>
            <h3 className="mt-1 font-serif text-3xl sm:text-4xl text-[#F4E9E9]">
              {trackTitle}
            </h3>
            <p className="mt-1 text-sm text-[#F4E9E9]/75">{trackArtist}</p>

            {hasRealAudio && resolvedAudioUrl && (
              <audio
                ref={audioRef}
                src={resolvedAudioUrl}
                onLoadedMetadata={() => {
                  if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
                    setDuration(audioRef.current.duration);
                  }
                }}
                onTimeUpdate={() => {
                  if (audioRef.current) {
                    setCurrentTime(audioRef.current.currentTime);
                  }
                }}
                onEnded={() => {
                  if (songs.length > 1) {
                    setCurrentIndex((i) => (i + 1) % songs.length);
                  } else {
                    setIsPlaying(false);
                  }
                }}
              />
            )}

            {audioError && <p className="mt-3 text-xs text-[#E7A6B9]">{audioError}</p>}

            <div className="mt-7">
              <input
                type="range"
                aria-label="Track playback progress"
                min={0}
                max={Math.max(1, Math.floor(duration))}
                value={Math.min(Math.floor(currentTime), Math.floor(duration))}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="w-full accent-[#D4AF70] cursor-pointer"
              />
              <div className="mt-1.5 flex justify-between text-xs text-[#F4E9E9]/65 tabular-nums font-mono">
                <span>{formatDigits(formatDuration(currentTime), lang)}</span>
                <span>{formatDigits(formatDuration(duration), lang)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Previous song"
                  onClick={() =>
                    setCurrentIndex((i) => (i - 1 + songs.length) % songs.length)
                  }
                  className="w-11 h-11 rounded-full bg-[#24151D]/80 border border-[#D4AF70]/25 text-[#F4E9E9] hover:text-[#D4AF70] flex items-center justify-center transition-colors"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  aria-label={isPlaying ? 'Pause music' : 'Play music'}
                  onClick={togglePlay}
                  className="w-13 h-13 rounded-full bg-gradient-to-r from-[#D4AF70] to-[#C29B59] text-[#24151D] hover:brightness-105 flex items-center justify-center shadow-lg transition-transform active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  aria-label="Next song"
                  onClick={() => setCurrentIndex((i) => (i + 1) % songs.length)}
                  className="w-11 h-11 rounded-full bg-[#24151D]/80 border border-[#D4AF70]/25 text-[#F4E9E9] hover:text-[#D4AF70] flex items-center justify-center transition-colors"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  onClick={() => setMuted((m) => !m)}
                  className="p-2 text-[#F4E9E9]/80 hover:text-[#D4AF70] min-w-[40px] min-h-[40px] flex items-center justify-center"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Volume control"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  className="w-24 accent-[#E7A6B9] cursor-pointer"
                />
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-[#D4AF70]/15 space-y-1.5">
              {songs.map((track, idx) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-4 transition-colors ${
                    idx === currentIndex
                      ? 'bg-[#24151D]/85 border border-[#D4AF70]/35 text-[#F4E9E9]'
                      : 'text-[#F4E9E9]/70 hover:bg-[#24151D]/45 hover:text-[#F4E9E9]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {pickText(track.title, track.titleBn, lang)}
                    </p>
                    <p className="text-xs text-[#F4E9E9]/55 truncate">
                      {pickText(track.artist, track.artistBn, lang)}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#D4AF70] shrink-0">
                    {formatDigits(formatDuration(track.durationSeconds), lang)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
