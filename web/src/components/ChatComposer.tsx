// Sthamly AI web: chat ka neeche wala likhne ka dabba (composer). State ChatPage mein hi hai;
// yahan sirf dikhana aur chhote events hain. Behaviour ChatPage jaisa hi rehta hai.

import { Suspense, lazy, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { ComposerChip, ComposerPlus, type ComposerPlusHandle } from "./ComposerPlus";
import { LiveSpeechButton, liveSpeechSupported } from "../voice/LiveSpeechButton";
import { LevelWave } from "../voice/LevelWave";
import type { Attachment } from "../lib/attachment";
import { MAX_INPUT_CHARS } from "../lib/chatUtils";

const PushToTalkButton = lazy(() =>
  import("../voice/PushToTalkButton").then((m) => ({ default: m.PushToTalkButton })),
);

export interface ChatComposerProps {
  input: string;
  onInput: (text: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onStop: () => void;
  placeholder: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  composerPlusRef: RefObject<ComposerPlusHandle | null>;
  attachment: Attachment | null;
  onClearAttachment: () => void;
  onFile: (file: File) => void;
  modeLabel: string;
  sending: boolean;
  canSend: boolean;
  guestBlocked: boolean;
  isGuest: boolean;
  isMember: boolean;
  ready: boolean;
  onVoiceAutoSend: (text: string) => void;
  onMicError: (message: string, code?: string) => void;
  onTranscript: (text: string) => void;
  getAccessToken: () => Promise<string | null>;
}

export function ChatComposer(props: ChatComposerProps) {
  const {
    input,
    onInput,
    onKeyDown,
    onSubmit,
    onStop,
    placeholder,
    textareaRef,
    composerPlusRef,
    attachment,
    onClearAttachment,
    onFile,
    modeLabel,
    sending,
    canSend,
    guestBlocked,
    isGuest,
    isMember,
    ready,
    onVoiceAutoSend,
    onMicError,
    onTranscript,
    getAccessToken,
  } = props;

  // Bolte waqt upar poori chaudai par awaaz ki lines dikhti hain; textbox aur bhejne ka button waise hi rehte hain.
  const [voiceOn, setVoiceOn] = useState(false);
  const voiceLevelRef = useRef<() => number>(() => 0);
  // Bolte waqt bhejne ka button chalu rehta hai; dabaye to sunna band hokar bola hua bhej diya jaata hai.
  const voiceSendRef = useRef<(() => void) | null>(null);
  const readVoiceLevel = useRef(() => voiceLevelRef.current()).current;

  // Textarea apne-aap nahi badhta. Har badlaav par height ko reset karke content ke barabar karte hain।
  // CSS ki max-height (200px) ke baad textarea scroll karta hai।
  useLayoutEffect(() => {
    fitTextarea(textareaRef.current);
  }, [input, textareaRef]);

  return (
    <form
      className="composer-form"
      onSubmit={(event) => {
        if (voiceOn && voiceSendRef.current) {
          event.preventDefault();
          voiceSendRef.current();
          return;
        }
        onSubmit(event);
      }}
    >
      <div className="composer-box">
        {attachment !== null && <ComposerChip attachment={attachment} onClear={onClearAttachment} />}
        {voiceOn && <LevelWave getLevel={readVoiceLevel} />}
        <div className="composer-row">
          <ComposerPlus
            ref={composerPlusRef}
            modeLabel={modeLabel}
            disabled={sending || guestBlocked}
            isGuest={isGuest}
            onFile={onFile}
          />
          <textarea
            ref={textareaRef}
            className="composer-input"
            rows={1}
            value={input}
            onChange={(e) => onInput(e.target.value)}
            onKeyDown={onKeyDown}
            // Blur par focus wali बड़ी ऊँचाई hatti hai: naye sire se naap, taaki chhota ho jaaye.
            onBlur={(e) => {
              const el = e.currentTarget;
              requestAnimationFrame(() => fitTextarea(el));
            }}
            placeholder={placeholder}
            maxLength={MAX_INPUT_CHARS}
            disabled={guestBlocked}
            aria-label="संदेश"
            name="sthamly-message"
            autoComplete="off"
            autoCorrect="on"
            autoCapitalize="sentences"
            data-form-type="other"
            data-lpignore="true"
          />

          {isMember && (
            <span className="composer-mic">
              {liveSpeechSupported() ? (
                <LiveSpeechButton
                  value={input}
                  onChange={onInput}
                  onAutoSend={onVoiceAutoSend}
                  onError={onMicError}
                  disabled={!ready || sending}
                  onListeningChange={setVoiceOn}
                  levelRef={voiceLevelRef}
                  sendRef={voiceSendRef}
                />
              ) : (
                <Suspense fallback={null}>
                  <PushToTalkButton
                    getToken={() => getAccessToken()}
                    onTranscript={onTranscript}
                    onError={onMicError}
                    disabled={!ready || sending}
                  />
                </Suspense>
              )}
            </span>
          )}

          {sending ? (
            <button type="button" className="composer-action" onClick={onStop} aria-label="रोकें" title="रोकें">
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" />
              </svg>
            </button>
          ) : (
            <button
              type="submit"
              className="composer-action"
              disabled={!canSend && !voiceOn}
              aria-label="भेजें"
              title="भेजें"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                focusable="false"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

// Textarea ki ऊँचाई content ke hisaab se: pehle auto, phir scrollHeight. CSS min-height focus ke saath badalti hai.
function fitTextarea(el: HTMLTextAreaElement | null): void {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
