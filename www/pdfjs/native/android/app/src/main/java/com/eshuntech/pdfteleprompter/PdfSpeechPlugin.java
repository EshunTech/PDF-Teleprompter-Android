
package com.eshuntech.pdfteleprompter;

import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(name = "PdfSpeech")
public class PdfSpeechPlugin extends Plugin {

    private TextToSpeech textToSpeech;
    private boolean isReady = false;

    @Override
    public void load() {
        textToSpeech = new TextToSpeech(
            getContext(),
            status -> {
                if (status == TextToSpeech.SUCCESS) {
                    int result = textToSpeech.setLanguage(
                        Locale.getDefault()
                    );

                    isReady = result != TextToSpeech.LANG_MISSING_DATA
                        && result != TextToSpeech.LANG_NOT_SUPPORTED;
                }
            }
        );
    }

    @PluginMethod()
    public void checkReady(PluginCall call) {
        JSObject result = new JSObject();
        result.put("ready", isReady);
        call.resolve(result);
    }

    @PluginMethod()
    public void speak(PluginCall call) {
        if (!isReady || textToSpeech == null) {
            call.reject("Android speech engine is not ready.");
            return;
        }

        String text = call.getString("text", "");

        if (text.trim().isEmpty()) {
            call.reject("No text was provided.");
            return;
        }

        double rate = call.getDouble("rate", 1.0);
        double pitch = call.getDouble("pitch", 1.0);

        textToSpeech.setSpeechRate((float) rate);
        textToSpeech.setPitch((float) pitch);

        int result = textToSpeech.speak(
            text,
            TextToSpeech.QUEUE_FLUSH,
            null,
            "PDF_TELEPROMPTER"
        );

        if (result == TextToSpeech.SUCCESS) {
            call.resolve();
        } else {
            call.reject("Android could not start speaking.");
        }
    }

    @PluginMethod()
    public void stop(PluginCall call) {
        if (textToSpeech != null) {
            textToSpeech.stop();
        }

        call.resolve();
    }

    @PluginMethod()
    public void getVoices(PluginCall call) {
        if (!isReady || textToSpeech == null) {
            call.reject("Speech engine is not ready.");
            return;
        }

        JSArray voicesArray = new JSArray();

        Set<Voice> voices = textToSpeech.getVoices();

        if (voices != null) {
            for (Voice voice : voices) {
                JSObject item = new JSObject();

                item.put("name", voice.getName());
                item.put(
                    "language",
                    voice.getLocale().toLanguageTag()
                );

                voicesArray.put(item);
            }
        }

        JSObject result = new JSObject();
        result.put("voices", voicesArray);

        call.resolve(result);
    }

    @PluginMethod()
    public void setVoice(PluginCall call) {
        if (!isReady || textToSpeech == null) {
            call.reject("Speech engine is not ready.");
            return;
        }

        String voiceName = call.getString("name");

        if (voiceName == null) {
            call.reject("Voice name is missing.");
            return;
        }

        Set<Voice> voices = textToSpeech.getVoices();

        if (voices != null) {
            for (Voice voice : voices) {
                if (voice.getName().equals(voiceName)) {
                    int result = textToSpeech.setVoice(voice);

                    if (result == TextToSpeech.SUCCESS) {
                        call.resolve();
                    } else {
                        call.reject("Could not select this voice.");
                    }

                    return;
                }
            }
        }

        call.reject("Selected voice was not found.");
    }
}

