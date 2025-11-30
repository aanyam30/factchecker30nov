// screens/voice.js
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
} from "react-native";
import * as Device from "expo-device";

let Voice; // only import on native platforms
if (Platform.OS !== "web") {
  Voice = require("@react-native-community/voice").default;
}

export default function VoiceComp() {
  const [isListening, setIsListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [finalText, setFinalText] = useState("");
  const [error, setError] = useState("");

  const webRecRef = useRef(null);

  // ---------- Native listeners ----------
  useEffect(() => {
    if (Platform.OS === "web" || !Voice) return;

    Voice.onSpeechStart = () => setError("");
    Voice.onSpeechEnd = () => setIsListening(false);
    Voice.onSpeechError = (e) => {
      setError(String(e?.error?.message || e?.message || "Speech error"));
      setIsListening(false);
    };
    Voice.onSpeechPartialResults = (e) => {
      const txt = (e.value && e.value[0]) || "";
      setPartial(txt);
    };
    Voice.onSpeechResults = (e) => {
      const txt = (e.value && e.value[0]) || "";
      setFinalText((prev) => (prev ? prev + " " + txt : txt));
      setPartial("");
    };

    return () => {
      try {
        Voice.destroy().then(Voice.removeAllListeners);
      } catch {}
    };
  }, []);

  // ---------- Start / Stop handlers ----------
  const start = async () => {
    setError("");

    if (Platform.OS === "web") {
      const SR =
        window.SpeechRecognition || window.webkitSpeechRecognition || null;
      if (!SR) {
        setError("Web Speech API not supported in this browser.");
        return;
      }
      const rec = new SR();
      webRecRef.current = rec;
      rec.lang = "en-US";
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        let interim = "";
        let finalChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += transcript + " ";
          } else {
            interim += transcript;
          }
        }
        if (interim) setPartial(interim);
        if (finalChunk) {
          setFinalText((prev) =>
            prev ? prev + " " + finalChunk : finalChunk
          );
          setPartial("");
        }
      };
      rec.onerror = (e) => {
        setError(e?.error || "Speech error");
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);

      try {
        rec.start();
        setIsListening(true);
      } catch (e) {
        setError(String(e));
      }
      return;
    }

    // Native (iOS/Android)
    try {
      await Voice.start("en-US");
      setIsListening(true);
    } catch (e) {
      setError(String(e?.message || e));
    }
  };

  const stop = async () => {
    if (Platform.OS === "web") {
      const rec = webRecRef.current;
      try {
        rec && rec.stop();
      } catch {}
      setIsListening(false);
      return;
    }
    try {
      await Voice.stop();
      setIsListening(false);
    } catch (e) {
      setError(String(e?.message || e));
    }
  };

  const clearText = () => {
    setPartial("");
    setFinalText("");
    setError("");
  };

  const listeningHint =
    Platform.OS === "web"
      ? "Web Speech API"
      : `${Device.osName || "Device"} • ${Platform.OS.toUpperCase()}`;

  return (
    <View style={stylesVoice.container}>
      <Text style={stylesVoice.title}>Voice Input</Text>
      <Text style={stylesVoice.sub}>{listeningHint}</Text>

      <View style={stylesVoice.row}>
        {!isListening ? (
          <TouchableOpacity
            style={[stylesVoice.btn, stylesVoice.start]}
            onPress={start}
          >
            <Text style={stylesVoice.btnText}>Start</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[stylesVoice.btn, stylesVoice.stop]}
            onPress={stop}
          >
            <Text style={stylesVoice.btnText}>Stop</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[stylesVoice.btn, stylesVoice.clear]}
          onPress={clearText}
        >
          <Text style={stylesVoice.btnText}>Clear</Text>
        </TouchableOpacity>
      </View>

      {!!error && <Text style={stylesVoice.error}>⚠️ {error}</Text>}

      <View style={stylesVoice.block}>
        <Text style={stylesVoice.blockTitle}>Live:</Text>
        <Text style={stylesVoice.text}>{partial || "…"}</Text>
      </View>

      <View style={stylesVoice.block}>
        <Text style={stylesVoice.blockTitle}>Recognized text:</Text>
        <ScrollView style={{ maxHeight: 100 }}>
          <Text style={stylesVoice.final}>{finalText || "—"}</Text>
        </ScrollView>
      </View>
    </View>
  );
}

const stylesVoice = StyleSheet.create({
  container: {
    alignSelf: "stretch",
    marginHorizontal: 20,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "white",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "white",
    textAlign: "center",
  },
  sub: {
    fontSize: 12,
    opacity: 0.8,
    marginTop: 2,
    marginBottom: 8,
    color: "white",
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "center",
    columnGap: 12,
    marginBottom: 8,
  },
  btn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "white",
  },
  start: { backgroundColor: "rgba(0,128,0,0.8)" },
  stop: { backgroundColor: "rgba(220,20,60,0.9)" },
  clear: { backgroundColor: "rgba(70,70,70,0.9)" },
  btnText: { color: "white", fontWeight: "700" },
  error: {
    color: "#ffbaba",
    marginBottom: 4,
    textAlign: "center",
    fontSize: 12,
  },
  block: {
    marginTop: 6,
    padding: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.6)",
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  blockTitle: {
    fontWeight: "700",
    marginBottom: 4,
    color: "white",
    fontSize: 13,
  },
  text: { color: "white", fontSize: 13 },
  final: { color: "white", fontSize: 13, lineHeight: 18 },
});