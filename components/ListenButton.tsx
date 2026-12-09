"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import { toSentences } from "@/lib/speech";

const SPEEDS = [1, 1.25, 1.5, 0.85] as const;
const SPEED_KEY = "decoded-listen-speed";

/** Natural-sounding voices first; the robotic defaults last. */
const PREFERRED = [/natural/i, /neural/i, /online/i, /google us english/i, /samantha/i, /ava/i, /aria/i, /jenny/i, /guy/i, /allison/i];

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const english = voices.filter((v) => /^en[-_]/i.test(v.lang));
  const us = english.filter((v) => /en[-_]us/i.test(v.lang));
  for (const pool of [us, english]) {
    for (const re of PREFERRED) {
      const hit = pool.find((v) => re.test(v.name));
      if (hit) return hit;
    }
  }
  return us[0] ?? english[0];
}

/** Reads a story aloud with the device's own voices. Free, private, and works offline on most phones. */
export function ListenButton({ parts }: { parts: string[] }) {
  const [supported, setSupported] = useState(false);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const [speed, setSpeed] = useState<number>(1);
  const [at, setAt] = useState(0);
  const sentences = useRef<string[]>([]);
  const run = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    setSupported(true);
    const saved = Number(localStorage.getItem(SPEED_KEY));
    if (SPEEDS.includes(saved as (typeof SPEEDS)[number])) setSpeed(saved);
    window.speechSynthesis.getVoices(); // starts loading voices in Chrome
    return () => window.speechSynthesis.cancel();
  }, []);

  function speakFrom(i: number, rate = speed) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const id = ++run.current;
    const voice = pickVoice(synth.getVoices());
    const next = (n: number) => {
      if (id !== run.current) return;
      if (n >= sentences.current.length) {
        setState("idle");
        setAt(0);
        return;
      }
      setAt(n);
      const u = new SpeechSynthesisUtterance(sentences.current[n]);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? "en-US";
      u.rate = rate;
      u.onend = () => next(n + 1);
      u.onerror = (e) => {
        if (e.error !== "interrupted" && e.error !== "canceled") next(n + 1);
      };
      synth.speak(u);
    };
    setState("playing");
    next(i);
  }

  function toggle() {
    const synth = window.speechSynthesis;
    if (state === "idle") {
      sentences.current = toSentences(parts);
      speakFrom(0);
    } else if (state === "playing") {
      synth.pause();
      setState("paused");
    } else {
      // Resuming is unreliable in some browsers, so restart the current sentence instead.
      speakFrom(at);
    }
  }

  function stop() {
    run.current++;
    window.speechSynthesis.cancel();
    setState("idle");
    setAt(0);
  }

  function cycleSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed as (typeof SPEEDS)[number]) + 1) % SPEEDS.length];
    setSpeed(next);
    localStorage.setItem(SPEED_KEY, String(next));
    if (state === "playing") speakFrom(at, next);
  }

  if (!supported) return null;
  const total = sentences.current.length;
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={toggle} className="btn btn-ghost py-1.5" aria-label={state === "playing" ? "Pause" : state === "paused" ? "Resume" : "Listen to this story"}>
        {state === "playing" ? <Pause className="size-4" /> : state === "paused" ? <Play className="size-4" /> : <Volume2 className="size-4" />}
        {state === "playing" ? "Pause" : state === "paused" ? "Resume" : "Listen"}
      </button>
      {state !== "idle" && (
        <>
          <button type="button" onClick={stop} className="grid size-8 place-items-center rounded-full hover:bg-chip" aria-label="Stop">
            <Square className="size-3.5" />
          </button>
          <button type="button" onClick={cycleSpeed} className="rounded-full px-2 py-1 text-xs font-semibold tabular-nums text-muted hover:bg-chip" aria-label={`Speed ${speed}x, tap to change`}>
            {speed}×
          </button>
          {total > 0 && (
            <span className="text-xs tabular-nums text-muted" aria-live="polite">
              {Math.round(((at + 1) / total) * 100)}%
            </span>
          )}
        </>
      )}
    </div>
  );
}
