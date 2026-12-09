/**
 * npm run audio:generate
 * Narrates new stories with Kokoro (an open-source voice model that runs on this PC), saves an MP3 for each
 * in Supabase Storage, and clears audio older than KEEP_DAYS. Safe to run every briefing: it only does
 * stories that don't have audio yet, a limited number per run, and never stops the briefing on errors.
 */
import { Mp3Encoder } from "@breezystack/lamejs";
import { KokoroTTS } from "kokoro-js";
import { feedDate } from "../lib/dates";
import { chunk, narrationSections } from "../lib/narration";
import { scriptAdminClient } from "../lib/store";

const VOICE = (process.env.STORY_VOICE || "af_heart") as "af_heart";
const MAX_PER_RUN = Number(process.env.AUDIO_MAX_PER_RUN || 12);
const KEEP_DAYS = 14;
const BUCKET = "story-audio";
const KBPS = 64;
const PAUSE = { sentence: 0.18, section: 0.55 };

function silence(seconds: number, rate: number) {
  return new Float32Array(Math.round(seconds * rate));
}

function concat(parts: Float32Array[]) {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

function toMp3(samples: Float32Array, rate: number): Buffer {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) pcm[i] = Math.max(-1, Math.min(1, samples[i])) * 0x7fff;
  const enc = new Mp3Encoder(1, rate, KBPS);
  const out: Uint8Array[] = [];
  for (let i = 0; i < pcm.length; i += 1152) {
    const buf = enc.encodeBuffer(pcm.subarray(i, i + 1152));
    if (buf.length) out.push(new Uint8Array(buf));
  }
  const end = enc.flush();
  if (end.length) out.push(new Uint8Array(end));
  return Buffer.concat(out);
}

async function main() {
  const db = scriptAdminClient();
  if (!db) return console.log("Supabase isn't configured in .env.local. Skipping audio.");

  // Clear out old audio first so storage stays small.
  const cutoff = feedDate(new Date(Date.now() - KEEP_DAYS * 86400_000));
  const { data: old } = await db.from("stories").select("id, feed_date").not("audio_url", "is", null).lt("feed_date", cutoff);
  if (old?.length) {
    await db.storage.from(BUCKET).remove(old.map((s) => `${s.feed_date}/${s.id}.mp3`));
    await db.from("stories").update({ audio_url: null, audio_seconds: null }).in("id", old.map((s) => s.id));
    console.log(`Removed audio for ${old.length} stories older than ${KEEP_DAYS} days.`);
  }

  const since = feedDate(new Date(Date.now() - 86400_000));
  const { data: todo } = await db
    .from("stories")
    .select("id, feed_date, headline_plain, tldr, simple, why_it_matters")
    .is("audio_url", null)
    .gte("feed_date", since)
    .order("feed_date", { ascending: false })
    .order("importance", { ascending: false })
    .limit(MAX_PER_RUN);
  if (!todo?.length) return console.log("Every recent story already has audio.");

  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
  let made = 0;
  for (const s of todo) {
    try {
      let rate = 24000;
      const parts: Float32Array[] = [];
      for (const section of narrationSections(s as Parameters<typeof narrationSections>[0])) {
        for (const piece of chunk(section)) {
          const audio = await tts.generate(piece, { voice: VOICE });
          rate = audio.sampling_rate;
          parts.push(audio.audio, silence(PAUSE.sentence, rate));
        }
        parts.push(silence(PAUSE.section, rate));
      }
      const samples = concat(parts);
      const path = `${s.feed_date}/${s.id}.mp3`;
      const { error: upErr } = await db.storage.from(BUCKET).upload(path, toMp3(samples, rate), { contentType: "audio/mpeg", upsert: true, cacheControl: "31536000" });
      if (upErr) throw upErr;
      const { data: pub } = db.storage.from(BUCKET).getPublicUrl(path);
      const seconds = Math.round((samples.length / rate) * 10) / 10;
      await db.from("stories").update({ audio_url: pub.publicUrl, audio_seconds: seconds }).eq("id", s.id);
      made++;
      console.log(`Narrated (${seconds}s): ${s.headline_plain.slice(0, 70)}`);
    } catch (e) {
      console.warn(`Couldn't narrate one story (${e instanceof Error ? e.message : e}). It'll be retried next run.`);
    }
  }
  console.log(`Made audio for ${made} of ${todo.length} stories.`);
}

main();
