"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { toSentences } from "@/lib/speech";

const SPEEDS = [1, 1.25, 1.5, 0.85] as const;
const SPEED_KEY = "decoded-listen-speed";
/** Rough speaking pace, used to show a time for the device voice, which doesn't report one. */
const CHARS_PER_SECOND = 15;

function savedSpeed(): number {
  const saved = Number(typeof window === "undefined" ? 1 : localStorage.getItem(SPEED_KEY));
  return SPEEDS.includes(saved as (typeof SPEEDS)[number]) ? saved : 1;
}
const nextSpeed = (s: number) => SPEEDS[(SPEEDS.indexOf(s as (typeof SPEEDS)[number]) + 1) % SPEEDS.length];
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

/**
 * Listen to a story. Uses the narrated recording when the story has one (a natural voice made on the
 * briefing PC), and the device's own voice otherwise. Both show a progress bar you can tap to jump around.
 */
export function ListenButton({ parts, audioUrl, audioSeconds, note }: { parts: string[]; audioUrl?: string | null; audioSeconds?: number | null; note?: string }) {
  return audioUrl ? <AudioPlayer src={audioUrl} seconds={audioSeconds ?? 0} note={note} /> : <SpeechPlayer parts={parts} />;
}

function AudioPlayer({ src, seconds, note }: { src: string; seconds: number; note?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(seconds);
  const [speed, setSpeed] = useState(1);

  useEffect(() => setSpeed(savedSpeed()), []);
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed;
  }, [speed]);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    setStarted(true);
    if (a.paused) void a.play();
    else a.pause();
  };

  return (
    <Player
      started={started}
      playing={playing}
      progress={duration ? time / duration : 0}
      left={clock(time)}
      right={clock(duration)}
      idleLabel={`Listen · ${clock(duration)}`}
      speed={speed}
      note={note}
      onToggle={toggle}
      onSeek={(p) => {
        if (audio.current && duration) audio.current.currentTime = p * duration;
        setTime(p * duration);
      }}
      onBack={() => {
        if (audio.current) audio.current.currentTime = Math.max(0, audio.current.currentTime - 10);
      }}
      onSpeed={() => {
        const s = nextSpeed(speed);
        setSpeed(s);
        localStorage.setItem(SPEED_KEY, String(s));
      }}
    >
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
      />
    </Player>
  );
}

/** Fallback for stories without a recording yet: the device voice, one sentence at a time, with a real pause. */
function SpeechPlayer({ parts }: { parts: string[] }) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const [speed, setSpeed] = useState(1);
  const [at, setAt] = useState(0); // sentence index
  const [charInSentence, setCharInSentence] = useState(0);
  const sentences = useRef<string[]>(toSentences(parts));
  const run = useRef(0);

  const lengths = sentences.current.map((s) => s.length + 1);
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  const done = lengths.slice(0, at).reduce((a, b) => a + b, 0) + charInSentence;

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setSupported(true);
    setSpeed(savedSpeed());
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, []);

  function speakFrom(i: number, rate = speed) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const id = ++run.current;
    const voices = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const voice = voices.find((v) => /natural|neural|online|google us english|samantha|ava|aria|jenny/i.test(v.name)) ?? voices.find((v) => /en[-_]us/i.test(v.lang)) ?? voices[0];
    const next = (n: number) => {
      if (id !== run.current) return;
      if (n >= sentences.current.length) {
        setState("idle");
        setAt(0);
        setCharInSentence(0);
        return;
      }
      setAt(n);
      setCharInSentence(0);
      const u = new SpeechSynthesisUtterance(sentences.current[n]);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? "en-US";
      u.rate = rate;
      u.onboundary = (e) => id === run.current && setCharInSentence(e.charIndex);
      u.onend = () => next(n + 1);
      u.onerror = (e) => e.error !== "interrupted" && e.error !== "canceled" && next(n + 1);
      synth.speak(u);
    };
    setState("playing");
    next(i);
  }

  function toggle() {
    const synth = window.speechSynthesis;
    if (state === "idle") speakFrom(0);
    else if (state === "playing") {
      synth.pause();
      setState("paused");
    } else {
      // Pick up mid-sentence; if this browser can't resume (some phones), restart the current sentence.
      synth.resume();
      setState("playing");
      setTimeout(() => {
        if (!synth.speaking || synth.paused) speakFrom(at);
      }, 350);
    }
  }

  if (!supported) return null;
  const secs = (n: number) => n / CHARS_PER_SECOND / speed;
  return (
    <Player
      started={state !== "idle" || at > 0}
      playing={state === "playing"}
      progress={done / total}
      left={clock(secs(done))}
      right={clock(secs(total))}
      idleLabel="Listen"
      speed={speed}
      note="Device voice"
      onToggle={toggle}
      onSeek={(p) => {
        let acc = 0;
        let i = 0;
        while (i < lengths.length - 1 && acc + lengths[i] <= p * total) acc += lengths[i++];
        speakFrom(i);
      }}
      onBack={() => speakFrom(Math.max(0, at - 1))}
      onSpeed={() => {
        const s = nextSpeed(speed);
        setSpeed(s);
        localStorage.setItem(SPEED_KEY, String(s));
        if (state === "playing") speakFrom(at, s);
      }}
    />
  );
}

/** The shared player: a Listen button that grows into play/pause, a draggable progress bar, times and speed. */
function Player(p: {
  started: boolean;
  playing: boolean;
  progress: number;
  left: string;
  right: string;
  idleLabel: string;
  speed: number;
  note?: string;
  onToggle: () => void;
  onSeek: (fraction: number) => void;
  onBack: () => void;
  onSpeed: () => void;
  children?: ReactNode;
}) {
  const pct = Math.min(100, Math.max(0, p.progress * 100));
  if (!p.started)
    return (
      <div className="flex items-center gap-2">
        {p.children}
        <button type="button" onClick={p.onToggle} className="btn btn-ghost py-1.5" aria-label="Listen to this story">
          <Volume2 className="size-4" /> {p.idleLabel}
        </button>
      </div>
    );
  return (
    <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:min-w-[22rem]">
      {p.children}
      <button type="button" onClick={p.onToggle} className="grid size-9 shrink-0 place-items-center rounded-full bg-signal text-white hover:opacity-90" aria-label={p.playing ? "Pause" : "Play"}>
        {p.playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
      </button>
      <button type="button" onClick={p.onBack} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-chip" aria-label="Back 10 seconds">
        <RotateCcw className="size-4" />
      </button>
      <div className="min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(pct * 10)}
          onChange={(e) => p.onSeek(Number(e.target.value) / 1000)}
          aria-label="Listening progress"
          className="listen-range w-full"
          style={{ background: `linear-gradient(to right, var(--signal) ${pct}%, var(--line) ${pct}%)` }}
        />
        <div className="flex justify-between text-[11px] tabular-nums text-muted">
          <span>{p.left}</span>
          {p.note && <span className="truncate px-2">{p.note}</span>}
          <span>{p.right}</span>
        </div>
      </div>
      <button type="button" onClick={p.onSpeed} className="shrink-0 rounded-full px-2 py-1 text-xs font-semibold tabular-nums text-muted hover:bg-chip" aria-label={`Speed ${p.speed}x, tap to change`}>
        {p.speed}×
      </button>
    </div>
  );
}
